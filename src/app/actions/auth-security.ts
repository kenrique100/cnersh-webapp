"use server";

import { cookies, headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifiedAuthSession, getDashboardPath } from "@/lib/auth-utils";
import { LOGIN_OTP_COOKIE, signLoginOtpCookie } from "@/lib/login-otp-cookie";
import { PROFESSIONS } from "@/lib/user-display";

export async function markLoginOtpVerified(): Promise<{ success: true; dashboardPath: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.session?.id || !session.session.expiresAt) throw new Error("A completed authentication session is required.");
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
