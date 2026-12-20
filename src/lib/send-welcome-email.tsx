import { Resend } from "resend";
import WelcomeEmail from "@/emails/welcome-email";
import { canReceiveOptionalEmail, getUnsubscribeUrl } from "@/lib/email-preferences";

const DEFAULT_EMAIL_FROM = "CNERSH <info@cameroon-national-ethics-com.net>";
const isProd = process.env.NODE_ENV === "production";
const log = (...args: unknown[]) => { if (!isProd) console.log(...args); };
const warn = (...args: unknown[]) => { if (!isProd) console.warn(...args); };

let resend: Resend | null = null;
function getResend() {
  if (!resend) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) throw new Error("RESEND_API_KEY environment variable is not set.");
    resend = new Resend(apiKey);
  }
  return resend;
}

type SendWelcomeEmailProps = { to: string; userName: string };

export const sendWelcomeEmail = async ({ to, userName }: SendWelcomeEmailProps) => {
  if (!to || !to.includes("@")) throw new Error(`Invalid email address`);
  if (!(await canReceiveOptionalEmail(to))) {
    log(JSON.stringify({ event: "email.optional.skipped", category: "welcome", reason: "recipient_unsubscribed" }));
    return;
  }
  const startedAt = Date.now();
  log(JSON.stringify({ event: "email.welcome.dispatch_started", provider: "resend" }));
  const response = await getResend().emails.send({
    from: process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM,
    to,
    subject: "Welcome to CNERSH – Your Account is Ready!",
    react: <WelcomeEmail userName={userName} unsubscribeUrl={getUnsubscribeUrl(to)} />,
  });
  if (response.error) {
    warn(JSON.stringify({ event: "email.welcome.dispatch_failed", provider: "resend", reason: "provider_rejected", durationMs: Date.now() - startedAt }));
    throw new Error("Failed to send welcome email");
  }
  log(JSON.stringify({ event: "email.welcome.dispatch_succeeded", provider: "resend", providerMessageId: response.data?.id, durationMs: Date.now() - startedAt }));
  return response;
};