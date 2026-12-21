"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Eye, MousePointerClick, Newspaper, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Card } from "@/components/ui/card";
import {
  getPublicHealthNews,
  recordHealthNewsClick,
  recordHealthNewsView,
} from "@/app/actions/health-news";
import type { HealthNewsSort } from "@/lib/health-news-schema";

type NewsItem = {
  id: string;
  title: string;
  url: string;
  category: string;
  createdAt: string;
  creatorName: string;
  creatorImage: string | null;
  viewCount: number;
  clickCount: number;
};

export default function RecentHealthNews({
  isNewsManager = false,
}: {
  isNewsManager?: boolean;
}) {
  const [sort, setSort] = React.useState<HealthNewsSort>("recent");
  const [dismissed, setDismissed] = React.useState(false);
  const [items, setItems] = React.useState<NewsItem[]>([]);
  const [expanded, setExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [hasMore, setHasMore] = React.useState(true);

  const topRef = React.useRef<HTMLDivElement>(null);
  const viewed = React.useRef(new Set<string>());
  const itemCount = React.useRef(0);
  const requestId = React.useRef(0);

  const load = React.useCallback(async (reset: boolean) => {
    const currentRequest = ++requestId.current;
    setLoading(true);

    try {
      const offset = reset ? 0 : itemCount.current;
      const result = await getPublicHealthNews(sort, offset);

      // Ignore stale responses if the user changes the sort while a request is in flight.
      if (currentRequest !== requestId.current) return;

      itemCount.current = reset ? result.items.length : offset + result.items.length;
      setItems((current) => (reset ? result.items : [...current, ...result.items]));
      setHasMore(result.hasMore);
    } catch {
      // Preserve the currently displayed news if a refresh fails.
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [sort]);

  React.useEffect(() => {
    itemCount.current = 0;
    setItems([]);
    setExpanded(false);
    setHasMore(true);
    void load(true);

    return () => {
      // Invalidate requests from a previous sort value or unmounted component.
      requestId.current += 1;
    };
  }, [load]);

  React.useEffect(() => {
    const root = topRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          const id = (entry.target as HTMLElement).dataset.newsId;
          if (!id || viewed.current.has(id)) continue;

          viewed.current.add(id);
          void recordHealthNewsView(id).catch(() => viewed.current.delete(id));
        }
      },
      { threshold: 0.5 },
    );

    root.querySelectorAll<HTMLElement>("[data-news-id]").forEach((node) => {
      observer.observe(node);
    });

    return () => observer.disconnect();
  }, [items, dismissed]);

  const collapse = () => {
    setExpanded(false);
    itemCount.current = Math.min(itemCount.current, 4);
    setItems((current) => current.slice(0, 4));

    requestAnimationFrame(() => {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  if (dismissed) return null;

  return (
    <Card
      ref={topRef as React.Ref<HTMLDivElement>}
      className="overflow-hidden rounded-2xl border border-slate-700/80 bg-[#071521] p-4 text-white shadow-lg dark:border-slate-700 dark:bg-[#071521]"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-300">
            <Newspaper className="size-4" />
          </span>
          <h3 className="truncate text-base font-bold tracking-tight text-white">
            Today’s CNERSH News
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isNewsManager && (
            <Link
              href="/admin/health-news"
              className="rounded-md border border-slate-600 px-2 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:border-blue-400 hover:text-white"
            >
              Manage News
            </Link>
          )}
          <button
            type="button"
            aria-label="Hide CNERSH News"
            onClick={() => setDismissed(true)}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      <div className="mb-3 flex justify-end">
        <label className="sr-only" htmlFor="cnersh-news-sort">
          Sort CNERSH news
        </label>
        <select
          id="cnersh-news-sort"
          aria-label="Sort CNERSH news"
          value={sort}
          onChange={(event) => setSort(event.target.value as HealthNewsSort)}
          className="max-w-[145px] rounded-md border border-slate-600 bg-[#102333] px-2 py-1 text-xs text-slate-200"
        >
          <option value="recent">Recent</option>
          <option value="relevant">Relevant</option>
          <option value="mostViewed">Most Viewed</option>
        </select>
      </div>

      {items.length > 0 ? (
        <ul className="space-y-4">
          {(expanded ? items : items.slice(0, 4)).map((item) => (
            <li
              key={item.id}
              data-news-id={item.id}
              className="min-w-0 border-b border-slate-700/70 pb-4 last:border-0 last:pb-0"
            >
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void recordHealthNewsClick(item.id).catch(() => undefined);
                }}
                className="line-clamp-2 text-sm font-semibold leading-snug text-slate-100 transition-colors hover:text-sky-300"
              >
                {item.title}
              </a>

              <div className="mt-2 flex min-w-0 items-center gap-2 text-[11px] text-slate-400">
                <span className="flex shrink-0 -space-x-2">
                  {item.creatorImage ? (
                    <Image
                      src={item.creatorImage}
                      alt=""
                      width={24}
                      height={24}
                      className="size-6 rounded-full border-2 border-[#071521] object-cover"
                      unoptimized
                    />
                  ) : (
                    <span className="flex size-6 items-center justify-center rounded-full border-2 border-[#071521] bg-sky-700 text-[9px] font-bold text-white">
                      {item.creatorName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="flex size-6 items-center justify-center rounded-full border-2 border-[#071521] bg-emerald-700 text-[9px] font-bold text-white">
                    C
                  </span>
                </span>
                <span className="shrink-0">
                  {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                </span>
                <span aria-hidden="true">·</span>
                <span className="min-w-0 truncate">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <Eye className="size-3" />
                  {item.viewCount.toLocaleString()}
                </span>
                <span className="sr-only">
                  {item.clickCount.toLocaleString()} clicks
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
                <MousePointerClick className="size-3" />
                {item.clickCount.toLocaleString()} clicks
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-2 text-xs text-slate-400">
          {loading ? "Loading CNERSH news…" : "No news has been published yet."}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-500">
          Official updates from CNERSH
        </span>
        {expanded ? (
          <button
            type="button"
            aria-expanded="true"
            onClick={collapse}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-white"
          >
            Show less <ChevronDown className="size-3 rotate-180" />
          </button>
        ) : hasMore && items.length >= 4 ? (
          <button
            type="button"
            aria-expanded="false"
            disabled={loading}
            onClick={() => {
              setExpanded(true);
              void load(false);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-white disabled:opacity-50"
          >
            {loading ? "Loading…" : "More news"} <ChevronDown className="size-3" />
          </button>
        ) : null}
      </div>
    </Card>
  );
}
