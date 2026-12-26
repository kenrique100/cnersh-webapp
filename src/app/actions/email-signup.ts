"use server";

import { randomBytes, createHash, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/send-verification-email";
import { enforceActionRateLimit } from "@/lib/action-rate-limit";

const emailSchema = z.string().trim().toLowerCase().email().max(320);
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
 * Email-only registration. No user row is created until the recipient follows
 * the single-use verification link.
 */
export async function requestEmailSignup(rawEmail: string) {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) {
    return { success: false as const, message: "Enter a valid email address." };
  }

  const email = parsed.data;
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
    // Keep the public response generic to avoid disclosing account state.
    return { success: true as const };
  }

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    // Do not disclose whether the address is already registered.
    return { success: true as const };
  }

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
    // Do not log the recipient, token, or verification URL.
    return {
      success: false as const,
      message: "We could not send the verification email. Please try again.",
    };
  }

  return { success: true as const };
}

export type ConfirmSignupResult =
  | { handled: false }
  | { handled: true; success: true; email: string }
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
    if (existing) return { handled: true, success: true, email };

    await db.user.create({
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
    return { handled: true, success: true, email };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return { handled: true, success: true, email };
    }
    throw error;
  }
}
