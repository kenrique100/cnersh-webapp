"use client";

import React from "react";
import Image from "next/image";
import { ChevronDown, Eye, MousePointerClick, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Card } from "@/components/ui/card";
import {
  getPublicHealthNews,
  recordHealthNewsClick,
  recordHealthNewsView,
} from "@/app/actions/health-news";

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

export default function RecentHealthNews() {
  const [dismissed, setDismissed] = React.useState(false);
  const [items, setItems] = React.useState<NewsItem[]>([]);
  const [expanded, setExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [hasMore, setHasMore] = React.useState(true);

  const topRef = React.useRef<HTMLDivElement>(null);
  const viewed = React.useRef(new Set<string>());
  const itemCount = React.useRef(0);
  const requestId = React.useRef(0);
  const loadingRef = React.useRef(false);

  const load = React.useCallback(async (reset: boolean) => {
    if (loadingRef.current && !reset) return;
    loadingRef.current = true;
    const currentRequest = ++requestId.current;
    setLoading(true);

    try {
      const offset = reset ? 0 : itemCount.current;
      const result = await getPublicHealthNews(offset);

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
      loadingRef.current = false;
    }
  }, []);

  React.useEffect(() => {
    const handle = window.setTimeout(() => void load(true), 0);

    return () => {
      window.clearTimeout(handle);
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

  const scrollToCard = () => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const expand = () => {
    setExpanded(true);
    void load(false);
  };

  const collapse = () => {
    setExpanded(false);
    itemCount.current = Math.min(itemCount.current, 4);
    setItems((current) => current.slice(0, 4));
    scrollToCard();
  };

  if (dismissed) return null;

  return (
      <Card
          ref={topRef as React.Ref<HTMLDivElement>}
          className="flex max-h-[calc(100dvh-6.5rem)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white px-3.5 pt-3.5 pb-3 text-gray-900 shadow-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
      >
        <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate text-base font-bold tracking-tight text-gray-900 dark:text-gray-100">
              Today’s CNERSH News
            </h3>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
                type="button"
                aria-label="Hide CNERSH News"
                onClick={() => setDismissed(true)}
                className="rounded-md p-1 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {items.length > 0 ? (
            <ul
                className={
                  expanded
                      ? "max-h-[min(62vh,560px)] overflow-y-auto overscroll-contain pr-2 space-y-3"
                      : "max-h-[min(42vh,360px)] overflow-y-auto overscroll-contain pr-1 space-y-3"
                }
                aria-label="CNERSH news articles"
                onScroll={(event) => {
                  const node = event.currentTarget;
                  if (
                      expanded &&
                      hasMore &&
                      !loading &&
                      node.scrollHeight - node.scrollTop - node.clientHeight < 120
                  ) {
                    void load(false);
                  }
                }}
            >
              {(expanded ? items : items.slice(0, 4)).map((item) => (
                  <li
                      key={item.id}
                      data-news-id={item.id}
                      className="min-w-0 border-b border-gray-200 dark:border-gray-800 pb-3 last:border-0 last:pb-0"
                  >
                    <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          void recordHealthNewsClick(item.id).catch(() => undefined);
                        }}
                        className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900 transition-colors hover:text-blue-700 dark:text-gray-100 dark:hover:text-sky-300"
                    >
                      {item.title}
                    </a>

                    <div className="mt-2 flex min-w-0 items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                <span className="flex shrink-0 -space-x-2">
                  {item.creatorImage ? (
                      <Image
                          src={item.creatorImage}
                          alt=""
                          width={24}
                          height={24}
                          className="size-6 rounded-full border-2 border-white dark:border-gray-950 object-cover"
                          unoptimized
                      />
                  ) : (
                      <span className="flex size-6 items-center justify-center rounded-full border-2 border-white bg-sky-700 dark:border-gray-950 text-[9px] font-bold text-white">
                      {item.creatorName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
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
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-500">
                      <MousePointerClick className="size-3" />
                      {item.clickCount.toLocaleString()} clicks
                    </div>
                  </li>
              ))}
            </ul>
        ) : (
            <p className="py-2 text-xs text-gray-500 dark:text-gray-400">
              {loading ? "Loading CNERSH news…" : "No news has been published yet."}
            </p>
        )}

        <div className="mt-2 flex shrink-0 items-center justify-between gap-2 border-t border-gray-100 pt-2 pb-1 dark:border-gray-800">
        <span className="text-[10px] text-gray-500 dark:text-gray-500">
          Official updates from CNERSH
        </span>
          {expanded ? (
              <button
                  type="button"
                  aria-expanded="true"
                  onClick={collapse}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 dark:text-sky-300 dark:hover:text-white"
              >
                Show less <ChevronDown className="size-3 rotate-180" />
              </button>
          ) : hasMore && items.length >= 4 ? (
              <button
                  type="button"
                  aria-expanded="false"
                  disabled={loading}
                  onClick={expand}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 dark:text-sky-300 dark:hover:text-white disabled:opacity-50"
              >
                {loading ? "Loading…" : "More news"} <ChevronDown className="size-3" />
              </button>
          ) : null}
        </div>
      </Card>
  );
}