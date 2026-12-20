const mockReset_EmailsSend = jest.fn();
const mockReset_ResendConstructor = jest.fn(() => ({
    emails: { send: mockReset_EmailsSend },
}));

jest.mock('resend', () => ({
    Resend: mockReset_ResendConstructor,
}));

jest.mock('@/emails/request-password-email', () => ({
    default: () => null,
}));

describe('sendResetPasswordEmail', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
        process.env = {
            ...originalEnv,
            RESEND_API_KEY: 'test-resend-key',
            NODE_ENV: 'test',
        };
        delete process.env.EMAIL_FROM;
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    it('throws for an invalid email address (no @)', async () => {
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        await expect(
            sendResetPasswordEmail({ to: 'invalid', subject: 'Reset', url: 'https://app.example.com/reset' }),
        ).rejects.toThrow('Invalid recipient email address');

        consoleError.mockRestore();
    });

    it('throws when RESEND_API_KEY is missing', async () => {
        delete process.env.RESEND_API_KEY;
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        await expect(
            sendResetPasswordEmail({ to: 'user@example.com', subject: 'Reset', url: 'https://app.example.com/reset' }),
        ).rejects.toThrow('Email service not configured. Please contact support.');

        expect(consoleError).toHaveBeenCalledWith(
            '[sendResetPasswordEmail] RESEND_API_KEY is not configured',
        );
        consoleError.mockRestore();
    });

    it('sends email using default FROM address', async () => {
        mockReset_EmailsSend.mockResolvedValueOnce({ data: { id: 'email-1' }, error: null });
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        await sendResetPasswordEmail({
            to: 'user@example.com',
            subject: 'Reset your password',
            url: 'https://app.example.com/reset',
        });

        expect(mockReset_ResendConstructor).toHaveBeenCalledWith('test-resend-key');
        expect(mockReset_EmailsSend).toHaveBeenCalledWith(
            expect.objectContaining({
                from: 'CNERSH <info@cameroon-national-ethics-com.net>',
                to: 'user@example.com',
                subject: 'Reset your password',
            }),
        );
    });

    it('uses EMAIL_FROM when configured', async () => {
        process.env.EMAIL_FROM = 'Custom <custom@example.com>';
        mockReset_EmailsSend.mockResolvedValueOnce({ data: { id: 'email-1' }, error: null });
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        await sendResetPasswordEmail({
            to: 'user@example.com',
            subject: 'Reset your password',
            url: 'https://app.example.com/reset',
        });

        expect(mockReset_EmailsSend).toHaveBeenCalledWith(
            expect.objectContaining({ from: 'Custom <custom@example.com>' }),
        );
    });

    it('throws when Resend returns an error object', async () => {
        mockReset_EmailsSend.mockResolvedValueOnce({
            data: null,
            error: { message: 'provider-failed' },
        });
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        await expect(
            sendResetPasswordEmail({ to: 'user@example.com', subject: 'Reset', url: 'https://app.example.com/reset' }),
        ).rejects.toThrow('Failed to send email');

        expect(consoleError).toHaveBeenCalledWith(
            expect.stringContaining('"event":"email.password_reset.dispatch_failed"'),
        );
        consoleError.mockRestore();
    });

    it('returns response on success', async () => {
        const mockResponse = { data: { id: 'email-1' }, error: null };
        mockReset_EmailsSend.mockResolvedValueOnce(mockResponse);
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        const result = await sendResetPasswordEmail({
            to: 'user@example.com',
            subject: 'Reset your password',
            url: 'https://app.example.com/reset',
        });

        expect(result).toBe(mockResponse);
    });

    it('reuses the same Resend instance across calls', async () => {
        mockReset_EmailsSend.mockResolvedValue({ data: { id: 'email-1' }, error: null });
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        await sendResetPasswordEmail({ to: 'one@example.com', subject: 'Reset', url: 'https://app.example.com/reset' });
        await sendResetPasswordEmail({ to: 'two@example.com', subject: 'Reset', url: 'https://app.example.com/reset' });

        expect(mockReset_ResendConstructor).toHaveBeenCalledTimes(1);
    });

    it('logs error details for Error instances', async () => {
        mockReset_EmailsSend.mockRejectedValueOnce(new Error('smtp-down'));
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        await expect(
            sendResetPasswordEmail({ to: 'user@example.com', subject: 'Reset', url: 'https://app.example.com/reset' }),
        ).rejects.toThrow('smtp-down');

        expect(consoleError).toHaveBeenCalledWith(
            expect.stringContaining('"event":"email.password_reset.dispatch_failed"'),
        );
        expect(consoleError).toHaveBeenCalledWith(
            expect.stringContaining('"errorClass":"Error"'),
        );
        expect(consoleError).not.toHaveBeenCalledWith(
            expect.stringContaining('user@example.com'),
        );
        consoleError.mockRestore();
    });

    it('rethrows non-Error failures without logging error details', async () => {
        mockReset_EmailsSend.mockRejectedValueOnce('plain-failure');
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
        const { sendResetPasswordEmail } = await import('@/lib/send-reset-password-email');

        await expect(
            sendResetPasswordEmail({ to: 'user@example.com', subject: 'Reset', url: 'https://app.example.com/reset' }),
        ).rejects.toBe('plain-failure');

        // Structured JSON event with errorClass:"UnknownError" (since a
        // string rejection is not an Error instance).
        expect(consoleError).toHaveBeenCalledWith(
            expect.stringContaining('"event":"email.password_reset.dispatch_failed"'),
        );
        expect(consoleError).toHaveBeenCalledWith(
            expect.stringContaining('"errorClass":"UnknownError"'),
        );

        // No verbose "Error details:" log exists in the new format.
        const errorDetailsCalls = consoleError.mock.calls.filter(
            ([firstArg]) => typeof firstArg === 'string' && firstArg === 'Error details:',
        );
        expect(errorDetailsCalls).toHaveLength(0);

        // The failure log must never echo the recipient email.
        expect(consoleError).not.toHaveBeenCalledWith(
            expect.stringContaining('user@example.com'),
        );

        consoleError.mockRestore();
    });
});