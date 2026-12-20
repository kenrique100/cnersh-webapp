import RequestPasswordEmail from "@/emails/request-password-email";
import { Resend } from "resend";

const DEFAULT_EMAIL_FROM = "CNERSH <info@cameroon-national-ethics-com.net>";
const isProd = process.env.NODE_ENV === "production";

let resend: Resend | null = null;
function getResend() {
    if (!resend) {
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
            throw new Error(
                "RESEND_API_KEY environment variable is not set. Please configure it in your .env file."
            );
        }
        resend = new Resend(apiKey);
    }
    return resend;
}

type EmailProps = {
    to: string;
    subject: string;
    url: string;
};

export const sendResetPasswordEmail = async ({
                                                 to,
                                                 url,
                                                 subject,
                                             }: EmailProps) => {
    try {
        // Validate email address without echoing it back into the error.
        if (!to || !to.includes("@")) {
            throw new Error("Invalid recipient email address");
        }

        // Validate environment configuration.
        if (!process.env.RESEND_API_KEY) {
            console.error(
                "[sendResetPasswordEmail] RESEND_API_KEY is not configured"
            );
            throw new Error("Email service not configured. Please contact support.");
        }

        const startedAt = Date.now();
        if (!isProd) console.info(JSON.stringify({ event: "email.password_reset.dispatch_started", provider: "resend" }));

        const response = await getResend().emails.send({
            from: process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM,
            to,
            subject,
            react: <RequestPasswordEmail url={url} to={to} />,
        });

        if (response.error) {
            // Resend may echo parts of the request back; scrub the reset URL.

            console.error(JSON.stringify({ event: "email.password_reset.dispatch_failed", provider: "resend", reason: "provider_rejected" }));
            throw new Error("Failed to send email");
        }

        if (!isProd) console.info(JSON.stringify({ event: "email.password_reset.dispatch_succeeded", provider: "resend", providerMessageId: response.data?.id, durationMs: Date.now() - startedAt }));
        return response;
    } catch (error) {
        console.error(JSON.stringify({ event: "email.password_reset.dispatch_failed", provider: "resend", errorClass: error instanceof Error ? error.name : "UnknownError" }));
        throw error;
    }
};