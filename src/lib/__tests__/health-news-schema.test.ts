import { healthNewsInputSchema, healthNewsRelevanceScore, isHealthNewsExpired, isHealthNewsPurgeEligible } from "@/lib/health-news-schema";

describe("health news validation", () => {
  it("accepts valid HTTP and HTTPS article URLs", () => {
    expect(healthNewsInputSchema.parse({ title: "A health update", url: "https://example.org/news" }).url).toBe("https://example.org/news");
  });

  it("rejects non-web URL schemes", () => {
    expect(healthNewsInputSchema.safeParse({ title: "Unsafe", url: "javascript:alert(1)" }).success).toBe(false);
  });

  it("rejects titles longer than 200 characters", () => {
    expect(healthNewsInputSchema.safeParse({ title: "x".repeat(201), url: "https://example.org" }).success).toBe(false);
  });
});

describe("healthNewsRelevanceScore", () => {
  it("weights clicks more heavily than views", () => {
    expect(healthNewsRelevanceScore(0, 10, 0)).toBeGreaterThan(healthNewsRelevanceScore(10, 0, 0));
  });

  it("decays as a story ages", () => {
    expect(healthNewsRelevanceScore(100, 50, 1)).toBeGreaterThan(healthNewsRelevanceScore(100, 50, 200));
  });

  it("does not produce an infinite score for negative age input", () => {
    expect(Number.isFinite(healthNewsRelevanceScore(10, 5, -5))).toBe(true);
  });
});

describe("health news expiry boundaries", () => {
  const now = new Date("2026-12-21T12:00:00.000Z");
  it("expires content at exactly ten days", () => {
    expect(isHealthNewsExpired(new Date(now.getTime() - 10 * 86400000), now)).toBe(true);
    expect(isHealthNewsExpired(new Date(now.getTime() - 10 * 86400000 + 1), now)).toBe(false);
  });
  it("purges archived content at exactly the 30-day grace boundary", () => {
    expect(isHealthNewsPurgeEligible(new Date(now.getTime() - 30 * 86400000), now)).toBe(true);
    expect(isHealthNewsPurgeEligible(new Date(now.getTime() - 30 * 86400000 + 1), now)).toBe(false);
  });
});
