import { NextRequest } from "next/server";
import { redis } from "@/lib/redis";
import { getClientIp } from "@/lib/rate-limit";
import { checkAuthLockout, clearAuthLockout, recordFailedOtpAttempt } from "@/lib/auth-otp-security";

jest.mock("server-only", () => ({}));
jest.mock("@/lib/redis", () => ({
  redis: { get: jest.fn(), set: jest.fn(), del: jest.fn(), slidingWindow: jest.fn() },
}));
jest.mock("@/lib/rate-limit", () => ({ getClientIp: jest.fn() }));

const request = () => new NextRequest("http://localhost/api/auth", { method: "POST" });

describe("auth OTP lockout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.BETTER_AUTH_SECRET = "test-secret-for-otp-lockout";
    (getClientIp as jest.Mock).mockReturnValue("203.0.113.10");
  });

  it("checks both normalized email and trusted IP lockout keys", async () => {
    (redis.get as jest.Mock).mockResolvedValueOnce(null).mockResolvedValueOnce("1");
    await expect(checkAuthLockout(request(), " User@Example.com ")).resolves.toBe(true);
    expect(redis.get).toHaveBeenCalledTimes(2);
  });

  it("locks email and IP for five hours after the third failed OTP", async () => {
    (redis.slidingWindow as jest.Mock).mockResolvedValue({ allowed: false, count: 3, resetTime: Date.now() + 18000000 });
    await expect(recordFailedOtpAttempt(request(), "user@example.com")).resolves.toBe(true);
    expect(redis.set).toHaveBeenCalledTimes(2);
    expect(redis.set).toHaveBeenNthCalledWith(1, expect.stringContaining("auth:lockout:email:"), "1", 18000);
    expect(redis.set).toHaveBeenNthCalledWith(2, expect.stringContaining("auth:lockout:ip:"), "1", 18000);
  });

  it("does not lock after fewer than three failed attempts", async () => {
    (redis.slidingWindow as jest.Mock).mockResolvedValue({ allowed: true, count: 2, resetTime: Date.now() + 18000000 });
    await expect(recordFailedOtpAttempt(request(), "user@example.com")).resolves.toBe(false);
    expect(redis.set).not.toHaveBeenCalled();
  });

  it("clears lockout and attempt counters after a successful verification", async () => {
    await clearAuthLockout(request(), "user@example.com");
    expect(redis.del).toHaveBeenCalledTimes(4);
  });
});
