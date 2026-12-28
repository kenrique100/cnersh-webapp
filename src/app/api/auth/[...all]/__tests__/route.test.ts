/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { POST } from "@/app/api/auth/[...all]/route";

const mockAuthPost = jest.fn();
const mockAuthGet = jest.fn();
const mockGetSession = jest.fn();
const mockRateLimit = jest.fn();
const mockCheckAuthLockout = jest.fn();
const mockRecordFailedOtpAttempt = jest.fn();
const mockClearAuthLockout = jest.fn();
const mockRedisGet = jest.fn();

jest.mock("next/server", () => {
  const actual = jest.requireActual("next/server");

  class WorkingNextRequest extends Request {
    nextUrl: URL;
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, init);
      const urlStr =
          typeof input === "string"
              ? input
              : input instanceof URL
                  ? input.toString()
                  : input.url;
      this.nextUrl = new URL(urlStr);
    }
  }

  return {
    ...actual,
    NextRequest: WorkingNextRequest,
  };
});

jest.mock("better-auth/next-js", () => ({
  toNextJsHandler: () => ({
    POST: (...args: unknown[]) => mockAuthPost(...args),
    GET: (...args: unknown[]) => mockAuthGet(...args),
  }),
}));

jest.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
    },
  },
}));

jest.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => mockRateLimit(...args),
  RATE_LIMITS: {
    authSignIn: {},
    authSignUp: {},
    passwordReset: {},
    verifyEmailResend: {},
  },
  getClientIp: jest.fn().mockReturnValue("127.0.0.1"),
}));

jest.mock("@/lib/redis", () => ({
  redis: { get: (...args: unknown[]) => mockRedisGet(...args) },
}));

jest.mock("@/lib/auth-otp-security", () => ({
  checkAuthLockout: (...args: unknown[]) => mockCheckAuthLockout(...args),
  recordFailedOtpAttempt: (...args: unknown[]) => mockRecordFailedOtpAttempt(...args),
  clearAuthLockout: (...args: unknown[]) => mockClearAuthLockout(...args),
}));

function makeNextRequest(url: string, init?: RequestInit): NextRequest {
  const req = new Request(url, init);
  (req as unknown as { nextUrl: URL }).nextUrl = new URL(url);
  return req as unknown as NextRequest;
}

function jsonResponse(payload: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(payload), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

describe("auth OTP rate limits", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRateLimit.mockResolvedValue(null);
    mockAuthPost.mockResolvedValue(jsonResponse({ ok: true }));
    mockAuthGet.mockResolvedValue(jsonResponse({ ok: true }));
    mockGetSession.mockResolvedValue({
      user: { id: "user-1", email: "user@example.com" },
    });
    mockCheckAuthLockout.mockResolvedValue(false);
    mockRecordFailedOtpAttempt.mockResolvedValue(false);
    mockClearAuthLockout.mockResolvedValue(undefined);
    mockRedisGet.mockResolvedValue(null);
  });

  it("forwards a normalized email to Better Auth for password sign-in", async () => {
    let forwardedBody: unknown;
    mockAuthPost.mockImplementationOnce(async (request: Request) => {
      forwardedBody = await request.json();
      return jsonResponse({ ok: true });
    });
    const request = makeNextRequest(
        "https://app.example.com/api/auth/sign-in/email",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "  Person@GOV.CM  ", password: "valid-password" }),
        },
    );

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(forwardedBody).toEqual(expect.objectContaining({
      email: "person@gov.cm",
      password: "valid-password",
    }));
    expect(mockClearAuthLockout).toHaveBeenCalledWith(expect.any(NextRequest), "person@gov.cm");
  });

  it("forwards a normalized email to Better Auth for account registration", async () => {
    let forwardedBody: unknown;
    mockAuthPost.mockImplementationOnce(async (request: Request) => {
      forwardedBody = await request.json();
      return jsonResponse({ ok: true });
    });
    const request = makeNextRequest(
        "https://app.example.com/api/auth/sign-up/email",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Test Person",
            email: "  Person@GOV.CM  ",
            password: "StrongPassword123!",
            profession: "Researcher",
          }),
        },
    );

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(forwardedBody).toEqual(expect.objectContaining({
      email: "person@gov.cm",
      profession: "Researcher",
    }));
  });

  it("rejects disposable email domains before forwarding account registration", async () => {
    const request = makeNextRequest(
        "https://app.example.com/api/auth/sign-up/email",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Temporary User",
            email: "tester@mailinator.com",
            password: "StrongPassword123!",
            profession: "Researcher",
          }),
        },
    );

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(expect.objectContaining({
      code: "INVALID_EMAIL",
      message: "Temporary or disposable email addresses are not allowed.",
    }));
    expect(mockAuthPost).not.toHaveBeenCalled();
  });

  it("limits OTP sends to one request per five-hour window", async () => {
    const request = makeNextRequest(
        "https://app.example.com/api/auth/two-factor/send-otp",
        { method: "POST", body: "{}" },
    );
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(mockRateLimit).toHaveBeenCalledWith(
        request,
        { windowMs: 5 * 60 * 60 * 1000, maxRequests: 20 },
        "auth-2fa-send",
    );
    expect(mockAuthPost).toHaveBeenCalledTimes(1);
  });

  it("returns a normal cooldown response before Better Auth when an OTP was recently sent", async () => {
    mockRedisGet.mockResolvedValueOnce("1");
    const request = makeNextRequest(
        "https://app.example.com/api/auth/two-factor/send-otp",
        { method: "POST", body: "{}" },
    );
    const response = await POST(request);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(await response.json()).toEqual(expect.objectContaining({
      code: "OTP_COOLDOWN",
      message: expect.stringContaining("recently sent"),
    }));
    expect(mockAuthPost).not.toHaveBeenCalled();
  });

  it("blocks verification when the account/IP lockout is active", async () => {
    mockCheckAuthLockout.mockResolvedValueOnce(true);
    const request = makeNextRequest(
        "https://app.example.com/api/auth/two-factor/verify-otp",
        { method: "POST", body: JSON.stringify({ code: "000000" }) },
    );
    const response = await POST(request);
    expect(response.status).toBe(429);
    expect(mockAuthPost).not.toHaveBeenCalled();
  });

  it("records a failed OTP attempt when verification fails", async () => {
    mockAuthPost.mockResolvedValueOnce(
        jsonResponse({ error: "invalid_otp" }, { status: 400 }),
    );
    const request = makeNextRequest(
        "https://app.example.com/api/auth/two-factor/verify-otp",
        { method: "POST", body: JSON.stringify({ code: "123456" }) },
    );
    await POST(request);
    expect(mockRecordFailedOtpAttempt).toHaveBeenCalledWith(
        request,
        "user@example.com",
    );
    expect(mockClearAuthLockout).not.toHaveBeenCalled();
  });

  it("clears the lockout when verification succeeds", async () => {
    mockAuthPost.mockResolvedValueOnce(jsonResponse({ ok: true }));
    const request = makeNextRequest(
        "https://app.example.com/api/auth/two-factor/verify-otp",
        { method: "POST", body: JSON.stringify({ code: "123456" }) },
    );
    await POST(request);
    expect(mockClearAuthLockout).toHaveBeenCalledWith(
        request,
        "user@example.com",
    );
    expect(mockRecordFailedOtpAttempt).not.toHaveBeenCalled();
  });
});