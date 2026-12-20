import React from 'react';
import { render, screen, cleanup, act } from '@testing-library/react';
import { NotificationEmail } from '@/emails/notification-email';

jest.mock('@react-email/components', () => {
    const actual = jest.requireActual('@react-email/components');
    return {
        ...actual,
        Html: ({ children }: { children: React.ReactNode }) => <>{children}</>,
        Head: () => null,
        Body: ({ children }: { children: React.ReactNode }) => <>{children}</>,
        Tailwind: ({ children }: { children: React.ReactNode }) => <>{children}</>,
        Preview: () => null,
    };
});

jest.mock('@react-email/tailwind', () => ({
    Tailwind: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('NotificationEmail', () => {
    afterEach(async () => {
        cleanup();
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
    });

    it('renders userName', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Your protocol was approved."
                    notificationType="PROJECT_STATUS"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                />,
            );
        });
        expect(screen.getByText(/Hi\s+Ada/)).toBeInTheDocument();
    });

    it('renders the CNERSH profile logo', async () => {
        render(<NotificationEmail userName="Ada" notificationMessage="Hello" notificationType="SYSTEM" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        expect(screen.getByAltText("CNERSH")).toBeInTheDocument();
    });

    it('renders notificationMessage', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Your protocol was approved."
                    notificationType="PROJECT_STATUS"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                />,
            );
        });
        expect(screen.getByText('Your protocol was approved.')).toBeInTheDocument();
    });

    it('renders notificationType in lowercase', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Hello"
                    notificationType="PROJECT_STATUS"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                />,
            );
        });
        expect(screen.getByText(/project status/)).toBeInTheDocument();
    });

    it('renders action button when actionUrl is provided', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Hello"
                    notificationType="SYSTEM"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                    actionUrl="https://app.example.com/dashboard"
                />,
            );
        });
        expect(screen.getByText('View Details')).toBeInTheDocument();
    });

    it('does not render action button when actionUrl is not provided', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Hello"
                    notificationType="SYSTEM"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                />,
            );
        });
        expect(screen.queryByText('View Details')).not.toBeInTheDocument();
    });

    // ✅ FIX: removed the stray `unsubscribeUrl="..."` line that sat between
    // `render(...)` and the `expect(...)`. That line was outside JSX, so JS
    // parsed it as an assignment to an undeclared variable, throwing
    //   ReferenceError: unsubscribeUrl is not defined
    // The render is now wrapped in act() like the other tests for consistency.
    it('renders unsubscribe link for optional notifications', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Hello"
                    notificationType="SYSTEM"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                />,
            );
        });
        expect(
            screen.getByRole('link', { name: /unsubscribe from optional emails/i }),
        ).toHaveAttribute('href', 'https://app.example.com/unsubscribe');
    });

    it('renders default appName', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Hello"
                    notificationType="SYSTEM"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                />,
            );
        });
        const matches = screen.getAllByText(/National Ethics Committee/);
        expect(matches.length).toBeGreaterThan(0);
    });

    it('renders custom appName', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Hello"
                    notificationType="SYSTEM"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                    appName="My App"
                />,
            );
        });
        const matches = screen.getAllByText(/My App/);
        expect(matches.length).toBeGreaterThan(0);
    });

    it('renders current year in copyright', async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Hello"
                    notificationType="SYSTEM"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                />,
            );
        });
        expect(screen.getByText(new RegExp(String(new Date().getFullYear())))).toBeInTheDocument();
    });

    it("renders the community activity block when provided", async () => {
        await act(async () => {
            render(
                <NotificationEmail
                    userName="Ada"
                    notificationMessage="Dr. John posted a reply"
                    notificationType="COMMENT"
                    actionUrl="https://app.example.com/community?topic=t1"
                    unsubscribeUrl="https://app.example.com/unsubscribe"
                    communityActivity={{
                        activityType: "New Reply",
                        actorName: "Dr. John",
                        topicTitle: "Ethics Committee Meeting",
                        contentPreview: "We should review the updated submission requirements...",
                    }}
                />
            );
        });

        expect(screen.getByText(/Community activity/)).toBeInTheDocument();
        expect(screen.getByText(/New Reply/)).toBeInTheDocument();
        expect(screen.getByText(/Dr. John/)).toBeInTheDocument();
        expect(screen.getByText(/Ethics Committee Meeting/)).toBeInTheDocument();
        expect(screen.getByText('View Community Topic')).toBeInTheDocument();
    });
});