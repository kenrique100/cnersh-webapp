"use server";

import * as Sentry from "@sentry/nextjs";
import { verifiedAuthSession } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { sendNotificationEmail } from "@/lib/send-notification-email";
import { sanitizeText } from "@/lib/sanitize";
import { supportSchema, type SupportInput } from "@/lib/support-schema";
import { activeUserWithRoleFilter } from "@/lib/user-filters";

/**
 * Hard-coded delivery target for the support form. This guarantees that
 * user messages reach a human even if no secretariat row is active.
 */
const DEVELOPER_EMAIL = "kenriqueanyere@gmail.com";
const DEVELOPER_NAME = "CNERSH Developer";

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

    // 1) Always record in Sentry first so the team can triage even if
    //    downstream email/DB work fails.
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
        Sentry.captureException(err, { tags: { source: "support-form", step: "recipient-lookup" } });
    }

    // 3) Notify the configured support mailbox and all active administrators.
    const recipients = new Map<string, { email: string; name: string }>();
    recipients.set(DEVELOPER_EMAIL, { email: DEVELOPER_EMAIL, name: DEVELOPER_NAME });
    for (const administrator of administrators) {
        if (administrator.email) {
            recipients.set(administrator.email, {
                email: administrator.email,
                name: administrator.name || "CNERSH Administrator",
            });
        }
    }

    // 4) Create in-app notifications for administrators and secretariats.
    let notificationsCreated = false;
    if (administrators.length > 0) {
        try {
            const notificationResult = await db.notification.createMany({
                data: administrators.map((administrator) => ({
                    type: "SYSTEM" as const,
                    message: notificationMessage,
                    link: "/admin/reports",
                    userId: administrator.id,
                })),
            });
            notificationsCreated = notificationResult.count > 0;
        } catch (err) {
            console.error("[support] administrator notification failed:", err);
            Sentry.captureException(err, { tags: { source: "support-form", step: "in-app-notification" } });
        }
    }

    // Await delivery attempts so the UI cannot report success before dispatch finishes.
    const emailResults = await Promise.allSettled(
        [...recipients.values()].map((recipient) =>
            sendNotificationEmail({
                to: recipient.email,
                userName: recipient.name,
                notificationMessage: emailBody,
                notificationType: "SYSTEM",
                actionUrl: "/admin/reports",
            })
        )
    );
    const delivered = emailResults.filter((result) => result.status === "fulfilled").length;
    const failed = emailResults.length - delivered;
    if (failed > 0) {
        Sentry.captureMessage("[Support] One or more support notification emails failed", {
            level: failed === emailResults.length ? "error" : "warning",
            tags: { source: "support-form", step: "email-delivery" },
            extra: { attempted: emailResults.length, delivered, failed, category, subject },
        });
    }
    if (delivered === 0 && !notificationsCreated) {
        return {
            success: false,
            error: "Your message was recorded for technical triage, but no administrator notification or support email could be delivered. Please try again later.",
        };
    }

    return { success: true };
}