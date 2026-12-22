import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BellRing, CalendarDays, RadioTower } from "lucide-react";
import { getPublicHealthNews } from "@/app/actions/health-news";

export const metadata: Metadata = {
  title: "CNERSH News & Broadcasts",
  description: "Official news, announcements and health research updates from CNERSH Cameroon.",
};

export const revalidate = 60;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

export default async function NewsPage() {
  const { items } = await getPublicHealthNews(0);
  const latest = items[0];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <section className="relative isolate min-h-[420px] overflow-hidden bg-slate-950 sm:min-h-[480px]">
        <div className="absolute inset-0 -z-30">
          <Image
            src="/ministry.png"
            alt="Cameroon public health and institutional engagement"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
        <div className="absolute inset-0 -z-20 bg-slate-950/65" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950 via-slate-950/75 to-slate-950/30" />
        <div className="mx-auto flex min-h-[420px] max-w-7xl flex-col justify-center px-5 py-16 sm:min-h-[480px] sm:px-8 lg:px-10">
          <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300 backdrop-blur">
            <RadioTower className="h-4 w-4" />
            Official CNERSH broadcasts
          </div>
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
              National Ethics Committee for Health Research on Humans
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              CNERSH News <span className="text-emerald-400">&amp; Updates</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-200 sm:text-lg">
              Official announcements, health research developments, policy updates
              and important notices from CNERSH Cameroon.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3 text-sm text-slate-200">
              <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2">
                <BellRing className="h-4 w-4 text-emerald-300" />
                Institutional announcements
              </span>
              <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2">
                <CalendarDays className="h-4 w-4 text-emerald-300" />
                Latest updates
              </span>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-50 to-transparent dark:from-slate-950" />
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
        <div className="mb-8 flex flex-col gap-3 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
              Newsroom
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Latest broadcasts
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
              News published by CNERSH administrators and the Secretariat appears here,
              with the newest broadcasts shown first.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Official updates
          </span>
        </div>

        {latest ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-5">
              {items.map((item, index) => (
                <article
                  key={item.id}
                  className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex">
                    <div className="hidden w-1.5 shrink-0 bg-emerald-600 sm:block" />
                    <div className="min-w-0 flex-1 p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                          {item.category}
                        </span>
                        {index === 0 && (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            Latest broadcast
                          </span>
                        )}
                        <span className="text-slate-500 dark:text-slate-400">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
                        {item.title}
                      </h3>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Broadcast by <span className="font-semibold text-slate-700 dark:text-slate-300">{item.creatorName}</span>
                          <span className="mx-2">·</span>
                          {item.viewCount.toLocaleString()} views
                        </div>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-900 dark:text-sky-300 dark:hover:text-white"
                        >
                          Read full update <ArrowUpRight className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-sm font-bold">
                <RadioTower className="h-4 w-4 text-emerald-600" />
                Broadcast desk
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                This page carries official news links published through the CNERSH
                news management area. Select a broadcast to read its full source.
              </p>
              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  News items displayed
                </p>
                <p className="mt-1 text-3xl font-bold tabular-nums">{items.length}</p>
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
                News items are managed by authorised CNERSH administrators and Secretariat staff.
              </p>
              <Link
                href="/dashboard"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900 dark:text-sky-300"
              >
                Return to dashboard <ArrowUpRight className="h-4 w-4" />
              </Link>
            </aside>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <RadioTower className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-lg font-bold">No broadcasts published yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">
              Official CNERSH news and announcements will appear here when they are published.
              Please check back for updates.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
