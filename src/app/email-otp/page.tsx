import { EmailOtpVerification } from "@/components/email-otp-verification";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verify Sign-in - CNERSH",
  description: "Verify your CNERSH sign-in with a one-time email code.",
};

export default function EmailOtpPage() {
  return <EmailOtpVerification />;
}
