import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validSecret(request: Request, secret: string) {
  const header = request.headers.get("authorization") ?? "";
  const actual = Buffer.from(header.startsWith("Bearer ") ? header.slice(7) : "");
  const expected = Buffer.from(secret);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron is not configured" }, { status: 503 });
  if (!validSecret(request, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const startedAt = Date.now();
  const now = new Date();
  const expiry = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
  const purgeBefore = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  try {
    const expiredItems = await db.healthNews.findMany({ where: { status: "ACTIVE", createdAt: { lte: expiry } }, select: { id: true } });
    const archived = await db.$transaction(async (tx) => {
      const changed = await tx.healthNews.updateMany({
        where: { status: "ACTIVE", createdAt: { lte: expiry } },
        data: { status: "ARCHIVED", archivedAt: now, updatedAt: now },
      });
      if (changed.count) {
        await tx.healthNewsAuditLog.createMany({
          data: expiredItems.map((item) => ({ newsId: item.id, actorId: null, action: "AUTO_ARCHIVED" })),
          skipDuplicates: true,
        });
      }
      return changed;
    });
    const deleted = await db.healthNews.deleteMany({
      where: { status: "ARCHIVED", archivedAt: { lte: purgeBefore } },
    });
    if (archived.count || deleted.count) {
      revalidateTag("health-news", "max");
      revalidatePath("/feeds");
    }
    const result = { ok: true, archived: archived.count, hardDeleted: deleted.count, durationMs: Date.now() - startedAt };
    console.info("[cron:health-news-expiry]", result);
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[cron:health-news-expiry] Failed", { durationMs: Date.now() - startedAt, error });
    return NextResponse.json({ ok: false, error: "Expiry job failed" }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
