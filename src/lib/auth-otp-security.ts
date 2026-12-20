import "server-only";
import { createHmac, randomUUID } from "crypto";
import { NextRequest } from "next/server";
import { redis } from "@/lib/redis";
import { getClientIp } from "@/lib/rate-limit";

const LOCK_SECONDS = 5 * 60 * 60;
const WINDOW_MS = LOCK_SECONDS * 1000;
const MAX_FAILED = 3;

function makeKey(kind: "email" | "ip", value: string): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET must be configured");
  const digest = createHmac("sha256", secret).update(value.trim().toLowerCase()).digest("hex");
  return "auth:lockout:" + kind + ":" + digest;
}
function lockKeys(req: NextRequest, email: string): string[] {
  const ip = getClientIp(req);
  return [
    ...(email.trim() ? [makeKey("email", email)] : []),
    ...(ip ? [makeKey("ip", ip)] : []),
  ];
}
export async function checkAuthLockout(req: NextRequest, email: string): Promise<boolean> {
  const keys = lockKeys(req, email);
  const values = await Promise.all(keys.map((key) => redis.get(key)));
  return values.some(Boolean);
}
export async function recordFailedOtpAttempt(req: NextRequest, email: string): Promise<boolean> {
  const keys = lockKeys(req, email);
  if (!keys.length) return false;
  const attempts = await Promise.all(keys.map((key) => redis.slidingWindow(key + ":attempts", Date.now(), WINDOW_MS, MAX_FAILED, randomUUID())));
  const locked = attempts.some((item) => item.count >= MAX_FAILED);
  if (locked) await Promise.all(keys.map((key) => redis.set(key, "1", LOCK_SECONDS)));
  return locked;
}
export async function clearAuthLockout(req: NextRequest, email: string): Promise<void> {
  const keys = lockKeys(req, email);
  await Promise.all(keys.flatMap((key) => [redis.del(key), redis.del(key + ":attempts")]));
}
