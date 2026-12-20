import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { validateEmailAddress } from "@/lib/email-validation";
import { PROFESSIONS } from "@/lib/user-display";
import { redis } from "@/lib/redis";

const handlers = toNextJsHandler(auth);

type AuthAction = "sign-in" | "sign-up" | "password-reset" | "verify-email" | "two-factor-send" | "two-factor-verify";

/**
 * Resolves the logical action for a Better Auth route.
 *
 * Note: `send-verification-email` (POST, resend) and `verify-email`
 * (GET, token click) are intentionally NOT both routed through here.
 * `getAuthAction` only maps POST endpoints — it is called from POST and
 * the GET wrapper handles its own path check below.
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
    // OAuth creates a provider-authenticated session before the app's
    // email OTP challenge. Block other session-bearing Better Auth endpoints
    // until the signed OTP-completion cookie is present; keep sign-out usable.
    if (!action && !req.nextUrl.pathname.endsWith("/sign-out")) {
        const session = await auth.api.getSession({ headers: req.headers });
        if (session?.session?.id && session.session.expiresAt) {
            const { LOGIN_OTP_COOKIE, verifyLoginOtpCookie } = await import("@/lib/login-otp-cookie");
            const verified = verifyLoginOtpCookie(
                req.cookies.get(LOGIN_OTP_COOKIE)?.value,
                session.session.id,
                new Date(session.session.expiresAt)
            );
            if (!verified) {
                return NextResponse.json(
                    { code: "LOGIN_OTP_REQUIRED", message: "Complete email verification before continuing." },
                    { status: 403, headers: { "Cache-Control": "private, no-store" } }
                );
            }
        }
    }

    if (action === "sign-in") {
        const limited = await rateLimit(req, RATE_LIMITS.authSignIn, "auth-signin");
        if (limited) return limited;
    }
    if (action === "sign-up") {
        const limited = await rateLimit(req, RATE_LIMITS.authSignUp, "auth-signup");
        if (limited) return limited;
    }
    if (action === "password-reset") {
        const limited = await rateLimit(req, RATE_LIMITS.passwordReset, "auth-pwreset");
        if (limited) return limited;
    }
    if (action === "verify-email") {
        const limited = await rateLimit(req, RATE_LIMITS.verifyEmailResend, "auth-verify");
        if (limited) return limited;
    }
    if (action === "two-factor-send") {
        const limited = await rateLimit(req, { windowMs: 5 * 60 * 60 * 1000, maxRequests: 1 }, "auth-2fa-send");
        if (limited) return limited;
    }
    if (action === "two-factor-verify") {
        const limited = await rateLimit(req, { windowMs: 5 * 60 * 60 * 1000, maxRequests: 3 }, "auth-2fa-verify");
        if (limited) return limited;
        const session = await auth.api.getSession({ headers: req.headers });
        if (session?.user?.id) {
            const accountLimit = await redis.slidingWindow(
                "auth:otp:account-attempts:" + session.user.id,
                Date.now(),
                5 * 60 * 60 * 1000,
                3,
                randomUUID()
            );
            if (!accountLimit.allowed) {
                return NextResponse.json(
                    { code: "OTP_ATTEMPTS_EXCEEDED", message: "Too many verification attempts. The security lockout lasts five hours." },
                    { status: 429, headers: { "Cache-Control": "private, no-store", "Retry-After": String(Math.max(1, Math.ceil((accountLimit.resetTime - Date.now()) / 1000))) } }
                );
            }
        }
    }

    // Email-shape validation. Only runs for actions we've mapped above,
    // and every one of those endpoints accepts an `email` field in the body.
    // The POST `/verify-email` token endpoint (if your version of Better Auth
    // exposes one) is intentionally NOT mapped here, so this block does not
    // run against a `{ token }` body.
    if (action === "sign-in" || action === "sign-up" || action === "password-reset" || action === "verify-email") {
        const body = await req.clone().json().catch(() => null);
        const rawEmail = typeof body?.email === "string" ? body.email : "";
        const emailValidation = validateEmailAddress(rawEmail);
        if (!emailValidation.valid) {
            return NextResponse.json(
                { code: "INVALID_EMAIL", message: emailValidation.message },
                { status: 400 }
            );
        }
        if (action === "sign-up") {
            const profession = typeof body?.profession === "string" ? body.profession.trim() : "";
            const professionOther = typeof body?.professionOther === "string" ? body.professionOther.trim() : "";
            if (!PROFESSIONS.some((allowedProfession) => allowedProfession === profession) || profession.length > 100 || (profession === "Other" && !professionOther)) {
                return NextResponse.json({ code: "PROFESSION_REQUIRED", message: "Please select a profession and specify it when Other is selected." }, { status: 400 });
            }
        }
    }

    if (action === "sign-in") {
        const body = await req.clone().json().catch(() => null);
        if (body && typeof body === "object" && body.rememberMe !== false) {
            const headers = new Headers(req.headers);
            headers.delete("content-length");
            req = new NextRequest(req.url, { method: "POST", headers, body: JSON.stringify({ ...body, rememberMe: false }) });
        }
    }

    return handlers.POST(req);
}

export async function GET(req: NextRequest) {
    if (req.nextUrl.pathname.endsWith("/get-session")) {
        const session = await auth.api.getSession({ headers: req.headers });
        if (session?.session?.id && session.session.expiresAt) {
            const { LOGIN_OTP_COOKIE, verifyLoginOtpCookie } = await import("@/lib/login-otp-cookie");
            const verified = verifyLoginOtpCookie(req.cookies.get(LOGIN_OTP_COOKIE)?.value, session.session.id, new Date(session.session.expiresAt));
            if (!verified) return NextResponse.json(null, { headers: { "Cache-Control": "private, no-store" } });
        }
    }
    // Verification emails contain a link that, when clicked, issues a GET
    // to `/api/auth/verify-email?token=...`. Apply the same bucket as the
    // resend endpoint so a single link cannot be hammered and so all
    // verification traffic shares one budget.
    if (req.nextUrl.pathname.includes("/verify-email")) {
        const limited = await rateLimit(req, RATE_LIMITS.verifyEmailResend, "auth-verify");
        if (limited) return limited;
    }

    return handlers.GET(req);
}