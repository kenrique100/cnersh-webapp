"use client";

import React, { useEffect, useState, useCallback } from "react";
import { GlobeIcon } from "lucide-react";
import { LOCALE_COOKIE } from "@/lib/locale-constants";

const ONE_YEAR = 60 * 60 * 24 * 365;

function writeCookie(name: string, value: string): void {
    document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR}; SameSite=Lax`;
    const hostname = window.location.hostname;
    if (hostname && hostname.includes(".")) {
        document.cookie = `${name}=${value}; path=/; domain=.${hostname}; max-age=${ONE_YEAR}; SameSite=Lax`;
    }
}

function readLocaleCookie(): "en" | "fr" {
    const entry = document.cookie
        .split("; ")
        .find((row) => row.startsWith(`${LOCALE_COOKIE}=`));
    return entry?.split("=")[1] === "fr" ? "fr" : "en";
}

function switchLanguage(lang: "en" | "fr"): void {
    localStorage.setItem("cnersh_lang", lang);
    writeCookie(LOCALE_COOKIE, lang);
    writeCookie("googtrans", `/en/${lang}`);
    window.location.reload();
}

function applyCombo(lang: "en" | "fr", retries = 0, maxRetries = 20): void {
    const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
    if (combo) {
        combo.value = lang;
        combo.dispatchEvent(new Event("change", { bubbles: true }));
        return;
    }
    if (retries < maxRetries) {
        setTimeout(() => applyCombo(lang, retries + 1, maxRetries), 300);
    }
}

interface NavbarLanguageSwitcherProps {
    mobile?: boolean;
}

export default function NavbarLanguageSwitcher({ mobile = false }: NavbarLanguageSwitcherProps) {
    const [currentLang, setCurrentLang] = useState<"en" | "fr">("en");

    useEffect(() => {
        const saved = (localStorage.getItem("cnersh_lang") as "en" | "fr" | null) ?? "en";
        const cookieLang = readLocaleCookie();

        // If the user's saved preference disagrees with the server-readable
        // cookie, write both cookies and reload once so the server renders
        // <HTML lang> correctly and Google Translate applies on load.
        if (saved !== cookieLang) {
            writeCookie(LOCALE_COOKIE, saved);
            writeCookie("googtrans", `/en/${saved}`);
            window.location.reload();
            return;
        }

        const langId = setTimeout(() => setCurrentLang(saved), 0);

        const interval = setInterval(() => {
            if (document.querySelector(".goog-te-combo")) {
                clearInterval(interval);
                applyCombo(saved);
            }
        }, 400);

        return () => {
            clearTimeout(langId);
            clearInterval(interval);
        };
    }, []);

    const handleChange = useCallback(
        (lang: "en" | "fr") => {
            if (lang === currentLang) return;
            switchLanguage(lang);
        },
        [currentLang],
    );

    if (mobile) {
        return (
            <div className="border-t border-gray-200 dark:border-gray-800 pt-3 mt-1 notranslate" translate="no">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-3 mb-2">
                    Language
                </p>
                <div className="flex items-center gap-2 px-3">
                    <GlobeIcon className="h-4 w-4 text-gray-500 dark:text-gray-400 shrink-0" />
                    <div className="flex gap-1 flex-1">
                        <button
                            onClick={() => handleChange("en")}
                            aria-label="Switch to English"
                            disabled={currentLang === "en"}
                            className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors border disabled:opacity-60 disabled:cursor-default ${
                                currentLang === "en"
                                    ? "bg-blue-700 text-white border-blue-700"
                                    : "bg-transparent text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800"
                            }`}
                        >
                            English
                        </button>
                        <button
                            onClick={() => handleChange("fr")}
                            aria-label="Switch to French"
                            disabled={currentLang === "fr"}
                            className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors border disabled:opacity-60 disabled:cursor-default ${
                                currentLang === "fr"
                                    ? "bg-blue-700 text-white border-blue-700"
                                    : "bg-transparent text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800"
                            }`}
                        >
                            Français
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            className="flex items-center gap-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-1 py-1 notranslate"
            title="Switch language"
            translate="no"
        >
            <button
                onClick={() => handleChange("en")}
                aria-label="Switch to English"
                disabled={currentLang === "en"}
                className={`flex items-center gap-1 px-2 py-1 rounded-sm text-xs font-semibold transition-colors disabled:cursor-default ${
                    currentLang === "en"
                        ? "bg-blue-700 text-white"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
            >
                <span>EN</span>
            </button>
            <button
                onClick={() => handleChange("fr")}
                aria-label="Switch to French"
                disabled={currentLang === "fr"}
                className={`flex items-center gap-1 px-2 py-1 rounded-sm text-xs font-semibold transition-colors disabled:cursor-default ${
                    currentLang === "fr"
                        ? "bg-blue-700 text-white"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
            >
                <span>FR</span>
            </button>
        </div>
    );
}