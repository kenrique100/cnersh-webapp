import { NextRequest, NextResponse } from "next/server";
import { POST } from "@/app/api/auth/[...all]/route";

const mockAuthPost = jest.fn();
const mockAuthGet = jest.fn();
const mockGetSession = jest.fn();
const mockRateLimit = jest.fn();

jest.mock("better-auth/next-js", () => ({
  toNextJsHandler: () => ({ POST: (...args: unknown[]) => mockAuthPost(...args), GET: (...args: unknown[]) => mockAuthGet(...args) }),
}));
jest.mock("@/lib/auth", () => ({ auth: { api: { getSession: (...args: unknown[]) => mockGetSession(...args) } } }));
jest.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => mockRateLimit(...args),
  RATE_LIMITS: { authSignIn: {}, authSignUp: {}, passwordReset: {}, verifyEmailResend: {} },
}));

describe("auth OTP rate limits", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRateLimit.mockResolvedValue(null);
    mockAuthPost.mockResolvedValue(NextResponse.json({ ok: true }));
    mockAuthGet.mockResolvedValue(NextResponse.json({ ok: true }));
    mockGetSession.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("limits OTP sends to one request per five-hour window", async () => {
    const request = new NextRequest("https://app.example.com/api/auth/two-factor/send-otp", { method: "POST", body: "{}" });
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(mockRateLimit).toHaveBeenCalledWith(request, { windowMs: 5 * 60 * 60 * 1000, maxRequests: 20 }, "auth-2fa-send");
    expect(mockAuthPost).toHaveBeenCalledTimes(1);
  });

  it("blocks verification when the five-hour IP abuse ceiling is exhausted", async () => {
    mockRateLimit.mockResolvedValueOnce(NextResponse.json({ message: "Too many requests" }, { status: 429 }));
    const request = new NextRequest("https://app.example.com/api/auth/two-factor/verify-otp", { method: "POST", body: JSON.stringify({ code: "000000" }) });
    const response = await POST(request);
    expect(response.status).toBe(429);
    expect(mockAuthPost).not.toHaveBeenCalled();
  });

  it("applies the same five-hour, three-attempt IP budget to verification", async () => {
    const request = new NextRequest("https://app.example.com/api/auth/two-factor/verify-otp", { method: "POST", body: JSON.stringify({ code: "123456" }) });
    await POST(request);
    expect(mockRateLimit).toHaveBeenCalledWith(request, { windowMs: 5 * 60 * 60 * 1000, maxRequests: 30 }, "auth-2fa-verify");
    expect(mockAuthPost).toHaveBeenCalledTimes(1);
  });
});
