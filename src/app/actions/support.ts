"use server";

import * as Sentry from "@sentry/nextjs";
import { verifiedAuthSession } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { sendNotificationEmail } from "@/lib/send-notification-email";
import { sanitizeText } from "@/lib/sanitize";
import { supportSchema, type SupportInput } from "@/lib/support-schema";
import { activeUserWithRoleFilter } from "@/lib/user-filters";

const SUPPORT_INBOX_EMAIL = "ngwakenri2016@gmail.com";
const SUPPORT_INBOX_NAME = "CNERSH Support Desk";

export type SupportResult =
    | { success: true }
    | { success: false; error: string };

export async function submitSupportMessage(
    input: SupportInput
): Promise<SupportResult> {
    const session = await verifiedAuthSession();

    const parsed = supportSchema.safeParse(input);
    if (!parsed.success) {
        const first = parsed.error.issues[0];
        return { success: false, error: first?.message ?? "Invalid form data" };
    }

    const { category, pageUrl } = parsed.data;
    const subject = sanitizeText(parsed.data.subject).trim();
    const message = sanitizeText(parsed.data.message).trim();

    if (!subject) return { success: false, error: "Subject cannot be empty" };
    if (!message) return { success: false, error: "Message cannot be empty" };

    const userName = session.user.name || session.user.email || "Unknown user";
    const userEmail = session.user.email || "unknown@local";

    Sentry.captureMessage(`[Support] ${category}: ${subject}`, {
        level: "info",
        user: {
            id: session.user.id,
            email: userEmail,
            username: userName,
        },
        tags: {
            category,
            source: "support-form",
        },
        extra: {
            message,
            pageUrl,
            submittedAt: new Date().toISOString(),
        },
    });

    // Flush the queued event before the serverless request can finish.
    try {
        await Sentry.flush(2_000);
    } catch (sentryError) {
        console.error("[support] Sentry flush failed:", sentryError);
    }

    const preview =
        message.length > 200 ? `${message.substring(0, 200)}...` : message;
    const notificationMessage = `[${category.toUpperCase()}] ${subject} — ${preview}`;
    const emailBody =
        `From: ${userName} <${userEmail}>\n` +
        `Category: ${category}\n` +
        `Subject: ${subject}\n` +
        `Page: ${pageUrl ?? "unknown"}\n\n` +
        `${message}`;

    let administrators: { id: string; email: string | null; name: string | null }[] = [];
    try {
        const [admins, secretariats] = await Promise.all([
            db.user.findMany({
                where: activeUserWithRoleFilter("admin"),
                select: { id: true, email: true, name: true },
            }),
            db.user.findMany({
                where: activeUserWithRoleFilter("secretariat"),
                select: { id: true, email: true, name: true },
            }),
        ]);
        administrators = [...admins, ...secretariats];
    } catch (err) {
        console.error("[support] administrator lookup failed:", err);
        Sentry.captureException(err, {
            tags: { source: "support-form", step: "recipient-lookup" },
        });
    }

    // Never send the submitter a notification email. Support submissions go
    // to the dedicated support desk; Reply-To routes the administrator's
    // response back to the person who opened the request.
    const emailResult = SUPPORT_INBOX_EMAIL.toLowerCase() === userEmail.toLowerCase()
        ? { status: "skipped" as const }
        : await Promise.allSettled([
            sendNotificationEmail({
                to: SUPPORT_INBOX_EMAIL,
                userName: SUPPORT_INBOX_NAME,
                notificationMessage: emailBody,
                notificationType: "SUPPORT_MESSAGE",
                actionUrl: "/admin/reports",
                subject: `CNERSH Support: ${subject}`,
                replyTo: userEmail,
                replyTemplate:
                    `Dear ${userName},\n\nThank you for contacting the CNERSH Support Desk. We have reviewed your message regarding "${subject}".\n\n[Write the administrator's response here.]\n\nKind regards,\nCNERSH Support Desk`,
                throwOnError: true,
            }),
        ]).then((results) => results[0]);

    if (emailResult.status !== "fulfilled") {
        const deliveryError = emailResult.status === "rejected"
            ? emailResult.reason
            : new Error("The support sender address matches the support inbox; refusing to email the submitter.");
        console.error("[support] support inbox email delivery failed:", deliveryError);
        Sentry.captureException(deliveryError, {
            tags: { source: "support-form", step: "support-inbox-delivery" },
            extra: { recipient: SUPPORT_INBOX_EMAIL, category, subject },
        });
        return {
            success: false,
            error: "Your message was recorded for technical triage, but the CNERSH Support Desk email could not be delivered. Please try again later.",
        };
    }

    return { success: true };
}