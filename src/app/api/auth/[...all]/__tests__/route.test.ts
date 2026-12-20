import { NextRequest, NextResponse } from "next/server";
import { POST } from "@/app/api/auth/[...all]/route";

const mockAuthPost = jest.fn();
const mockAuthGet = jest.fn();
const mockGetSession = jest.fn();
const mockRateLimit = jest.fn();
const mockSlidingWindow = jest.fn();

jest.mock("better-auth/next-js", () => ({
  toNextJsHandler: () => ({ POST: (...args: unknown[]) => mockAuthPost(...args), GET: (...args: unknown[]) => mockAuthGet(...args) }),
}));
jest.mock("@/lib/auth", () => ({ auth: { api: { getSession: (...args: unknown[]) => mockGetSession(...args) } } }));
jest.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => mockRateLimit(...args),
  RATE_LIMITS: { authSignIn: {}, authSignUp: {}, passwordReset: {}, verifyEmailResend: {} },
}));
jest.mock("@/lib/redis", () => ({ redis: { slidingWindow: (...args: unknown[]) => mockSlidingWindow(...args) } }));

describe("auth OTP rate limits", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRateLimit.mockResolvedValue(null);
    mockAuthPost.mockResolvedValue(NextResponse.json({ ok: true }));
    mockAuthGet.mockResolvedValue(NextResponse.json({ ok: true }));
    mockGetSession.mockResolvedValue({ user: { id: "user-1" } });
    mockSlidingWindow.mockResolvedValue({ allowed: true, resetTime: Date.now() + 18_000_000 });
  });

  it("limits OTP sends to one request per five-hour window", async () => {
    const request = new NextRequest("https://app.example.com/api/auth/two-factor/send-otp", { method: "POST", body: "{}" });
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(mockRateLimit).toHaveBeenCalledWith(request, { windowMs: 5 * 60 * 60 * 1000, maxRequests: 1 }, "auth-2fa-send");
    expect(mockAuthPost).toHaveBeenCalledTimes(1);
  });

  it("blocks OTP verification when the account has exhausted its three-attempt budget", async () => {
    mockSlidingWindow.mockResolvedValueOnce({ allowed: false, resetTime: Date.now() + 18_000_000 });
    const request = new NextRequest("https://app.example.com/api/auth/two-factor/verify-otp", { method: "POST", body: JSON.stringify({ code: "000000" }) });
    const response = await POST(request);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBeTruthy();
    expect(mockSlidingWindow).toHaveBeenCalledWith(
      "auth:otp:account-attempts:user-1",
      expect.any(Number),
      5 * 60 * 60 * 1000,
      3,
      expect.any(String),
    );
    expect(mockAuthPost).not.toHaveBeenCalled();
  });

  it("applies the same five-hour, three-attempt IP budget to verification", async () => {
    const request = new NextRequest("https://app.example.com/api/auth/two-factor/verify-otp", { method: "POST", body: JSON.stringify({ code: "123456" }) });
    await POST(request);
    expect(mockRateLimit).toHaveBeenCalledWith(request, { windowMs: 5 * 60 * 60 * 1000, maxRequests: 3 }, "auth-2fa-verify");
    expect(mockAuthPost).toHaveBeenCalledTimes(1);
  });
});
