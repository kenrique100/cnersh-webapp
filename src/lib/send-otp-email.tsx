import crypto from "crypto";
import { Resend } from "resend";
import { OTPEmail } from "@/emails/otp-email";

const DEFAULT_EMAIL_FROM =
    "CNERSH <info@cameroon-national-ethics-com.net>";

const MAX_OTP_ATTEMPTS = 5;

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

export function generateOTP(length: number = 6): string {
  const digits = "0123456789";

  const maxUnbiased =
      Math.floor(256 / digits.length) * digits.length;

  let otp = "";

  while (otp.length < length) {
    const randomByte = crypto.randomBytes(1)[0];

    if (randomByte < maxUnbiased) {
      otp += digits[randomByte % digits.length];
    }
  }

  return otp;
}

export const sendOTPEmail = async ({
                                     to,
                                     otpCode,
                                     userName,
                                     expiresInMinutes = 10,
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

  log("Sending OTP email");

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
  });

  if (response.error) {
    warn("Resend API error");

    throw new Error("Failed to send OTP email");
  }

  log("OTP email sent successfully");

  return response;
};

