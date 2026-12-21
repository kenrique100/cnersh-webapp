import Image from "next/image";
import Link from "next/link";
import React from "react";

const principles = [
    { number: "01", title: "Ethical oversight", description: "Independent review of health research involving human participants." },
    { number: "02", title: "Participant protection", description: "Respect for dignity, rights, safety and well-being throughout research." },
    { number: "03", title: "Research integrity", description: "Supporting responsible, transparent and scientifically sound research." },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
        <main className="relative isolate min-h-dvh overflow-hidden bg-[#f4f7fa] text-slate-900 dark:bg-[#101923] dark:text-slate-100">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
                <div className="absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-cyan-100/60 blur-3xl dark:bg-cyan-950/25" />
                <div className="absolute -bottom-56 left-[28%] h-[32rem] w-[32rem] rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-950/20" />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.07)_1px,transparent_1px)] bg-[size:48px_48px] opacity-50" />
            </div>

            <div className="mx-auto grid min-h-dvh w-full max-w-[1600px] lg:grid-cols-[minmax(390px,0.88fr)_1.12fr]">
                <aside className="relative hidden overflow-hidden bg-[#102b46] px-10 py-12 text-white lg:flex lg:flex-col xl:px-16">
                    <div aria-hidden="true" className="absolute -right-32 top-1/4 h-[28rem] w-[28rem] rounded-full border border-white/10" />
                    <div aria-hidden="true" className="absolute -right-16 top-[30%] h-[22rem] w-[22rem] rounded-full border border-white/10" />
                    <div aria-hidden="true" className="absolute -bottom-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-cyan-400/10 blur-2xl" />

                    <Link href="/" className="relative z-10 flex w-fit items-center gap-4 rounded-xl outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
                        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white p-2.5 shadow-lg shadow-black/10">
                            <Image src="/logo.png" alt="CNERSH emblem" width={52} height={52} priority className="h-full w-full object-contain" />
                        </span>
                        <span className="flex flex-col">
                            <span className="text-lg font-bold tracking-[0.16em]">CNERSH</span>
                            <span className="mt-0.5 max-w-[230px] text-xs leading-5 text-blue-100/80">National Ethics Committee for Health Research</span>
                        </span>
                    </Link>

                    <div className="relative z-10 my-auto max-w-xl py-16">
                        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-white/[0.07] px-3.5 py-2 text-xs font-semibold tracking-[0.13em] text-cyan-100">
                            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                            CAMEROON · RESEARCH ETHICS
                        </div>
                        <h1 className="max-w-lg text-4xl font-semibold leading-[1.14] tracking-tight xl:text-[3.35rem]">
                            Advancing research.
                            <span className="mt-2 block text-cyan-300">Safeguarding people.</span>
                        </h1>
                        <p className="mt-6 max-w-md text-base leading-7 text-blue-100/80">
                            The CNERSH portal supports the ethical review of health research involving human participants in Cameroon.
                        </p>

                        <div className="mt-12 space-y-6">
                            {principles.map((principle) => (
                                <div key={principle.number} className="flex gap-4">
                                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-xs font-semibold text-cyan-200">{principle.number}</span>
                                    <div>
                                        <h2 className="text-sm font-semibold text-white">{principle.title}</h2>
                                        <p className="mt-1 max-w-sm text-sm leading-6 text-blue-100/65">{principle.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-6 text-xs text-blue-100/60">
                        <span>Ethical review · Participant protection</span>
                        <span>Republic of Cameroon</span>
                    </div>
                </aside>

                <section className="flex min-h-dvh min-w-0 flex-col px-4 py-6 sm:px-8 sm:py-9 lg:px-10 xl:px-16">
                    <header className="mx-auto flex w-full max-w-2xl items-center justify-between lg:justify-end">
                        <Link href="/" className="flex items-center gap-3 lg:hidden">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200 dark:bg-white dark:ring-white/10">
                                <Image src="/logo.png" alt="CNERSH emblem" width={40} height={40} priority className="h-full w-full object-contain" />
                            </span>
                            <span className="flex flex-col">
                                <span className="text-sm font-bold tracking-[0.13em] text-[#102b46] dark:text-white">CNERSH</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400">Research ethics portal</span>
                            </span>
                        </Link>
                        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/75 px-3 py-2 text-xs font-medium text-slate-600 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-emerald-600 dark:text-emerald-400">
                                <path d="M10 2.5 16 5v4.4c0 3.7-2.5 6.4-6 8.1-3.5-1.7-6-4.4-6-8.1V5l6-2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                                <path d="m7.2 9.8 1.8 1.8 3.8-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Secure account access
                        </div>
                    </header>

                    <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
                        <div className="w-full max-w-[31rem]">{children}</div>
                    </div>

                    <footer className="mx-auto w-full max-w-2xl border-t border-slate-200/80 pt-5 text-center text-xs leading-5 text-slate-500 dark:border-slate-700/80 dark:text-slate-400">
                        <p>© {new Date().getFullYear()} CNERSH · Republic of Cameroon</p>
                        <p className="mt-1">National oversight for ethical health research involving human participants.</p>
                    </footer>
                </section>
            </div>
        </main>
    );
}
