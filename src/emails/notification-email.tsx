import { EmailBrandHeader, EmailBrandFooter } from "@/emails/email-branding";
import {
    Body,
    Button,
    Container,
    Head,
    Html,
    Preview,
    Section,
    Tailwind,
    Text,
    Hr,
} from "@react-email/components";

/**
 * Optional payload used to render a richer community-activity email.
 * When absent, the generic notification layout is used.
 */
export interface CommunityActivityEmailPayload {
    activityType: string;
    actorName: string;
    topicTitle: string;
    contentPreview: string;
}

interface NotificationEmailProps {
    userName: string;
    notificationMessage: string;
    notificationType: string;
    actionUrl?: string;
    appName?: string;
    /** Optional community activity block — renders in place of the generic message. */
    communityActivity?: CommunityActivityEmailPayload;
    /** Suggested response shown only on support-desk notifications. */
    replyTemplate?: string;
    unsubscribeUrl: string;
}

export const NotificationEmail = ({
                                      userName,
                                      notificationMessage,
                                      notificationType,
                                      actionUrl,
                                      appName = "National Ethics Committee for Health Research on Humans",
                                      communityActivity,
                                      replyTemplate,
                                      unsubscribeUrl,
                                  }: NotificationEmailProps) => (
    <Html>
        <Head />
        <Tailwind>
            <Body className="bg-white font-sans" style={{ backgroundImage: "linear-gradient(rgba(248,250,252,.78), rgba(248,250,252,.78)), url(" + (process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL || "https://cameroon-national-ethics-com.net") + "/background.png)", backgroundSize: "cover", backgroundPosition: "center" }}>
                <Preview>{notificationMessage}</Preview>
                <Container className="mx-auto py-5 pb-12 px-4 max-w-[600px]">
                    <EmailBrandHeader appName={appName} />


                    <Hr className="border border-solid border-gray-200 my-6" />

                    <Text className="text-[16px] leading-6.5 text-gray-800">
                        Hi {userName},
                    </Text>

                    <Text className="text-[16px] leading-6.5 text-gray-700">
                        You have a new{" "}
                        <strong>{notificationType.toLowerCase().replace("_", " ")}</strong>{" "}
                        notification:
                    </Text>

                    {communityActivity ? (
                        <Section className="my-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <Text className="text-[12px] uppercase tracking-wide text-gray-500 m-0 mb-3">
                                Community activity
                            </Text>
                            <Text className="text-[14px] text-gray-800 m-0">
                                <strong>Activity:</strong> {communityActivity.activityType}
                            </Text>
                            <Text className="text-[14px] text-gray-800 m-0 mt-1">
                                <strong>Actor:</strong> {communityActivity.actorName}
                            </Text>
                            <Text className="text-[14px] text-gray-800 m-0 mt-3">
                                <strong>Topic:</strong> {communityActivity.topicTitle}
                            </Text>
                            <Text className="text-[14px] text-gray-800 m-0 mt-1">
                                <strong>Preview:</strong> {communityActivity.contentPreview}
                            </Text>
                        </Section>
                    ) : (
                        <Section className="my-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <Text className="text-[15px] text-gray-800 m-0">
                                {notificationMessage}
                            </Text>
                        </Section>
                    )}

                    {replyTemplate && (
                        <Section className="my-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
                            <Text className="m-0 mb-2 text-[13px] font-semibold text-blue-900">
                                Suggested administrator reply
                            </Text>
                            <Text className="m-0 whitespace-pre-wrap text-[14px] leading-6 text-gray-800">
                                {replyTemplate}
                            </Text>
                            <Text className="mt-3 mb-0 text-[12px] text-gray-600">
                                Reply directly to this email to respond to the requester. The reply address is set to the requester's email.
                            </Text>
                        </Section>
                    )}

                    {actionUrl && (
                        <Section className="text-center my-8">
                            <Button
                                className="bg-[#5F51E8] rounded-md text-white text-[16px] font-medium no-underline text-center px-6 py-3"
                                href={actionUrl}
                            >
                                {communityActivity ? "View Community Topic" : "View Details"}
                            </Button>
                        </Section>
                    )}

                    <Hr className="border border-solid border-gray-200 my-6" />

                    <Text className="text-[#8898aa] text-[12px] text-center">
                        This is an automated notification from {appName}.
                    </Text>

                            <EmailBrandFooter appName={appName} unsubscribeUrl={unsubscribeUrl} />
        </Container>
            </Body>
        </Tailwind>
    </Html>
);

export default NotificationEmail;