import { Resend } from "resend";
import { canReceiveOptionalEmail, getUnsubscribeUrl } from "@/lib/email-preferences";
import NotificationEmail, {
    type CommunityActivityEmailPayload,
} from "@/emails/notification-email";

const DEFAULT_EMAIL_FROM = "CNERSH <info@cameroon-national-ethics-com.net>";

let resend: Resend | null = null;
function getResend() {
    if (!resend) {
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
            throw new Error("RESEND_API_KEY environment variable is not set.");
        }
        resend = new Resend(apiKey);
    }
    return resend;
}

type SendNotificationEmailProps = {
    to: string;
    userName: string;
    notificationMessage: string;
    notificationType: string;
    actionUrl?: string;
    communityActivity?: CommunityActivityEmailPayload;
    /** Support-only email controls. */
    replyTo?: string;
    subject?: string;
    replyTemplate?: string;
    throwOnError?: boolean;
};

export async function sendNotificationEmail({
                                                to,
                                                userName,
                                                notificationMessage,
                                                notificationType,
                                                actionUrl,
                                                communityActivity,
                                                replyTo,
                                                subject,
                                                replyTemplate,
                                                throwOnError = false,
                                            }: SendNotificationEmailProps) {
    const startedAt = Date.now();
    try {
        if (!throwOnError && !(await canReceiveOptionalEmail(to))) {
            console.info(JSON.stringify({ event: "email.optional.skipped", category: "notification", reason: "recipient_unsubscribed" }));
            return;
        }
        if (!process.env.RESEND_API_KEY) {
            const error = new Error("RESEND_API_KEY environment variable is not set.");
            if (throwOnError) throw error;
            console.warn(error.message);
            return;
        }

        const baseUrl =
            process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL || "";
        const fullActionUrl =
            actionUrl && baseUrl ? `${baseUrl}${actionUrl}` : undefined;

        const response = await getResend().emails.send({
            from: process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM,
            to,
            subject: subject || `CNERSH Notification: ${notificationType.replace(/_/g, " ")}`,
            ...(replyTo ? { replyTo } : {}),
            react: (
                <NotificationEmail
                    userName={userName}
                    notificationMessage={notificationMessage}
                    notificationType={notificationType}
                    actionUrl={fullActionUrl}
                    communityActivity={communityActivity}
                    replyTemplate={replyTemplate}
                    unsubscribeUrl={getUnsubscribeUrl(to)}
                />
            ),
        });
        if (response.error) {
            console.error(JSON.stringify({ event: "email.notification.failed", provider: "resend", reason: "provider_rejected", durationMs: Date.now() - startedAt }));
            if (throwOnError) throw new Error(response.error.message || "Email provider rejected the message.");
            return;
        }
        console.info(JSON.stringify({ event: "email.notification.succeeded", provider: "resend", providerMessageId: response.data?.id, durationMs: Date.now() - startedAt }));
    } catch (error) {
        console.error(JSON.stringify({ event: "email.notification.failed", provider: "resend", errorClass: error instanceof Error ? error.name : "UnknownError", durationMs: Date.now() - startedAt }));
        if (throwOnError) throw error;
    }
}