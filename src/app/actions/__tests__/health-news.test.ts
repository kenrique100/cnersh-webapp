/**
 * @jest-environment node
 */

jest.mock("next/headers", () => ({
  headers: jest.fn(async () => ({
    get: (name: string) => (name === "x-forwarded-for" ? "127.0.0.1" : "jest"),
  })),
}));

jest.mock("next/cache", () => ({
  revalidatePath: jest.fn(),
  revalidateTag: jest.fn(),
  unstable_cache: jest.fn((fn: (...args: unknown[]) => unknown) => fn),
}));

jest.mock("@/lib/auth-utils", () => ({ verifiedAuthSession: jest.fn() }));

jest.mock("@/lib/db", () => ({
  db: {
    user: { findUnique: jest.fn() },
    healthNews: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    healthNewsView: { createMany: jest.fn() },
    healthNewsClick: { createMany: jest.fn() },
    healthNewsAuditLog: { create: jest.fn() },
    $transaction: jest.fn(),
    $queryRaw: jest.fn(),
  },
}));

import { verifiedAuthSession } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import {
  createHealthNews,
  updateHealthNews,
  setHealthNewsStatus,
  recordHealthNewsView,
  recordHealthNewsClick,
} from "@/app/actions/health-news";

const mockVerifiedSession = verifiedAuthSession as jest.Mock;
const mockDb = db as unknown as {
  user: { findUnique: jest.Mock };
  healthNews: {
    findFirst: jest.Mock;
    findMany: jest.Mock;
    count: jest.Mock;
  };
  healthNewsView: { createMany: jest.Mock };
  healthNewsClick: { createMany: jest.Mock };
  healthNewsAuditLog: { create: jest.Mock };
  $transaction: jest.Mock;
  $queryRaw: jest.Mock;
};

describe("health news server authorization and tracking", () => {
  beforeEach(() => jest.clearAllMocks());

  it("rejects a normal user from creating news on the server", async () => {
    mockVerifiedSession.mockResolvedValue({ user: { id: "user-1" } });
    mockDb.user.findUnique.mockResolvedValue({ role: "user" });
    await expect(
        createHealthNews({ title: "News", url: "https://example.org" }),
    ).rejects.toThrow("Forbidden");
  });

  it("rejects a normal user from editing or deleting news on the server", async () => {
    mockVerifiedSession.mockResolvedValue({ user: { id: "user-1" } });
    mockDb.user.findUnique.mockResolvedValue({ role: "user" });
    await expect(
        updateHealthNews(
            "news-1",
            { title: "Changed", url: "https://example.org" },
            new Date().toISOString(),
        ),
    ).rejects.toThrow("Forbidden");
    await expect(setHealthNewsStatus("news-1", "archive")).rejects.toThrow(
        "Forbidden",
    );
  });

  it("uses the unique-safe insert for repeated views from the same viewer", async () => {
    mockVerifiedSession.mockResolvedValue({ user: { id: "user-1" } });
    mockDb.healthNews.findFirst.mockResolvedValue({ id: "news-1" });
    mockDb.healthNewsView.createMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 0 });
    await recordHealthNewsView("news-1");
    await recordHealthNewsView("news-1");
    expect(mockDb.healthNewsView.createMany).toHaveBeenNthCalledWith(1, {
      data: [{ newsId: "news-1", viewerKey: "user-1" }],
      skipDuplicates: true,
    });
    expect(mockDb.healthNewsView.createMany).toHaveBeenCalledTimes(2);
  });

  it("records a click with the same unique-viewer protection", async () => {
    mockVerifiedSession.mockResolvedValue({ user: { id: "user-1" } });
    mockDb.healthNews.findFirst.mockResolvedValue({ id: "news-1" });
    mockDb.healthNewsClick.createMany.mockResolvedValue({ count: 1 });
    await recordHealthNewsClick("news-1");
    expect(mockDb.healthNewsClick.createMany).toHaveBeenCalledWith({
      data: [{ newsId: "news-1", viewerKey: "user-1" }],
      skipDuplicates: true,
    });
  });
});