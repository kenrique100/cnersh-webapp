/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

function makeNextRequest(
    url: string,
    init?: RequestInit,
    cookieJar: Record<string, string> = {},
): NextRequest {
  const req = new Request(url, init) as Request & {
    nextUrl: URL & { clone: () => URL };
    cookies: {
      has: (name: string) => boolean;
      get: (name: string) => { name: string; value: string } | undefined;
      getAll: () => { name: string; value: string }[];
    };
  };

  const nextUrl = new URL(url) as URL & { clone: () => URL };
  nextUrl.clone = function (this: URL) {
    return new URL(this.href);
  };
  req.nextUrl = nextUrl;

  req.cookies = {
    has: (name) => Object.prototype.hasOwnProperty.call(cookieJar, name),
    get: (name) =>
        Object.prototype.hasOwnProperty.call(cookieJar, name)
            ? { name, value: cookieJar[name] }
            : undefined,
    getAll: () =>
        Object.entries(cookieJar).map(([name, value]) => ({ name, value })),
  };

  return req as unknown as NextRequest;
}

describe("security proxy nonce coverage", () => {
  function expectNonceCsp(response: Response): void {
    const csp = response.headers.get("Content-Security-Policy") ?? "";
    expect(csp).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toContain("script-src");
  }

  describe("OTP challenge page", () => {
    it("issues a nonce-bearing CSP for the OTP challenge page", async () => {
      const request = makeNextRequest("https://cnersh.example/two-factor");
      const response = await proxy(request);
      expect(response.status).toBe(200);
      expectNonceCsp(response);
    });
  });

  describe("Google profile onboarding", () => {
    it("issues a nonce-bearing CSP when redirecting unauthenticated users", async () => {
      const request = makeNextRequest("https://cnersh.example/google-onboarding");
      const response = await proxy(request);
      expect(response.status).toBe(307);
      const location = response.headers.get("Location");
      expect(location).not.toBeNull();
      const redirectUrl = new URL(location!);
      expect(redirectUrl.pathname).toBe("/sign-in");
      expect(redirectUrl.searchParams.get("next")).toBe("/google-onboarding");
      expectNonceCsp(response);
    });
  });
});