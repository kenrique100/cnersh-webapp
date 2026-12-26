jest.mock("better-auth", () => ({
    betterAuth: jest.fn((config: unknown) => ({ __config: config })),
}));

jest.mock("better-auth/adapters/prisma", () => ({
    prismaAdapter: jest.fn((db: unknown, opts: unknown) => ({
        __prismaAdapter: true,
        db,
        opts,
    })),
}));

jest.mock("better-auth/next-js", () => ({
    nextCookies: jest.fn(() => ({ id: "next-cookies" })),
}));

jest.mock("better-auth/plugins", () => ({
    admin: jest.fn((opts: unknown) => ({ id: "admin", opts })),
    twoFactor: jest.fn((opts: unknown) => ({ id: "two-factor", opts })),
    emailOTP: jest.fn((opts: unknown) => ({ id: "email-otp", opts })),
}));

jest.mock("@/lib/db", () => ({
    db: { __db: true, user: { update: jest.fn() } },
}));

jest.mock("@/lib/cnersh-verification", () => ({
    sendCnershVerificationEmail: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/lib/send-reset-password-email", () => ({
    sendResetPasswordEmail: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/lib/send-otp-email", () => ({
    sendOTPEmail: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/lib/redis", () => ({
    redis: {
        setnx: jest.fn().mockResolvedValue(true),
        set: jest.fn().mockResolvedValue(undefined),
        del: jest.fn().mockResolvedValue(undefined),
    },
}));

jest.mock("@/lib/login-otp-cookie", () => ({
    hashLoginOtpProof: jest.fn(() => "hashed-proof"),
}));

jest.mock("@/lib/permissions", () => ({
    ac: { __ac: true },
    roles: { user: {}, admin: {}, secretariat: {} },
}));

jest.mock("@/lib/auth-redis-storage", () => ({
    authSecondaryStorage: { __storage: true },
}));

import { betterAuth } from "better-auth";
import { admin, twoFactor, emailOTP } from "better-auth/plugins";
import { redis } from "@/lib/redis";
import { sendOTPEmail } from "@/lib/send-otp-email";
import { sendCnershVerificationEmail } from "@/lib/cnersh-verification";

const mockBetterAuth = betterAuth as unknown as jest.Mock;
const mockAdmin = admin as unknown as jest.Mock;
const mockTwoFactor = twoFactor as unknown as jest.Mock;
const mockEmailOTP = emailOTP as unknown as jest.Mock;

type SessionConfig = {
    expiresIn: number;
    updateAge: number;
    cookieCache: {
        enabled: boolean;
        maxAge: number;
    };
};

type AuthConfig = {
    session: SessionConfig;
    [key: string]: unknown;
};

let config: AuthConfig;

beforeAll(async () => {
    process.env.BETTER_AUTH_SECRET =
        "test-secret-00000000000000000000000000000000";
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    process.env.NEXT_PUBLIC_APP_URL = "https://www.cameroon-national-ethics-com.net";
    process.env.GOOGLE_CLIENT_ID = "test-google-id";
    process.env.GOOGLE_CLIENT_SECRET = "test-google-secret";

    await jest.isolateModulesAsync(async () => {
        await import("@/lib/auth");
    });

    config = mockBetterAuth.mock.calls[0][0] as AuthConfig;
});

