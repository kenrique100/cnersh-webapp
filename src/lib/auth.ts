import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "@/lib/db";
import { nextCookies } from "better-auth/next-js";
import { sendCnershVerificationEmail } from "@/lib/cnersh-verification";
import { ac, roles } from "./permissions";
import { admin, twoFactor, emailOTP } from "better-auth/plugins";
import { sendOTPEmail } from "@/lib/send-otp-email";
import { redis } from "@/lib/redis";
import { hashLoginOtpProof } from "@/lib/login-otp-cookie";
import { authSecondaryStorage } from "./auth-redis-storage";

const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

function readEnv(name: string, buildPlaceholder: string): string {
  const value = process.env[name];
  if (value) return value;
  if (isBuildPhase) return buildPlaceholder;
  throw new Error(`${name} must be set`);
}

const authSecret = readEnv(
    "BETTER_AUTH_SECRET",
    "build-placeholder-secret-not-used-at-runtime-0000"
);
const authBaseUrl = readEnv("BETTER_AUTH_URL", "http://localhost:3000");
const googleClientId = readEnv("GOOGLE_CLIENT_ID", "build-placeholder-google-id");
const googleClientSecret = readEnv(
    "GOOGLE_CLIENT_SECRET",
    "build-placeholder-google-secret"
);

// The public site is served on www, while DNS and older environment
// configurations may still point at the apex domain. Better Auth compares
// browser Origin values exactly, so explicitly trust both owned HTTPS hosts.
// Do not add wildcard Vercel preview origins here.
const publicSiteOrigins = [
  "https://cameroon-national-ethics-com.net",
  "https://www.cameroon-national-ethics-com.net",
];

const configuredTrustedOrigins = [
  authBaseUrl,
  process.env.NEXT_PUBLIC_APP_URL,
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(","),
]
  .map((origin) => origin?.trim())
  .filter((origin): origin is string => Boolean(origin));

const trustedOrigins = Array.from(
  new Set([...configuredTrustedOrigins, ...publicSiteOrigins])
);

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  secondaryStorage: authSecondaryStorage,
  secret: authSecret,
  baseURL: authBaseUrl,
  trustedOrigins,

  // Keep the cookie cache short so role changes become visible quickly;
  // server-side account checks remain authoritative on every protected action.
  session: { expiresIn: 60 * 60 * 24, updateAge: 60 * 60 * 24, cookieCache: { enabled: true, maxAge: 5 } },

  // Password credentials are deliberately disabled. All email accounts use OTP.
  emailAndPassword: { enabled: false },

  rateLimit: { enabled: true, window: 60, max: 10 },

  emailVerification: {
    sendOnSignUp: false,
    autoSignInAfterVerification: true,
    // Verification tokens expire after 1 hour. Better Auth also
    // invalidates them after a single successful verification.
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user }) => {
      if (!user?.email)
        throw new Error("User email is required for verification");
      // Use the same single-use CNERSH token flow for initial signup and
      // resend. Mixing Better Auth's callback URL with the custom verification
      // page left users with links that could not be completed in the UI.
      await sendCnershVerificationEmail({
        id: user.id,
        email: user.email,
        name: user.name ?? "User",
      });
    },
  },

  user: {
    additionalFields: {
      gender: {
        type: "string",
        required: false,
        input: true,
        validate: (value: string) =>
            value
                ? ["male", "female"].includes(value) || "Invalid gender value"
                : true,
      },
      profession: { type: "string", required: false, input: true },
      professionOther: { type: "string", required: false, input: true },
      onboardingCompleted: { type: "boolean", required: false, defaultValue: false, input: false },
      title: { type: "string", required: false, input: true },
      welcomeEmailSent: { type: "boolean", default: false },
      // Email/password accounts must complete CNERSH email verification.
      // Verified Google identities are trusted by the create hook below.
      cnershVerified: { type: "boolean", default: false },
    },
  },

  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      prompt: "select_account",
      redirectURI: `${authBaseUrl}/api/auth/callback/google`,
    },
  },

  // CNERSH policy hooks.
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // Google OAuth has already verified ownership of the email address.
          // Treat that trusted provider verification as the CNERSH email gate.
          if (user.emailVerified) {
            await db.user.update({
              where: { id: user.id },
              data: { cnershVerified: true },
            });
          }
        },
      },
      update: {
        after: async (user) => {
          // Mirror Better Auth's verified email state into the application gate.
          // This covers email/password verification and verified OAuth identities.
          if (user.emailVerified && !(user as { cnershVerified?: boolean }).cnershVerified) {
            await db.user.update({
              where: { id: user.id },
              data: { cnershVerified: true },
            });
          }
        },
      },
    },
  },

  plugins: [
    emailOTP({
      disableSignUp: true,
      otpLength: 6,
      expiresIn: 10 * 60,
      allowedAttempts: 3,
      storeOTP: "hashed",
      async sendVerificationOTP({ email, otp }) {
        await sendOTPEmail({
          to: email,
          otpCode: otp,
          userName: undefined,
          expiresInMinutes: 10,
        });
      },
    }),
    admin({
      ac,
      roles,
      defaultRole: "user",
      adminRoles: ["admin", "secretariat"],
    }),
    twoFactor({
      otpOptions: {
        period: 60,
        allowedAttempts: 3,
        storeOTP: "hashed",
        async sendOTP({ user, otp }) {
          const allowed = await redis.setnx("auth:otp:send:" + user.id, "1", 60);
          if (!allowed) throw new Error("A verification code was recently sent. Please wait 1 minute before requesting another.");
          const proofKey = "auth:otp:proof:" + user.id;
          try {
            await redis.set(proofKey, hashLoginOtpProof(user.id, otp), 60);
            await sendOTPEmail({ to: user.email, otpCode: otp, userName: user.name ?? undefined, expiresInMinutes: 1 });
          } catch (error) {
            // A failed provider dispatch must not leave a stale resend lock or
            // a proof for a code the user never received.
            await Promise.all([
              redis.del("auth:otp:send:" + user.id),
              redis.del(proofKey),
            ]);
            throw error;
          }
        },
      },
    }),
    nextCookies(),
  ],
});