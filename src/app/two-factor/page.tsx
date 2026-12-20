import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import TwoFactorVerification from "@/components/two-factor-verification";
import { authSession } from "@/lib/auth-utils";
import { LOGIN_OTP_COOKIE, verifyLoginOtpCookie } from "@/lib/login-otp-cookie";

export const dynamic = "force-dynamic";

export default async function TwoFactorPage() {
  const session = await authSession();
  if (!session?.session?.id || !session.session.expiresAt) redirect("/sign-in");
  if (!session.user.emailVerified) redirect("/verify-email");
  const completed = verifyLoginOtpCookie((await cookies()).get(LOGIN_OTP_COOKIE)?.value, session.session.id, new Date(session.session.expiresAt));
  if (completed) redirect("/dashboard");
  return <TwoFactorVerification />;
}
