import { Resend } from "resend";
import { OTPEmail } from "@/emails/otp-email";

const DEFAULT_EMAIL_FROM =
    "CNERSH <info@cameroon-national-ethics-com.net>";

let resend: Resend | null = null;

function getResend() {
  if (!resend) {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
      throw new Error(
          "RESEND_API_KEY environment variable is not set."
      );
    }

    resend = new Resend(apiKey);
  }

  return resend;
}

const isProd = process.env.NODE_ENV === "production";

const log = (...args: unknown[]) => {
  if (!isProd) {
    console.log(...args);
  }
};

const warn = (...args: unknown[]) => {
  if (!isProd) {
    console.warn(...args);
  }
};

export type OTPEmailProps = {
  to: string;
  otpCode: string;
  userName?: string;
  expiresInMinutes?: number;
};

export const sendOTPEmail = async ({
                                     to,
                                     otpCode,
                                     userName,
                                     expiresInMinutes = 2,
                                   }: OTPEmailProps) => {
  if (!to || !to.includes("@")) {
    throw new Error("Invalid email address");
  }

  if (!otpCode || otpCode.length < 4) {
    throw new Error("Invalid OTP code");
  }

  if (!process.env.RESEND_API_KEY) {
    throw new Error(
        "Email service not configured. Please contact support."
    );
  }

  const startedAt = Date.now();
  log(JSON.stringify({ event: "auth.otp_email.dispatch_started", provider: "resend", recipientDomain: to.split("@")[1]?.toLowerCase() ?? "unknown" }));

  const response = await getResend().emails.send({
    from: process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM,
    to,
    subject: "Your CNERSH Verification Code",
    react: (
        <OTPEmail
            otpCode={otpCode}
            userName={userName}
            expiresInMinutes={expiresInMinutes}
        />
    ),
  }).catch((error: unknown) => {
    console.error(JSON.stringify({
      event: "auth.otp_email.dispatch_failed",
      provider: "resend",
      reason: "provider_unavailable",
      errorClass: error instanceof Error ? error.constructor.name : "UnknownError",
    }));
    throw new Error("Unable to send OTP email. Please try again or contact support.");
  });

  if (response.error) {
    console.error(JSON.stringify({
      event: "auth.otp_email.dispatch_failed",
      provider: "resend",
      reason: "provider_rejected",
      providerCode: response.error.name ?? "unknown",
      providerMessage: response.error.message ?? "No provider message",
    }));
    throw new Error("Failed to send OTP email. Please try again or contact support.");
  }

  log(JSON.stringify({ event: "auth.otp_email.dispatch_succeeded", provider: "resend", providerMessageId: response.data?.id, durationMs: Date.now() - startedAt }));

  return response;
};

