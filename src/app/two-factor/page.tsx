import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import TwoFactorVerification from "@/components/two-factor-verification";
import { authSession, getDashboardPath } from "@/lib/auth-utils";
import { LOGIN_OTP_COOKIE, verifyLoginOtpCookie } from "@/lib/login-otp-cookie";

export const dynamic = "force-dynamic";

interface TwoFactorPageProps {
  searchParams: Promise<{ email?: string; next?: string }>;
}

export default async function TwoFactorPage({ searchParams }: TwoFactorPageProps) {
  const params = await searchParams;
  const email = params.email?.trim().toLowerCase();
  const emailOtpFlow = Boolean(email && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email));
  const session = await authSession();

  // Email OTP is a pre-session challenge. The shared screen handles it before
  // Better Auth creates a session; social sign-in already has a pending session.
  if (!session?.session?.id || !session.session.expiresAt) {
    if (emailOtpFlow) return <TwoFactorVerification />;
    redirect("/sign-in");
  }

  if (!session.user.emailVerified) redirect("/verify-email");
  const completed = verifyLoginOtpCookie(
    (await cookies()).get(LOGIN_OTP_COOKIE)?.value,
    session.session.id,
    new Date(session.session.expiresAt)
  );
  if (completed) redirect(getDashboardPath(session.user.role));

  return <TwoFactorVerification />;
}
