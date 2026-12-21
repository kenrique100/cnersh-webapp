"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { verifiedAuthSession } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { isAdminRole } from "@/lib/permissions";
import { healthNewsInputSchema, healthNewsSortSchema, HEALTH_NEWS_MAX_AGE_DAYS, HEALTH_NEWS_ARCHIVE_GRACE_DAYS, HEALTH_NEWS_PAGE_SIZE, HEALTH_NEWS_RELEVANCE, type HealthNewsSort } from "@/lib/health-news-schema";

const DAY = 24 * 60 * 60 * 1000;
const rateWindows = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 60;
const RATE_WINDOW_MS = 60_000;

async function getViewerKey(): Promise<string> {
  try {
    const session = await verifiedAuthSession();
    return session.user.id;
  } catch {
    const requestHeaders = await headers();
    const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const userAgent = requestHeaders.get("user-agent") ?? "unknown";
    const salt = process.env.HEALTH_NEWS_VIEWER_SALT ?? process.env.CRON_SECRET;
    if (!salt) throw new Error("Health news tracking is not configured");
    return createHash("sha256").update(`${salt}:${forwarded}:${userAgent}`).digest("hex");
  }
}

async function enforceTrackingRateLimit(action: "view" | "click") {
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const key = createHash("sha256").update(`${action}:${ip}`).digest("hex");
  const now = Date.now();
  const current = rateWindows.get(key);
  if (!current || current.resetAt <= now) {
    rateWindows.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    if (rateWindows.size > 5000) {
      for (const [entry, value] of rateWindows) if (value.resetAt <= now) rateWindows.delete(entry);
    }
    return;
  }
  if (current.count >= RATE_LIMIT) throw new Error("Too many tracking requests");
  current.count += 1;
}

async function requireNewsManager() {
  const session = await verifiedAuthSession();
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
  if (!isAdminRole(user?.role)) throw new Error("Forbidden");
  return session;
}

function invalidateNews() {
  revalidateTag("health-news", "max");
  revalidatePath("/feeds");
  revalidatePath("/admin/health-news");
}

