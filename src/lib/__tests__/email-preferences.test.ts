jest.mock("@/lib/db", () => ({ db: { user: { findUnique: jest.fn() } } }));
describe("email preference tokens", () => {
  const originalSecret = process.env.EMAIL_PREFERENCES_SECRET;
  beforeEach(() => { process.env.EMAIL_PREFERENCES_SECRET = "test-only-secret"; });
  afterEach(() => {
    if (originalSecret === undefined) delete process.env.EMAIL_PREFERENCES_SECRET;
    else process.env.EMAIL_PREFERENCES_SECRET = originalSecret;
  });

  it("creates a verifiable token for a normalized email", async () => {
    const { createUnsubscribeToken, verifyUnsubscribeToken } = await import("@/lib/email-preferences");
    const token = createUnsubscribeToken(" User@Example.com ", 1_800_000_000_000);
    expect(verifyUnsubscribeToken(token, 1_800_000_001_000)).toBe("user@example.com");
  });

  it("rejects tampered tokens", async () => {
    const { createUnsubscribeToken, verifyUnsubscribeToken } = await import("@/lib/email-preferences");
    const token = createUnsubscribeToken("user@example.com");
    expect(verifyUnsubscribeToken(token + "x")).toBeNull();
  });

  it("rejects expired tokens", async () => {
    const { createUnsubscribeToken, verifyUnsubscribeToken } = await import("@/lib/email-preferences");
    const token = createUnsubscribeToken("user@example.com", 1_700_000_000_000);
    expect(verifyUnsubscribeToken(token, 1_800_000_000_000)).toBeNull();
  });
});
