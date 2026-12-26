"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { confirmEmailSignup } from "@/app/actions/email-signup";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export default function ConfirmEmailSignup({ token }: { token: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    void (async () => {
      try {
        const result = await confirmEmailSignup(token);
        if (!result.handled || !result.success) {
          setError("This verification link is invalid or has expired. Please request a new one.");
          return;
        }
        router.replace(result.redirectTo);
        router.refresh();
      } catch {
        setError("We could not complete your account verification. Please try the link again.");
      }
    })();
  }, [router, token]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f8f5] px-4 py-10">
      <Card className="w-full max-w-md rounded-2xl border-0 bg-white shadow-xl">
        <CardContent className="flex flex-col items-center gap-4 px-8 py-12 text-center">
          {error ? (
            <>
              <h1 className="text-xl font-semibold text-slate-900">Verification unsuccessful</h1>
              <p className="text-sm leading-6 text-slate-600">{error}</p>
            </>
          ) : (
            <>
              <Spinner className="size-7" />
              <h1 className="text-xl font-semibold text-slate-900">Verifying your email</h1>
              <p className="text-sm leading-6 text-slate-600">Your account is being securely confirmed. You will be taken into CNERSH shortly.</p>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