async function queryPublicHealthNews(sort: HealthNewsSort, offset: number) {
  const cutoff = new Date(Date.now() - HEALTH_NEWS_MAX_AGE_DAYS * DAY);
  const limit = HEALTH_NEWS_PAGE_SIZE + 1;
  const { viewWeight, clickWeight, gravity, ageOffsetHours } = HEALTH_NEWS_RELEVANCE;

  const rows = sort === "relevant"
    ? await db.$queryRaw<Array<{ id: string; title: string; url: string; category: string; createdAt: Date; creatorName: string | null; creatorImage: string | null; viewCount: bigint; clickCount: bigint }>>`
        SELECT n."id", n."title", n."url", n."category", n."createdAt",
          u."name" AS "creatorName", u."image" AS "creatorImage",
          (SELECT COUNT(*) FROM "health_news_view" v WHERE v."newsId" = n."id") AS "viewCount",
          (SELECT COUNT(*) FROM "health_news_click" c WHERE c."newsId" = n."id") AS "clickCount"
        FROM "health_news" n
        JOIN "user" u ON u."id" = n."createdById"
        WHERE n."status" = 'ACTIVE' AND n."createdAt" > ${cutoff}
        ORDER BY (
          ((SELECT COUNT(*) FROM "health_news_view" v WHERE v."newsId" = n."id") * ${viewWeight} +
           (SELECT COUNT(*) FROM "health_news_click" c WHERE c."newsId" = n."id") * ${clickWeight}) /
          POWER((EXTRACT(EPOCH FROM (NOW() - n."createdAt")) / 3600.0) + ${ageOffsetHours}, ${gravity})
        ) DESC, n."createdAt" DESC
        LIMIT ${limit} OFFSET ${offset}
      `
    : sort === "mostViewed"
      ? await db.$queryRaw<Array<{ id: string; title: string; url: string; category: string; createdAt: Date; creatorName: string | null; creatorImage: string | null; viewCount: bigint; clickCount: bigint }>>`
          SELECT n."id", n."title", n."url", n."category", n."createdAt",
            u."name" AS "creatorName", u."image" AS "creatorImage",
            (SELECT COUNT(*) FROM "health_news_view" v WHERE v."newsId" = n."id") AS "viewCount",
            (SELECT COUNT(*) FROM "health_news_click" c WHERE c."newsId" = n."id") AS "clickCount"
          FROM "health_news" n JOIN "user" u ON u."id" = n."createdById"
          WHERE n."status" = 'ACTIVE' AND n."createdAt" > ${cutoff}
          ORDER BY "viewCount" DESC, n."createdAt" DESC
          LIMIT ${limit} OFFSET ${offset}
        `
      : await db.$queryRaw<Array<{ id: string; title: string; url: string; category: string; createdAt: Date; creatorName: string | null; creatorImage: string | null; viewCount: bigint; clickCount: bigint }>>`
          SELECT n."id", n."title", n."url", n."category", n."createdAt",
            u."name" AS "creatorName", u."image" AS "creatorImage",
            (SELECT COUNT(*) FROM "health_news_view" v WHERE v."newsId" = n."id") AS "viewCount",
            (SELECT COUNT(*) FROM "health_news_click" c WHERE c."newsId" = n."id") AS "clickCount"
          FROM "health_news" n JOIN "user" u ON u."id" = n."createdById"
          WHERE n."status" = 'ACTIVE' AND n."createdAt" > ${cutoff}
          ORDER BY n."createdAt" DESC
          LIMIT ${limit} OFFSET ${offset}
        `;

  const items = rows.map((row) => ({
    id: row.id, title: row.title, url: row.url, category: row.category,
    createdAt: row.createdAt.toISOString(), creatorName: row.creatorName ?? "CNERSH",
    creatorImage: row.creatorImage, viewCount: Number(row.viewCount), clickCount: Number(row.clickCount),
  }));
  return { items: items.slice(0, HEALTH_NEWS_PAGE_SIZE), hasMore: items.length > HEALTH_NEWS_PAGE_SIZE };
}


const cachedPublicHealthNews = unstable_cache(
  async (sort: HealthNewsSort, offset: number) => queryPublicHealthNews(sort, offset),
  ["health-news-public-list-v1"],
  { revalidate: 60, tags: ["health-news"] },
);

export async function getPublicHealthNews(sortInput: HealthNewsSort = "recent", offsetInput = 0) {
  const sort = healthNewsSortSchema.parse(sortInput);
  const offset = Number.isFinite(offsetInput) ? Math.max(0, Math.min(10000, Math.floor(offsetInput))) : 0;
  return cachedPublicHealthNews(sort, offset);
}

export async function recordHealthNewsView(newsId: string) {
  newsId = zId(newsId);
  await enforceTrackingRateLimit("view");
  const viewerKey = await getViewerKey();
  const cutoff = new Date(Date.now() - HEALTH_NEWS_MAX_AGE_DAYS * DAY);
  const news = await db.healthNews.findFirst({ where: { id: newsId, status: "ACTIVE", createdAt: { gt: cutoff } }, select: { id: true } });
  if (!news) return { recorded: false };
  const result = await db.healthNewsView.createMany({ data: [{ newsId, viewerKey }], skipDuplicates: true });
  return { recorded: result.count > 0 };
}

export async function recordHealthNewsClick(newsId: string) {
  newsId = zId(newsId);
  await enforceTrackingRateLimit("click");
  const viewerKey = await getViewerKey();
  const cutoff = new Date(Date.now() - HEALTH_NEWS_MAX_AGE_DAYS * DAY);
  const news = await db.healthNews.findFirst({ where: { id: newsId, status: "ACTIVE", createdAt: { gt: cutoff } }, select: { id: true } });
  if (!news) return { recorded: false };
  const result = await db.healthNewsClick.createMany({ data: [{ newsId, viewerKey }], skipDuplicates: true });
  return { recorded: result.count > 0 };
}

