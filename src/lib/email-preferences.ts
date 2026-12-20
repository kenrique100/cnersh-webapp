import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30;
const secret = () => process.env.EMAIL_PREFERENCES_SECRET || process.env.BETTER_AUTH_SECRET;

function sign(payload: string) {
  const key = secret();
  if (!key) throw new Error("EMAIL_PREFERENCES_SECRET or BETTER_AUTH_SECRET must be configured");
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function createUnsubscribeToken(email: string, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({
    email: email.trim().toLowerCase(),
    exp: Math.floor(now / 1000) + TOKEN_TTL_SECONDS,
  })).toString("base64url");
  return payload + "." + sign(payload);
}

export function verifyUnsubscribeToken(token: string, now = Date.now()): string | null {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  const expected = sign(payload);
  const suppliedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email?: string; exp?: number };
    if (!value.email || !value.email.includes("@") || !value.exp || value.exp < Math.floor(now / 1000)) return null;
    return value.email.toLowerCase();
  } catch {
    return null;
  }
}

export function getUnsubscribeUrl(email: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL;
  if (!baseUrl) throw new Error("NEXT_PUBLIC_APP_URL or BETTER_AUTH_URL must be configured");
  return new URL("/email-preferences/unsubscribe?token=" + encodeURIComponent(createUnsubscribeToken(email)), baseUrl).toString();
}

export async function canReceiveOptionalEmail(email: string) {
  const user = await db.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { optionalEmailsEnabled: true },
  });
  // Preserve delivery to external recipients that do not have a CNERSH account.
  return user?.optionalEmailsEnabled ?? true;
}
