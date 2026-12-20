import "server-only";

import { createHmac, timingSafeEqual } from "crypto";

export const LOGIN_OTP_COOKIE = "cn_login_otp_verified";

export function hashLoginOtpProof(userId: string, otp: string, secret = process.env.BETTER_AUTH_SECRET): string {
  if (!secret) throw new Error("BETTER_AUTH_SECRET must be configured");
  return createHmac("sha256", secret).update(userId + ":" + otp).digest("hex");
}

function signature(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function signLoginOtpCookie(sessionId: string, expiresAt: Date, secret = process.env.BETTER_AUTH_SECRET): string {
  if (!secret) throw new Error("BETTER_AUTH_SECRET must be configured");
  const payload = Buffer.from(sessionId + "|" + expiresAt.getTime()).toString("base64url");
  return payload + "." + signature(payload, secret).toString("base64url");
}

export function verifyLoginOtpCookie(value: string | undefined, sessionId: string, expiresAt: Date, secret = process.env.BETTER_AUTH_SECRET): boolean {
  if (!value || !secret || expiresAt.getTime() <= Date.now()) return false;
  const [payload, suppliedSignature, extra] = value.split(".");
  if (!payload || !suppliedSignature || extra !== undefined) return false;
  const expectedPayload = Buffer.from(sessionId + "|" + expiresAt.getTime()).toString("base64url");
  if (payload !== expectedPayload) return false;
  const supplied = Buffer.from(suppliedSignature, "base64url");
  const expected = signature(payload, secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
