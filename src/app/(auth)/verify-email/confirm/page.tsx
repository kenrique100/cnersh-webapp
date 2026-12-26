import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { confirmCnershVerification } from "@/app/actions/verification";
import VerifyEmail from "@/components/verify-email";
import { confirmEmailSignup } from "@/app/actions/email-signup";

export const dynamic = "force-dynamic";

interface PageProps {
    searchParams: Promise<{ token?: string }>;
}

export default async function ConfirmVerifyEmailPage({
                                                         searchParams,
                                                     }: PageProps) {
    const { token } = await searchParams;
    if (!token) {
        redirect("/verify-email");
    }

    const signup = await confirmEmailSignup(token);
    if (signup.handled) {
        if (signup.success) {
            redirect(`/sign-in?verified=1&email=${encodeURIComponent(signup.email)}`);
        }
        return <VerifyEmail status="expired" />;
    }

    const result = await confirmCnershVerification(token);
    if (result.success) {
        const hdrs = await headers();
        const session = await auth.api.getSession({ headers: hdrs });
        if (session?.user) {
            const user = await db.user.findUnique({
                where: { id: session.user.id },
                select: { onboardingCompleted: true, accounts: { where: { providerId: "google" }, select: { id: true }, take: 1 } },
            });
            if (user?.accounts.length && !user.onboardingCompleted) redirect("/google-onboarding");
            redirect("/dashboard");
        }
        redirect(`/sign-in?verified=1&email=${encodeURIComponent(result.email)}`);
    }

    return (
        <VerifyEmail
            status={result.reason === "expired" ? "expired" : "invalid"}
        />
    );
}