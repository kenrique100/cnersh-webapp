import { z } from "zod";

export const healthNewsInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  url: z.string().trim().url().max(2048).refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Use a valid HTTP or HTTPS URL"),
});

export type HealthNewsInput = z.infer<typeof healthNewsInputSchema>;

export const healthNewsSortSchema = z.enum(["recent", "relevant", "mostViewed"]);
export type HealthNewsSort = z.infer<typeof healthNewsSortSchema>;

export const HEALTH_NEWS_PAGE_SIZE = 4;
export const HEALTH_NEWS_MAX_AGE_DAYS = 10;
export const HEALTH_NEWS_ARCHIVE_GRACE_DAYS = 30;

export const HEALTH_NEWS_RELEVANCE = {
  viewWeight: 1,
  clickWeight: 5,
  gravity: 1.5,
  ageOffsetHours: 2,
} as const;

export function healthNewsRelevanceScore(
    views: number,
    clicks: number,
    ageHours: number,
): number {
  const safeAge = Math.max(0, ageHours) + HEALTH_NEWS_RELEVANCE.ageOffsetHours;
  const { viewWeight, clickWeight, gravity } = HEALTH_NEWS_RELEVANCE;
  return (views * viewWeight + clicks * clickWeight) / Math.pow(safeAge, gravity);
}

export function isHealthNewsExpired(createdAt: Date, now: Date): boolean {
  return (
      createdAt.getTime() <=
      now.getTime() - HEALTH_NEWS_MAX_AGE_DAYS * 24 * 60 * 60 * 1000
  );
}

export function isHealthNewsPurgeEligible(archivedAt: Date, now: Date): boolean {
  return (
      archivedAt.getTime() <=
      now.getTime() - HEALTH_NEWS_ARCHIVE_GRACE_DAYS * 24 * 60 * 60 * 1000
  );
}