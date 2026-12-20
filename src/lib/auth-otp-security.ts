import "server-only";
import { createHmac, randomUUID } from "crypto";
import { NextRequest } from "next/server";
import { redis } from "@/lib/redis";

const LOCK_SECONDS = 5 * 60 * 60;
const WINDOW_MS = LOCK_SECONDS * 1000;
const MAX_FAILED = 3;

function clientIp(req: NextRequest): string {
  const value = process.env.TRUSTED_PROXY_MODE === "cloudflare"
    ? req.headers.get("cf-connecting-ip")
    : req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for");
  return (value?.split(",")[0]?.trim() || "unknown").slice(0, 128);
}
function makeKey(kind: "email" | "ip", value: string): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET must be configured");
  const digest = createHmac("sha256", secret).update(value.trim().toLowerCase()).digest("hex");
  return "auth:lockout:" + kind + ":" + digest;
}
function lockKeys(req: NextRequest, email: string): string[] {
  return [...(email.trim() ? [makeKey("email", email)] : []), makeKey("ip", clientIp(req))];
}
export async function checkAuthLockout(req: NextRequest, email: string): Promise<boolean> {
  const values = await Promise.all(lockKeys(req, email).map((key) => redis.get(key)));
  return values.some(Boolean);
}
export async function recordFailedOtpAttempt(req: NextRequest, email: string): Promise<boolean> {
  const keys = lockKeys(req, email);
  const attempts = await Promise.all(keys.map((key) => redis.slidingWindow(key + ":attempts", Date.now(), WINDOW_MS, MAX_FAILED, randomUUID())));
  const locked = attempts.some((item) => item.count >= MAX_FAILED);
  if (locked) await Promise.all(keys.map((key) => redis.set(key, "1", LOCK_SECONDS)));
  return locked;
}
export async function clearAuthLockout(req: NextRequest, email: string): Promise<void> {
  const keys = lockKeys(req, email);
  await Promise.all(keys.flatMap((key) => [redis.del(key), redis.del(key + ":attempts")]));
}