describe("auth config", () => {
    beforeEach(() => {
        (sendOTPEmail as jest.Mock).mockClear();
        (redis.setnx as jest.Mock).mockClear();
        (redis.set as jest.Mock).mockClear();
        (redis.del as jest.Mock).mockClear();
    });

    it("is registered exactly once with betterAuth", () => {
        expect(mockBetterAuth).toHaveBeenCalledTimes(1);
    });

    describe("session", () => {
        it("uses a 24h session lifetime with a 24h update age", () => {
            expect(config.session.expiresIn).toBe(60 * 60 * 24);
            expect(config.session.updateAge).toBe(60 * 60 * 24);
        });

        it("enables the cookie cache for 60 seconds", () => {
            expect(config.session.cookieCache).toEqual({
                enabled: true,
                maxAge: 60,
            });
        });
    });

    describe("email & password", () => {
        it("disables password credentials", () => {
            const ep = config.emailAndPassword as {
                enabled: boolean;
            };
            expect(ep.enabled).toBe(false);
        });
    });

    describe("email verification", () => {
        it("does not send on sign-up and auto-signs-in after verification", () => {
            const ev = config.emailVerification as {
                sendOnSignUp: boolean;
                autoSignInAfterVerification: boolean;
                expiresIn: number;
            };
            expect(ev.sendOnSignUp).toBe(false);
            expect(ev.autoSignInAfterVerification).toBe(true);
            expect(ev.expiresIn).toBe(60 * 60);
        });

        it("sends the CNERSH single-use verification link for initial signup", async () => {
            const ev = config.emailVerification as {
                sendVerificationEmail: (args: { user: { id: string; email: string; name: string | null } }) => Promise<void>;
            };
            await ev.sendVerificationEmail({
                user: { id: "user-1", email: "person@example.org", name: "Test Person" },
            });
            expect(sendCnershVerificationEmail).toHaveBeenCalledWith({
                id: "user-1",
                email: "person@example.org",
                name: "Test Person",
            });
        });
    });

    describe("trusted origins", () => {
        it("accepts the owned apex and www HTTPS origins", () => {
            expect(config.trustedOrigins).toEqual(expect.arrayContaining([
                "https://cameroon-national-ethics-com.net",
                "https://www.cameroon-national-ethics-com.net",
                "http://localhost:3000",
            ]));
        });
    });

    describe("Google OAuth", () => {
        it("uses the canonical Better Auth callback URI", () => {
            const providers = config.socialProviders as {
                google: { clientId: string; clientSecret: string; redirectURI: string };
            };
            expect(providers.google.redirectURI).toBe("http://localhost:3000/api/auth/callback/google");
        });
    });

    describe("plugins", () => {
        it("registers the admin plugin with the configured roles", () => {
            expect(mockAdmin).toHaveBeenCalledWith(
                expect.objectContaining({
                    ac: { __ac: true },
                    roles: { user: {}, admin: {}, secretariat: {} },
                    defaultRole: "user",
                    adminRoles: ["admin", "secretariat"],
                }),
            );
        });

        it("registers the emailOTP plugin with 6-digit codes and 10-minute expiry", () => {
            expect(mockEmailOTP).toHaveBeenCalledTimes(1);
            const opts = mockEmailOTP.mock.calls[0][0] as {
                disableSignUp: boolean;
                otpLength: number;
                expiresIn: number;
                allowedAttempts: number;
                storeOTP: string;
            };
            expect(opts.disableSignUp).toBe(true);
            expect(opts.otpLength).toBe(6);
            expect(opts.expiresIn).toBe(10 * 60);
            expect(opts.allowedAttempts).toBe(3);
            expect(opts.storeOTP).toBe("hashed");
        });

        it("sets a two-minute resend lock and emails the OTP immediately", async () => {
            const options = mockTwoFactor.mock.calls[0][0] as {
                otpOptions: {
                    period: number;
                    allowedAttempts: number;
                    sendOTP: (args: {
                        user: { id: string; email: string; name: string };
                        otp: string;
                    }) => Promise<void>;
                };
            };
            expect(options.otpOptions.period).toBe(2 * 60);
            expect(options.otpOptions.allowedAttempts).toBe(3);

            await options.otpOptions.sendOTP({
                user: { id: "user-1", email: "user@example.com", name: "Ada" },
                otp: "123456",
            });

            expect(redis.setnx).toHaveBeenCalledWith(
                "auth:otp:send:user-1",
                "1",
                2 * 60,
            );
            expect(redis.set).toHaveBeenCalledWith(
                "auth:otp:proof:user-1",
                "hashed-proof",
                2 * 60,
            );
            expect(sendOTPEmail).toHaveBeenCalledWith({
                to: "user@example.com",
                otpCode: "123456",
                userName: "Ada",
                expiresInMinutes: 2,
            });
        });

        it("rejects a resend while the two-minute lock is active", async () => {
            (redis.setnx as jest.Mock).mockResolvedValueOnce(false);
            const options = mockTwoFactor.mock.calls[0][0] as {
                otpOptions: {
                    period: number;
                    sendOTP: (args: {
                        user: { id: string; email: string; name: string };
                        otp: string;
                    }) => Promise<void>;
                };
            };

            await expect(
                options.otpOptions.sendOTP({
                    user: { id: "user-1", email: "user@example.com", name: "Ada" },
                    otp: "123456",
                }),
            ).rejects.toThrow(
                "A verification code was recently sent. Please wait 2 minutes before requesting another.",
            );
            expect(sendOTPEmail).not.toHaveBeenCalled();
        });

        it("clears the OTP resend lock and proof if email delivery fails", async () => {
            (sendOTPEmail as jest.Mock).mockRejectedValueOnce(new Error("Resend unavailable"));
            const options = mockTwoFactor.mock.calls[0][0] as {
                otpOptions: { sendOTP: (args: { user: { id: string; email: string; name: string }; otp: string }) => Promise<void> };
            };
            await expect(options.otpOptions.sendOTP({
                user: { id: "user-1", email: "user@example.com", name: "Ada" },
                otp: "123456",
            })).rejects.toThrow("Resend unavailable");
            expect(redis.del).toHaveBeenCalledWith("auth:otp:send:user-1");
            expect(redis.del).toHaveBeenCalledWith("auth:otp:proof:user-1");
        });

        it("registers the twoFactor plugin", () => {
            expect(mockTwoFactor).toHaveBeenCalledTimes(1);
        });
    });
});