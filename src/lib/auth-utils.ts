import { cache } from "react";
import { headers, cookies } from "next/headers";
import { LOGIN_OTP_COOKIE, verifyLoginOtpCookie } from "@/lib/login-otp-cookie";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { db } from "./db";
import { sendWelcomeEmail } from "./send-welcome-email";

/** Canonical error code thrown by verifiedAuthSession() for unverified users. */
export const EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED" as const;
export const LOGIN_OTP_REQUIRED = "LOGIN_OTP_REQUIRED" as const;

async function hasVerifiedLoginOtp(session: { session?: { id?: string; expiresAt?: Date } }): Promise<boolean> {
    const id = session.session?.id;
    const expiresAt = session.session?.expiresAt;
    if (!id || !expiresAt) return false;
    const cookie = (await cookies()).get(LOGIN_OTP_COOKIE)?.value;
    return verifyLoginOtpCookie(cookie, id, expiresAt);
}

const isDynamicServerUsageError = (error: unknown): boolean =>
    !!error &&
    typeof error === "object" &&
    "digest" in error &&
    (error as { digest?: string }).digest === "DYNAMIC_SERVER_USAGE";

export const authSession = cache(async () => {
    try {
        const session = await auth.api.getSession({ headers: await headers() });

        return session ?? null;
    } catch (error) {
        // Never swallow Next.js's dynamic-rendering signal.
        if (isDynamicServerUsageError(error)) {
            throw error;
        }

        console.error("Session fetch failed:", error);
        return null;
    }
});

export const verifiedAuthSession = cache(async () => {
    const session = await authSession();

    if (!session) {
        throw new Error("Unauthorized");
    }

    // Do not trust a previously issued session or Better Auth's short-lived
    // cookie cache after an account has been banned or deleted.
    const account = await db.user.findUnique({
        where: { id: session.user.id },
        select: { banned: true, banReason: true },
    });
    if (!account) throw new Error("ACCOUNT_DELETED");
    if (account.banned) {
        throw new Error(account.banReason
            ? `ACCOUNT_BANNED:${account.banReason}`
            : "ACCOUNT_BANNED");
    }

    if (!(await hasVerifiedLoginOtp(session))) throw new Error(LOGIN_OTP_REQUIRED);
    if (!session.user.emailVerified) throw new Error(EMAIL_NOT_VERIFIED);
    return session;
});

export const authIsRequired = async () => {
    const session = await authSession();

    if (!session) {
        redirect("/sign-in");
    }

    const account = await db.user.findUnique({
        where: { id: session.user.id },
        select: { banned: true },
    });
    if (!account || account.banned) redirect("/sign-in?accountStatus=unavailable");

    if (!(await hasVerifiedLoginOtp(session))) redirect("/two-factor");
    if (!session.user.emailVerified) redirect("/verify-email");

    await sendWelcomeEmailIfNeeded(session.user.id);

    return session;
};

/** Role-aware landing page after sign-in. */
export const getDashboardPath = (role?: string | null): string =>
    role === "admin" || role === "secretariat" ? "/admin" : "/dashboard";

export const authIsNotRequired = async () => {
    const session = await authSession();
    if (!session) return;

    // Public auth pages must remain renderable for banned or deleted accounts.
    // Otherwise /sign-in redirects to /dashboard, authIsRequired sends the
    // same stale session back to /sign-in, and both sign-in and sign-up loop.
    // Read the authoritative account record before redirecting an authenticated
    // visitor away from these public pages.
    const account = await db.user.findUnique({
        where: { id: session.user.id },
        select: { banned: true },
    });

    // Keep the sign-in/sign-up page visible so the user can see the account
    // status message and contact support. Protected routes independently deny
    // access and the client session guard signs the user out.
    if (!account || account.banned) return;

    if (await hasVerifiedLoginOtp(session)) {
        if (!session.user.emailVerified) redirect("/verify-email");
        redirect(getDashboardPath(session.user?.role));
    }
};

async function sendWelcomeEmailIfNeeded(userId: string) {
    try {
        const user = await db.user.findUnique({
            where: { id: userId },
            select: { email: true, name: true, emailVerified: true },
        });

        if (!user || !user.emailVerified || !user.email) return;

        const result = await db.user.updateMany({
            where: { id: userId, welcomeEmailSent: false },
            data: { welcomeEmailSent: true },
        });

        if (result.count === 0) {
            console.log(`Welcome email already sent for user ${userId}, skipping.`);
            return;
        }

        await sendWelcomeEmail({
            to: user.email,
            userName: user.name || "User",
        });

        console.log(`Welcome email sent for user ${userId}`);
    } catch (error) {
        console.error("Failed to send welcome email:", error);
    }
}