export async function getManagedHealthNews(pageInput = 1, statusInput = "ALL") {
  await requireNewsManager();
  const page = Number.isFinite(pageInput) ? Math.max(1, Math.min(10000, Math.floor(pageInput))) : 1;
  const status = ["ALL", "ACTIVE", "ARCHIVED", "DELETED"].includes(statusInput) ? statusInput : "ALL";
  const where = status === "ALL" ? {} : { status: status as "ACTIVE" | "ARCHIVED" | "DELETED" };
  const [items, total] = await Promise.all([
    db.healthNews.findMany({
      where, include: { createdBy: { select: { id: true, name: true, image: true, email: true } }, _count: { select: { views: true, clicks: true } } },
      orderBy: { createdAt: "desc" }, skip: (page - 1) * 20, take: 20,
    }),
    db.healthNews.count({ where }),
  ]);
  return { items: items.map((item) => ({ ...item, viewCount: item._count.views, clickCount: item._count.clicks, _count: undefined })), total, pages: Math.max(1, Math.ceil(total / 20)) };
}

export async function createHealthNews(input: unknown) {
  const session = await requireNewsManager();
  const data = healthNewsInputSchema.parse(input);
  const item = await db.$transaction(async (tx) => {
    const created = await tx.healthNews.create({ data: { ...data, createdById: session.user.id } });
    await tx.healthNewsAuditLog.create({ data: { newsId: created.id, actorId: session.user.id, action: "CREATED", details: { title: created.title, url: created.url } } });
    return created;
  });
  invalidateNews();
  return { success: true };
}

export async function updateHealthNews(idInput: string, input: unknown, expectedUpdatedAt: string) {
  const session = await requireNewsManager();
  const id = zId(idInput);
  const data = healthNewsInputSchema.parse(input);
  const expected = new Date(expectedUpdatedAt);
  if (Number.isNaN(expected.getTime())) throw new Error("Invalid version");
  const result = await db.$transaction(async (tx) => {
    const changed = await tx.healthNews.updateMany({ where: { id, updatedAt: expected, status: { not: "DELETED" } }, data: { ...data, updatedAt: new Date() } });
    if (changed.count) await tx.healthNewsAuditLog.create({ data: { newsId: id, actorId: session.user.id, action: "UPDATED", details: data } });
    return changed;
  });
  if (!result.count) throw new Error("This news item was changed by someone else. Refresh and try again.");
  invalidateNews();
  return { success: true };
}

export async function setHealthNewsStatus(idInput: string, action: "archive" | "restore") {
  if (action !== "archive" && action !== "restore") throw new Error("Invalid action");
  const session = await requireNewsManager();
  const id = zId(idInput);
  const now = new Date();
  const result = await db.$transaction(async (tx) => {
    const changed = action === "archive"
      ? await tx.healthNews.updateMany({ where: { id, status: "ACTIVE" }, data: { status: "DELETED", archivedAt: now, updatedAt: now } })
      : await tx.healthNews.updateMany({ where: { id, status: { in: ["ARCHIVED", "DELETED"] }, archivedAt: { gt: new Date(now.getTime() - HEALTH_NEWS_ARCHIVE_GRACE_DAYS * DAY) } }, data: { status: "ACTIVE", archivedAt: null, updatedAt: now } });
    if (changed.count) await tx.healthNewsAuditLog.create({ data: { newsId: id, actorId: session.user.id, action: action === "archive" ? "DELETED" : "RESTORED" } });
    return changed;
  });
  if (!result.count) throw new Error(action === "restore" ? "This item cannot be restored." : "News item not found.");
  invalidateNews();
  return { success: true };
}

function zId(value: string) {
  if (typeof value !== "string" || value.length < 1 || value.length > 128) throw new Error("Invalid news ID");
  return value;
}
