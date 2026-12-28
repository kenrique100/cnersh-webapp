"use server";

import { randomBytes, createHash, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { LOGIN_OTP_COOKIE, signLoginOtpCookie } from "@/lib/login-otp-cookie";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/send-verification-email";
import { enforceActionRateLimit } from "@/lib/action-rate-limit";
import { validateEmailAddress } from "@/lib/email-validation";

const SIGNUP_TOKEN_PREFIX = "cnersh-signup:";
const SIGNUP_TOKEN_TTL_MS = 60 * 60 * 1000;
const TERMS_VERSION = "2026-12-26";

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function verificationUrl(token: string) {
  const base =
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.BETTER_AUTH_URL ||
      "http://localhost:3000";
  const url = new URL("/verify-email/confirm", base);
  url.searchParams.set("token", token);
  return url.toString();
}

/**
 * Email-only registration. Policy acceptance is required before a confirmation
 * link can be issued; the acceptance record is committed after email ownership
 * is proven by following that link.
 */
export async function requestEmailSignup(rawEmail: string, acceptedPolicy: boolean) {
  // Server actions are callable without using the signup page. Apply the
  // exact same syntax and disposable-domain policy here as the auth API.
  if (typeof rawEmail !== "string") {
    return { success: false as const, message: "Enter a valid email address." };
  }
  const emailValidation = validateEmailAddress(rawEmail);
  if (!emailValidation.valid) {
    return { success: false as const, message: emailValidation.message };
  }
  if (acceptedPolicy !== true) {
    return { success: false as const, message: "You must accept the Terms of Use and Privacy Policy before signing up." };
  }

  const email = emailValidation.value;
  const hdrs = await headers();
  const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      hdrs.get("x-real-ip") ||
      "unknown";

  try {
    await enforceActionRateLimit(
        `email-signup-ip:${ip}`,
        { windowMs: 15 * 60 * 1000, maxRequests: 10 },
        "email-signup-ip",
        "Too many requests. Please try again later."
    );
    await enforceActionRateLimit(
        `email-signup-email:${email}`,
        { windowMs: 15 * 60 * 1000, maxRequests: 3 },
        "email-signup-email",
        "Too many requests. Please try again later."
    );
  } catch {
    return { success: true as const };
  }

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) return { success: true as const };

  const token = randomBytes(32).toString("base64url");
  const identifier = `${SIGNUP_TOKEN_PREFIX}${email}`;
  await db.verification.deleteMany({ where: { identifier } });
  await db.verification.create({
    data: {
      id: randomUUID(),
      identifier,
      value: tokenDigest(token),
      expiresAt: new Date(Date.now() + SIGNUP_TOKEN_TTL_MS),
    },
  });

  try {
    await sendVerificationEmail({
      to: email,
      verificationUrl: verificationUrl(token),
      userName: "there",
    });
  } catch {
    return {
      success: false as const,
      message: "We could not send the verification email. Please try again.",
    };
  }

  return { success: true as const };
}

/** Check whether a confirmation token belongs to the email-only signup flow. */
export async function isEmailSignupToken(rawToken: string): Promise<boolean> {
  const token = z.string().min(20).max(128).safeParse(rawToken);
  if (!token.success) return false;
  const row = await db.verification.findFirst({
    where: { value: tokenDigest(token.data) },
    select: { identifier: true },
  });
  return Boolean(row?.identifier.startsWith(SIGNUP_TOKEN_PREFIX));
}

export type ConfirmSignupResult =
    | { handled: false }
    | { handled: true; success: true; email: string; redirectTo: string }
    | { handled: true; success: false };

/** Consumes only pending email-signup tokens; legacy verification uses its existing handler. */
export async function confirmEmailSignup(rawToken: string): Promise<ConfirmSignupResult> {
  const token = z.string().min(20).max(128).safeParse(rawToken);
  if (!token.success) return { handled: false };

  const row = await db.verification.findFirst({
    where: { value: tokenDigest(token.data) },
  });
  if (!row || !row.identifier.startsWith(SIGNUP_TOKEN_PREFIX)) {
    return { handled: false };
  }

  await db.verification.delete({ where: { id: row.id } });
  if (row.expiresAt.getTime() < Date.now()) {
    return { handled: true, success: false };
  }

  const email = row.identifier.slice(SIGNUP_TOKEN_PREFIX.length);
  try {
    const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      return { handled: true, success: true, email, redirectTo: "/sign-in?verified=1&email=" + encodeURIComponent(email) };
    }

    const user = await db.user.create({
      data: {
        email,
        name: "CNERSH Member",
        role: "user",
        emailVerified: true,
        cnershVerified: true,
        onboardingCompleted: false,
        termsAcceptances: {
          create: {
            policyVersion: TERMS_VERSION,
            source: "email-signup-confirmation",
          },
        },
      },
    });

    // The single-use signup link is the email ownership proof. Establish the
    // session so the member lands on the homepage, where required onboarding opens.
    const context = await auth.$context;
    const session = await context.internalAdapter.createSession(user.id, false);
    if (!session) throw new Error("Unable to create the verified signup session.");
    const maxAge = Math.max(0, Math.floor((session.expiresAt.getTime() - Date.now()) / 1000));
    const sessionCookie = context.createAuthCookie("session_token", { maxAge });
    const cookieStore = await cookies();
    const { sameSite: _sameSite, ...restAttributes } = sessionCookie.attributes;
    cookieStore.set(sessionCookie.name, session.token, {
      ...restAttributes,
      sameSite: "lax",
      expires: session.expiresAt,
      maxAge,
    });
    cookieStore.set(LOGIN_OTP_COOKIE, signLoginOtpCookie(session.id, session.expiresAt), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: session.expiresAt,
      maxAge,
    });

    return { handled: true, success: true, email, redirectTo: "/" };
  } catch (error) {
    if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
    ) {
      return {
        handled: true,
        success: true,
        email,
        redirectTo: "/sign-in?verified=1&email=" + encodeURIComponent(email),
      };
    }
    throw error;
  }
}