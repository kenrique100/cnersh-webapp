/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";

jest.mock("@/lib/db", () => ({
  db: { user: { updateMany: jest.fn() } },
}));

/**
 * Build a NextRequest-shaped object that works reliably in Jest.
 *
 * Next.js's `NextRequest` class does not initialize its `nextUrl` property
 * (or the inherited `formData()` method) inside Jest's node environment —
 * its constructor depends on Next.js internals that don't behave as
 * expected under Jest's vm. That is what caused:
 *
 *   TypeError: Cannot read properties of undefined (reading 'searchParams')
 *   TypeError: request.formData is not a function
 *
 * Fix: build a genuine Web `Request` (which works in Jest because
 * `Request` is a real Node 18+ global), then attach the one property the
 * route actually reads: `nextUrl`. Web `Request` already provides
 * `formData()`, `headers`, etc.
 */
function makeNextRequest(url: string, init?: RequestInit): NextRequest {
  const req = new Request(url, init);
  (req as unknown as { nextUrl: URL }).nextUrl = new URL(url);
  return req as unknown as NextRequest;
}

describe("email unsubscribe endpoint", () => {
  beforeEach(() => {
    process.env.EMAIL_PREFERENCES_SECRET = "route-test-secret";
    jest.clearAllMocks();
  });

  it("renders a confirmation page for a valid token without mutating preferences on GET", async () => {
    const { createUnsubscribeToken } = await import("@/lib/email-preferences");
    const { GET } = await import("@/app/email-preferences/unsubscribe/route");
    const { db } = await import("@/lib/db");
    const request = makeNextRequest(
        "https://app.example.com/email-preferences/unsubscribe?token=" +
        createUnsubscribeToken("user@example.com"),
    );
    const response = await GET(request);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Essential account verification");
    expect(db.user.updateMany).not.toHaveBeenCalled();
  });

  it("rejects invalid tokens", async () => {
    const { GET } = await import("@/app/email-preferences/unsubscribe/route");
    const response = await GET(
        makeNextRequest(
            "https://app.example.com/email-preferences/unsubscribe?token=invalid",
        ),
    );
    expect(response.status).toBe(400);
  });

  it("disables optional email only after explicit POST confirmation", async () => {
    const { createUnsubscribeToken } = await import("@/lib/email-preferences");
    const { POST } = await import("@/app/email-preferences/unsubscribe/route");
    const { db } = await import("@/lib/db");
    (db.user.updateMany as jest.Mock).mockResolvedValue({ count: 1 });
    const form = new FormData();
    form.set("token", createUnsubscribeToken("user@example.com"));
    const request = makeNextRequest(
        "https://app.example.com/email-preferences/unsubscribe",
        { method: "POST", body: form },
    );
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(db.user.updateMany).toHaveBeenCalledWith({
      where: { email: "user@example.com" },
      data: { optionalEmailsEnabled: false },
    });
    expect(await response.text()).toContain(
        "Essential account and security messages remain enabled",
    );
  });
});