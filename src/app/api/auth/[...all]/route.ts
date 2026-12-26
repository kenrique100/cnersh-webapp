
import { NextRequest, NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { redis } from "@/lib/redis";
import { validateEmailAddress } from "@/lib/email-validation";
import { PROFESSIONS } from "@/lib/user-display";
import {
    checkAuthLockout,
    recordFailedOtpAttempt,
    clearAuthLockout,
} from "@/lib/auth-otp-security";

const handlers = toNextJsHandler(auth);

type AuthAction =
    | "sign-in"
    | "sign-up"
    | "password-reset"
    | "verify-email"
    | "two-factor-send"
    | "two-factor-verify";

/**
 * Resolves the logical action for a Better Auth route.
 */
function getAuthAction(pathname: string): AuthAction | null {
    if (pathname.includes("/sign-in/email")) return "sign-in";
    if (pathname.includes("/sign-up/email")) return "sign-up";
    if (pathname.includes("/forget-password")) return "password-reset";
    if (pathname.includes("/send-verification-email")) return "verify-email";
    if (pathname.includes("/two-factor/send-otp")) return "two-factor-send";
    if (pathname.includes("/two-factor/verify-otp")) return "two-factor-verify";

    return null;
}

export async function POST(req: NextRequest) {
    const action = getAuthAction(req.nextUrl.pathname);

    // Passwordless email OTP is available only to existing, explicitly
    // verified CNERSH accounts. Keep unknown and ineligible addresses opaque.
    const isEmailOtpSend = req.nextUrl.pathname.includes("/email-otp/send-verification-otp");
    const isEmailOtpSignIn = req.nextUrl.pathname.includes("/sign-in/email-otp");
    let emailOtpUserId = "";
    if (isEmailOtpSend || isEmailOtpSignIn) {
        const body = await req.clone().json().catch(() => null);
        const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
        const parsed = validateEmailAddress(email);
        if (!parsed.valid) {
            return NextResponse.json(
                isEmailOtpSend ? { success: true } : { code: "INVALID_OTP", message: "The code is invalid or expired." },
                { status: isEmailOtpSend ? 200 : 401, headers: { "Cache-Control": "private, no-store" } }
            );
        }

        const otpUser = await db.user.findUnique({
            where: { email: parsed.value },
            select: { id: true, emailVerified: true, cnershVerified: true, banned: true },
        });
        emailOtpUserId = otpUser?.id ?? "";
        const eligible = Boolean(
            otpUser &&
            otpUser.emailVerified &&
            otpUser.cnershVerified &&
            !otpUser.banned
        );

        if (isEmailOtpSend && !eligible) {
            // Match the successful send response without issuing a code.
            return NextResponse.json(
                { success: true },
                { status: 200, headers: { "Cache-Control": "private, no-store" } }
            );
        }
        if (isEmailOtpSignIn && !eligible) {
            return NextResponse.json(
                { code: "INVALID_OTP", message: "The code is invalid or expired." },
                { status: 401, headers: { "Cache-Control": "private, no-store" } }
            );
        }

        const limited = await rateLimit(
            req,
            { windowMs: 15 * 60 * 1000, maxRequests: isEmailOtpSend ? 5 : 10 },
            isEmailOtpSend ? "auth-email-otp-send" : "auth-email-otp-verify"
        );
        if (limited) return limited;
    }

    // Declare these before any possible reference.
    let otpSessionEmail = "";
    let signInEmail = "";

    // OAuth and other session-bearing endpoints must complete the OTP gate.
    const isSocialSignIn = req.nextUrl.pathname.endsWith("/sign-in/social");

    if (!action && !isSocialSignIn && !isEmailOtpSend && !isEmailOtpSignIn && !req.nextUrl.pathname.endsWith("/sign-out")) {
        const session = await auth.api.getSession({ headers: req.headers });

        if (session?.session?.id && session.session.expiresAt) {
            const { LOGIN_OTP_COOKIE, verifyLoginOtpCookie } =
                await import("@/lib/login-otp-cookie");

            const verified = verifyLoginOtpCookie(
                req.cookies.get(LOGIN_OTP_COOKIE)?.value,
                session.session.id,
                new Date(session.session.expiresAt)
            );

            if (!verified) {
                return NextResponse.json(
                    {
                        code: "LOGIN_OTP_REQUIRED",
                        message: "Complete email verification before continuing.",
                    },
                    {
                        status: 403,
                        headers: { "Cache-Control": "private, no-store" },
                    }
                );
            }
        }
    }

    // Check email/IP lockout before sign-in or sign-up.
    if (action === "sign-in" || action === "sign-up") {
        const body = await req.clone().json().catch(() => null);
        const email = typeof body?.email === "string" ? body.email : "";

        if (action === "sign-in") {
            signInEmail = email.trim().toLowerCase();
        }

        if (await checkAuthLockout(req, email)) {
            return NextResponse.json(
                {
                    code: "AUTH_TEMPORARILY_BLOCKED",
                    message:
                        "Sign-in and account creation are temporarily blocked for this email address or network after five failed attempts. Try again in 5 minutes.",
                },
                {
                    status: 429,
                    headers: {
                        "Retry-After": String(5 * 60),
                        "Cache-Control": "private, no-store",
                    },
                }
            );
        }
    }

    // Rate limits.
    if (action === "sign-in") {
        const limited = await rateLimit(
            req,
            RATE_LIMITS.authSignIn,
            "auth-signin"
        );
        if (limited) return limited;
    }

    if (action === "sign-up") {
        const limited = await rateLimit(
            req,
            RATE_LIMITS.authSignUp,
            "auth-signup"
        );
        if (limited) return limited;
    }

    if (action === "password-reset") {
        const limited = await rateLimit(
            req,
            RATE_LIMITS.passwordReset,
            "auth-pwreset"
        );
        if (limited) return limited;
    }

    if (action === "verify-email") {
        const limited = await rateLimit(
            req,
            RATE_LIMITS.verifyEmailResend,
            "auth-verify"
        );
        if (limited) return limited;
    }

    if (action === "two-factor-send") {
        // Check the per-user resend lock before delegating to Better Auth.
        // This turns an expected cooldown into a normal 429 response instead
        // of throwing inside sendOTP (which Better Auth logs as an ERROR).
        const session = await auth.api.getSession({ headers: req.headers });
        const userId = session?.user?.id;
        if (userId) {
            const recentSend = await redis.get(`auth:otp:send:${userId}`);
            if (recentSend) {
                return NextResponse.json(
                    {
                        code: "OTP_COOLDOWN",
                        message: "A verification code was recently sent. Please wait 2 minutes before requesting another.",
                    },
                    {
                        status: 429,
                        headers: {
                            "Retry-After": String(2 * 60),
                            "Cache-Control": "private, no-store",
                        },
                    }
                );
            }
        }

        const limited = await rateLimit(
            req,
            {
                windowMs: 5 * 60 * 60 * 1000,
                maxRequests: 20,
            },
            "auth-2fa-send"
        );
        if (limited) return limited;
    }

    // Resolve the email associated with the current OTP session.
    if (action === "two-factor-verify") {
        const session = await auth.api.getSession({ headers: req.headers });
        otpSessionEmail = session?.user?.email ?? "";

        if (await checkAuthLockout(req, otpSessionEmail)) {
            return NextResponse.json(
                {
                    code: "AUTH_TEMPORARILY_BLOCKED",
                    message:
                        "Five incorrect verification codes. Sign-in and sign-up are blocked for 5 minutes.",
                },
                {
                    status: 429,
                    headers: {
                        "Retry-After": String(5 * 60),
                        "Cache-Control": "private, no-store",
                    },
                }
            );
        }
    }

    // Validate email addresses.
    if (
        action === "sign-in" ||
        action === "sign-up" ||
        action === "password-reset" ||
        action === "verify-email"
    ) {
        const body = await req.clone().json().catch(() => null);
        const rawEmail =
            typeof body?.email === "string" ? body.email : "";

        const emailValidation = validateEmailAddress(rawEmail);

        if (!emailValidation.valid) {
            return NextResponse.json(
                {
                    code: "INVALID_EMAIL",
                    message: emailValidation.message,
                },
                { status: 400 }
            );
        }

        // Validate and forward the same canonical email. Without this,
        // uppercase or whitespace-padded addresses passed validation but
        // were still sent to Better Auth in their unnormalized form.
        if (body && typeof body === "object" && rawEmail !== emailValidation.value) {
            const normalizedHeaders = new Headers(req.headers);
            normalizedHeaders.delete("content-length");
            req = new NextRequest(req.url, {
                method: req.method,
                headers: normalizedHeaders,
                body: JSON.stringify({ ...body, email: emailValidation.value }),
            });
        }

        if (action === "sign-up") {
            const profession =
                typeof body?.profession === "string"
                    ? body.profession.trim()
                    : "";

            const professionOther =
                typeof body?.professionOther === "string"
                    ? body.professionOther.trim()
                    : "";

            if (
                !PROFESSIONS.some(
                    (allowedProfession) =>
                        allowedProfession === profession
                ) ||
                profession.length > 100 ||
                (profession === "Other" && !professionOther)
            ) {
                return NextResponse.json(
                    {
                        code: "PROFESSION_REQUIRED",
                        message:
                            "Please select a profession and specify it when Other is selected.",
                    },
                    { status: 400 }
                );
            }
        }
    }

    // Force rememberMe to false for the configured session policy.
    if (action === "sign-in") {
        const body = await req.clone().json().catch(() => null);

        if (
            body &&
            typeof body === "object" &&
            body.rememberMe !== false
        ) {
            const headers = new Headers(req.headers);
            headers.delete("content-length");

            req = new NextRequest(req.url, {
                method: "POST",
                headers,
                body: JSON.stringify({
                    ...body,
                    rememberMe: false,
                }),
            });
        }
    }

    // Delegate to Better Auth.
    const response = await handlers.POST(req);

    // Normalize every failed email-OTP verification to one public response.
    // This prevents the UI/API body from distinguishing unknown accounts,
    // expired codes, and incorrect codes.
    if (isEmailOtpSignIn) {
        const payload = await response.clone().json().catch(() => null);
        if (
            !response.ok ||
            Boolean(payload?.error) ||
            Boolean(payload?.code && payload.code !== "OK")
        ) {
            return NextResponse.json(
                { code: "INVALID_OTP", message: "The code is invalid or expired." },
                { status: 401, headers: { "Cache-Control": "private, no-store" } }
            );
        }
        // Only a successful Better Auth email-OTP verification can create this short-lived marker.
        if (emailOtpUserId) {
            await redis.set("auth:email-otp:verified:" + emailOtpUserId, "1", 60);
        }
    }

    // Track failed email/password sign-in attempts.
    if (action === "sign-in" && signInEmail) {
        const failedCredentials =
            !response.ok && response.status === 401;

        if (
            failedCredentials &&
            (await recordFailedOtpAttempt(req, signInEmail))
        ) {
            return NextResponse.json(
                {
                    code: "AUTH_TEMPORARILY_BLOCKED",
                    message:
                        "Five failed sign-in attempts. Sign-in is blocked for 5 minutes.",
                },
                {
                    status: 429,
                    headers: {
                        "Retry-After": String(5 * 60),
                        "Cache-Control": "private, no-store",
                    },
                }
            );
        }

        if (response.ok) {
            await clearAuthLockout(req, signInEmail);
        }
    }

    // Track failed OTP verification attempts.
    if (action === "two-factor-verify" && otpSessionEmail) {
        const payload = await response.clone().json().catch(() => null);

        const failed =
            !response.ok ||
            Boolean(payload?.error) ||
            Boolean(payload?.code && payload.code !== "OK");

        if (failed) {
            if (await recordFailedOtpAttempt(req, otpSessionEmail)) {
                return NextResponse.json(
                    {
                        code: "AUTH_TEMPORARILY_BLOCKED",
                        message:
                            "Five incorrect verification attempts. Sign-in and sign-up are blocked for 5 minutes.",
                    },
                    {
                        status: 429,
                        headers: {
                            "Retry-After": String(5 * 60),
                            "Cache-Control": "private, no-store",
                        },
                    }
                );
            }
        } else {
            await clearAuthLockout(req, otpSessionEmail);
        }
    }

    return response;
}

export async function GET(req: NextRequest) {
    if (req.nextUrl.pathname.endsWith("/get-session")) {
        const session = await auth.api.getSession({ headers: req.headers });

        if (session?.session?.id && session.session.expiresAt) {
            const { LOGIN_OTP_COOKIE, verifyLoginOtpCookie } =
                await import("@/lib/login-otp-cookie");

            const verified = verifyLoginOtpCookie(
                req.cookies.get(LOGIN_OTP_COOKIE)?.value,
                session.session.id,
                new Date(session.session.expiresAt)
            );

            if (!verified) {
                return NextResponse.json(null, {
                    headers: { "Cache-Control": "private, no-store" },
                });
            }
        }
    }

    // Apply the verification email rate limit to token-link requests too.
    if (req.nextUrl.pathname.includes("/verify-email")) {
        const limited = await rateLimit(
            req,
            RATE_LIMITS.verifyEmailResend,
            "auth-verify"
        );

        if (limited) return limited;
    }

    return handlers.GET(req);
}
