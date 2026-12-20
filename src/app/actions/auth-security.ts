"use server";

import { cookies, headers } from "next/headers";
import { randomUUID, timingSafeEqual } from "crypto";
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
  const attempt = await redis.slidingWindow("auth:otp:proof-attempt:" + session.user.id, Date.now(), 60_000, 5, randomUUID());
  if (!attempt.allowed) throw new Error("Too many verification attempts. Please request a new code later.");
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

const profileSchema = z.object({
  profession: z.string().trim().min(1).max(100),
  professionOther: z.string().trim().max(100).optional(),
  image: z.string().url().max(2048),
}).refine((value) => PROFESSIONS.some((allowedProfession) => allowedProfession === value.profession) && (value.profession !== "Other" || !!value.professionOther), {
  message: "Please specify your profession.", path: ["professionOther"],
});

export async function completeGoogleProfile(input: unknown): Promise<{ success: true; dashboardPath: string }> {
  const session = await verifiedAuthSession();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) throw new Error("Please provide a valid profession and profile picture.");
  if (new URL(parsed.data.image).protocol !== "https:") throw new Error("Profile pictures must use a secure HTTPS URL.");
  await db.user.update({
    where: { id: session.user.id },
    data: {
      profession: parsed.data.profession,
      professionOther: parsed.data.profession === "Other" ? parsed.data.professionOther : null,
      image: parsed.data.image, onboardingCompleted: true,
    },
  });
  return { success: true, dashboardPath: getDashboardPath(session.user.role) };
}

export async function skipGoogleProfile(): Promise<{ success: true; dashboardPath: string }> {
  const session = await verifiedAuthSession();
  await db.user.update({ where: { id: session.user.id }, data: { onboardingCompleted: true } });
  return { success: true, dashboardPath: getDashboardPath(session.user.role) };
}
