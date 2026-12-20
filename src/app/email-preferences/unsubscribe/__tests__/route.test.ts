import { NextRequest } from "next/server";

jest.mock("@/lib/db", () => ({
  db: { user: { updateMany: jest.fn() } },
}));

describe("email unsubscribe endpoint", () => {
  beforeEach(() => {
    process.env.EMAIL_PREFERENCES_SECRET = "route-test-secret";
    jest.clearAllMocks();
  });

  it("renders a confirmation page for a valid token without mutating preferences on GET", async () => {
    const { createUnsubscribeToken } = await import("@/lib/email-preferences");
    const { GET } = await import("@/app/email-preferences/unsubscribe/route");
    const { db } = await import("@/lib/db");
    const request = new NextRequest("https://app.example.com/email-preferences/unsubscribe?token=" + createUnsubscribeToken("user@example.com"));
    const response = await GET(request);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Essential account verification");
    expect(db.user.updateMany).not.toHaveBeenCalled();
  });

  it("rejects invalid tokens", async () => {
    const { GET } = await import("@/app/email-preferences/unsubscribe/route");
    const response = await GET(new NextRequest("https://app.example.com/email-preferences/unsubscribe?token=invalid"));
    expect(response.status).toBe(400);
  });

  it("disables optional email only after explicit POST confirmation", async () => {
    const { createUnsubscribeToken } = await import("@/lib/email-preferences");
    const { POST } = await import("@/app/email-preferences/unsubscribe/route");
    const { db } = await import("@/lib/db");
    (db.user.updateMany as jest.Mock).mockResolvedValue({ count: 1 });
    const form = new FormData();
    form.set("token", createUnsubscribeToken("user@example.com"));
    const request = new NextRequest("https://app.example.com/email-preferences/unsubscribe", { method: "POST", body: form });
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(db.user.updateMany).toHaveBeenCalledWith({
      where: { email: "user@example.com" },
      data: { optionalEmailsEnabled: false },
    });
    expect(await response.text()).toContain("Essential account and security messages remain enabled");
  });
});
