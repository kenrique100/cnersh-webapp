"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type AccountStatus = {
    status: "active" | "banned" | "deleted";
    role?: string | null;
    reason?: string | null;
};

export default function SessionExpiryGuard({
    expiresAt,
    userId,
    role,
}: {
    expiresAt: string;
    userId: string;
    role?: string | null;
}) {
    const router = useRouter();
    const currentRole = useRef(role ?? null);

    useEffect(() => {
        const expiry = new Date(expiresAt).getTime();
        const remaining = expiry - Date.now();
        const timeout = window.setTimeout(async () => {
            try { await authClient.signOut(); } catch { /* Server expiry remains authoritative. */ }
            router.replace("/sign-in?session=expired");
            router.refresh();
        }, Math.max(0, remaining));

        let stopped = false;
        let refreshingRole = false;

        const checkAccount = async () => {
            if (stopped) return;
            try {
                const response = await fetch(
                    `/api/account/session-status?userId=${encodeURIComponent(userId)}`,
                    { cache: "no-store", credentials: "same-origin" }
                );
                if (!response.ok) return;
                const account = await response.json() as AccountStatus;
                if (stopped) return;

                if (account.status === "banned" || account.status === "deleted") {
                    stopped = true;
                    try { await authClient.signOut(); } catch { /* Session is already revoked. */ }
                    const params = new URLSearchParams({
                        accountStatus: account.status,
                    });
                    if (account.reason) params.set("reason", account.reason);
                    router.replace(`/sign-in?${params.toString()}`);
                    router.refresh();
                    return;
                }

                if (
                    account.status === "active" &&
                    account.role !== undefined &&
                    account.role !== currentRole.current &&
                    !refreshingRole
                ) {
                    refreshingRole = true;
                    currentRole.current = account.role ?? null;
                    // The server layout now receives the authoritative role;
                    // the user stays signed in and the navigation/permissions refresh.
                    router.refresh();
                    window.setTimeout(() => { refreshingRole = false; }, 1500);
                }
            } catch {
                // A transient network failure must not sign the user out.
            }
        };

        void checkAccount();
        const interval = window.setInterval(() => { void checkAccount(); }, 5000);
        const onFocus = () => { void checkAccount(); };
        window.addEventListener("focus", onFocus);

        return () => {
            stopped = true;
            window.clearTimeout(timeout);
            window.clearInterval(interval);
            window.removeEventListener("focus", onFocus);
        };
    }, [expiresAt, userId, router]);

    return null;
}
