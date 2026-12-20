"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function SessionExpiryGuard({ expiresAt }: { expiresAt: string }) {
  const router = useRouter();

  useEffect(() => {
    const expiry = new Date(expiresAt).getTime();
    const remaining = expiry - Date.now();
    const timeout = window.setTimeout(async () => {
      try { await authClient.signOut(); } catch { /* The server expiry remains authoritative. */ }
      router.replace("/sign-in?session=expired");
      router.refresh();
    }, Math.max(0, remaining));
    return () => window.clearTimeout(timeout);
  }, [expiresAt, router]);

  return null;
}
