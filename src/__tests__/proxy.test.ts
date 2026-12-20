/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("security proxy nonce coverage", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeAll(() => {
    process.env.NODE_ENV = "production";
  });

  afterAll(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it("issues a nonce-bearing CSP for the OTP challenge page", async () => {
    const response = await proxy(new NextRequest("https://cnersh.example/two-factor"));
    const csp = response.headers.get("Content-Security-Policy") ?? "";
    expect(csp).toMatch(/'nonce-[^']+'/);
    expect(csp).toContain("'strict-dynamic'");
  });

  it("issues a nonce-bearing CSP for Google profile onboarding", async () => {
    const response = await proxy(new NextRequest("https://cnersh.example/google-onboarding"));
    const csp = response.headers.get("Content-Security-Policy") ?? "";
    expect(csp).toMatch(/'nonce-[^']+'/);
    expect(response.status).toBe(307);
  });
});
