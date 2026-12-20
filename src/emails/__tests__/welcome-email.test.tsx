import React from 'react';
import { render, screen, cleanup, act } from '@testing-library/react';
import { WelcomeEmail } from '@/emails/welcome-email';

// The template pulls Html/Head/Body/Tailwind from *this* package, so the
// overrides must live here. Mocking "@react-email/tailwind" alone does
// nothing: `jest.requireActual("@react-email/components")` returns the real
// module and its real re-export of Tailwind.
jest.mock('@react-email/components', () => {
    const original = jest.requireActual('@react-email/components');
    return {
        ...original,
        Html: ({ children }: { children: React.ReactNode }) => <>{children}</>,
        Head: () => null,
        Body: ({ children }: { children: React.ReactNode }) => <>{children}</>,
        Tailwind: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    };
});

describe('WelcomeEmail', () => {
    afterEach(async () => {
        cleanup();
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
    });

    it('renders userName', async () => {
        await act(async () => {
            render(<WelcomeEmail userName="Ada" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        });
        expect(await screen.findByText(/Hi Ada/)).toBeInTheDocument();
    });

    it('renders default appName', async () => {
        await act(async () => {
            render(<WelcomeEmail userName="Ada" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        });
        const matches = await screen.findAllByText(/National Ethics Committee/);
        expect(matches.length).toBeGreaterThan(0);
    });

    it('renders custom appName', async () => {
        await act(async () => {
            render(<WelcomeEmail userName="Ada" appName="My App" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        });
        const matches = await screen.findAllByText(/My App/);
        expect(matches.length).toBeGreaterThan(0);
    });

    it('renders the CNERSH profile logo', async () => {
        render(<WelcomeEmail userName="Ada" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        expect(screen.getByAltText("CNERSH")).toBeInTheDocument();
    });

    it('renders the welcome message', async () => {
        await act(async () => {
            render(<WelcomeEmail userName="Ada" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        });
        expect(await screen.findByText(/thrilled to have you/)).toBeInTheDocument();
    });

    it('renders the optional-email unsubscribe link', async () => {
        render(<WelcomeEmail userName="Ada" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        expect(screen.getByRole('link', { name: /unsubscribe from optional emails/i })).toHaveAttribute('href', 'https://app.example.com/unsubscribe');
    });

    it('renders current year in copyright', async () => {
        await act(async () => {
            render(<WelcomeEmail userName="Ada" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        });
        expect(
            await screen.findByText(new RegExp(String(new Date().getFullYear()))),
        ).toBeInTheDocument();
    });

    it('renders the bullet points list', async () => {
        await act(async () => {
            render(<WelcomeEmail userName="Ada" unsubscribeUrl="https://app.example.com/unsubscribe" />);
        });
        expect(await screen.findByText(/Submit research protocols/)).toBeInTheDocument();
        expect(await screen.findByText(/Track the status/)).toBeInTheDocument();
        expect(
            await screen.findByText(/Collaborate with fellow researchers/),
        ).toBeInTheDocument();
    });
});