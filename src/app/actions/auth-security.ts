"use server";

import { cookies, headers } from "next/headers";
import { timingSafeEqual } from "crypto";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifiedAuthSession, getDashboardPath } from "@/lib/auth-utils";
import { LOGIN_OTP_COOKIE, signLoginOtpCookie, hashLoginOtpProof } from "@/lib/login-otp-cookie";
import { redis } from "@/lib/redis";
import { PROFESSIONS } from "@/lib/user-display";

export async function markLoginOtpVerified(otpCode: string): Promise<{ success: true; dashboardPath: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.session?.id || !session.session.expiresAt) throw new Error("A completed authentication session is required.");
  if (!/^\d{6}$/.test(otpCode)) throw new Error("Enter the six-digit verification code.");
  const proofKey = "auth:otp:proof:" + session.user.id;
  const storedProof = await redis.get(proofKey);
  if (!storedProof) throw new Error("The verification code has expired. Please request a new one.");
  const expectedProof = Buffer.from(hashLoginOtpProof(session.user.id, otpCode), "hex");
  const actualProof = Buffer.from(storedProof, "hex");
  if (actualProof.length !== expectedProof.length || !timingSafeEqual(actualProof, expectedProof)) throw new Error("The verification code is invalid or expired.");
  if (!(await redis.compareAndDelete(proofKey, storedProof))) throw new Error("The verification code has already been used. Please request a new one.");
  // A successful sign-in consumes the resend lock so the user can request a
  // fresh challenge during a later login instead of waiting five hours.
  await redis.del("auth:otp:send:" + session.user.id);
  const expiresAt = new Date(session.session.expiresAt);
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  if (!maxAge) throw new Error("The authentication session has expired. Please sign in again.");
  (await cookies()).set(LOGIN_OTP_COOKIE, signLoginOtpCookie(session.session.id, expiresAt), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
    path: "/", expires: expiresAt, maxAge,
  });
  return { success: true, dashboardPath: getDashboardPath(session.user.role) };
}


/**
 * Finalize an email-OTP sign-in. The API route writes this one-use marker
 * only after Better Auth has accepted the OTP; an arbitrary authenticated
 * session cannot call this action to bypass the CNERSH login gate.
 */
export async function markEmailOtpVerified(): Promise<{ success: true; dashboardPath: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.session?.id || !session.session.expiresAt) {
    throw new Error("A completed authentication session is required.");
  }

  const markerKey = "auth:email-otp:verified:" + session.user.id;
  const marker = await redis.get(markerKey);
  if (!marker || !(await redis.compareAndDelete(markerKey, marker))) {
    throw new Error("The email verification could not be finalized. Please sign in again.");
  }

  const expiresAt = new Date(session.session.expiresAt);
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  if (!maxAge) throw new Error("The authentication session has expired. Please sign in again.");

  (await cookies()).set(LOGIN_OTP_COOKIE, signLoginOtpCookie(session.session.id, expiresAt), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    maxAge,
  });

  return { success: true, dashboardPath: getDashboardPath(session.user.role) };
}

const profileSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_ ]+$/, "Username may contain letters, numbers, spaces and underscores.").refine((value) => value.replace(/\s+/g, " ").length >= 3, "Username must be at least 3 characters."),
  profession: z.string().trim().min(1).max(100),
  professionOther: z.string().trim().max(100).optional(),
  image: z.string().url().max(2048).nullable().optional(),
}).refine((value) => PROFESSIONS.some((allowedProfession) => allowedProfession === value.profession) && (value.profession !== "Other" || !!value.professionOther), {
  message: "Please specify your profession.", path: ["professionOther"],
});

export async function completeGoogleProfile(input: unknown): Promise<{ success: true; dashboardPath: string }> {
  const session = await verifiedAuthSession();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message || "Please provide a valid username, profession and profile picture.");
  if (parsed.data.image && new URL(parsed.data.image).protocol !== "https:") throw new Error("Profile pictures must use a secure HTTPS URL.");
  const username = parsed.data.username.trim().replace(/\s+/g, " ").toLowerCase();
  const existingUsername = await db.user.findFirst({ where: { username, NOT: { id: session.user.id } }, select: { id: true } });
  if (existingUsername) throw new Error("That username is already taken. Please choose another.");
  try {
  await db.user.update({
    where: { id: session.user.id },
    data: {
      username,
      profession: parsed.data.profession,
      professionOther: parsed.data.profession === "Other" ? parsed.data.professionOther : null,
      image: parsed.data.image ?? undefined, onboardingCompleted: true,
    },
  });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw new Error("That username is already taken. Please choose another.");
    throw error;
  }
  return { success: true, dashboardPath: getDashboardPath(session.user.role) };
}

export async function skipGoogleProfile(): Promise<{ success: true; dashboardPath: string }> {
  const session = await verifiedAuthSession();
  await db.user.update({ where: { id: session.user.id }, data: { onboardingCompleted: true } });
  return { success: true, dashboardPath: getDashboardPath(session.user.role) };
}
