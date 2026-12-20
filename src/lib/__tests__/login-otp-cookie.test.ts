jest.mock("server-only", () => ({}));

import { hashLoginOtpProof, signLoginOtpCookie, verifyLoginOtpCookie } from "@/lib/login-otp-cookie";

describe("login OTP proof and session cookie", () => {
  const secret = "test-login-otp-secret";
  const expiry = new Date(Date.now() + 60_000);

  it("hashes a code with the user identity so proofs cannot be reused across accounts", () => {
    const first = hashLoginOtpProof("user-a", "123456", secret);
    expect(first).toBe(hashLoginOtpProof("user-a", "123456", secret));
    expect(first).not.toBe(hashLoginOtpProof("user-b", "123456", secret));
  });

  it("signs a cookie bound to the exact session and expiry", () => {
    const token = signLoginOtpCookie("session-1", expiry, secret);
    expect(verifyLoginOtpCookie(token, "session-1", expiry, secret)).toBe(true);
    expect(verifyLoginOtpCookie(token, "session-2", expiry, secret)).toBe(false);
    expect(verifyLoginOtpCookie(token, "session-1", new Date(expiry.getTime() + 1), secret)).toBe(false);
  });

  it("rejects tampered, missing and expired cookies", () => {
    const token = signLoginOtpCookie("session-1", expiry, secret);
    expect(verifyLoginOtpCookie(token + "x", "session-1", expiry, secret)).toBe(false);
    expect(verifyLoginOtpCookie(undefined, "session-1", expiry, secret)).toBe(false);
    expect(verifyLoginOtpCookie(token, "session-1", new Date(Date.now() - 1), secret)).toBe(false);
  });
});
