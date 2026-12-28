"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { authEmailClientSchema } from "@/lib/email-validation-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get("next") ?? searchParams.get("callbackURL");
  const nextPath =
    requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : null;
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [busy, setBusy] = useState(false);
  const accountStatus = searchParams.get("accountStatus");
  const accountReason = searchParams.get("reason");
  const accountMessage = accountStatus === "banned"
    ? "Your CNERSH account has been suspended."
    : accountStatus === "deleted"
      ? "Your CNERSH account is no longer available."
      : accountStatus === "unavailable"
        ? "Your account is unavailable. Please contact CNERSH support if you believe this is a mistake."
        : null;

  const sendCode = async (event?: { preventDefault: () => void }) => {
    event?.preventDefault();
    const parsed = authEmailClientSchema.safeParse(email);
    if (!parsed.success) {
      toast.error("Enter a valid email address.");
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: parsed.data,
        type: "sign-in",
      });
      if (result.error) throw new Error(result.error.message);
      toast.success("If the address is registered, a six-digit code has been sent.");
      router.push("/two-factor?email=" + encodeURIComponent(parsed.data) + (nextPath ? "&next=" + encodeURIComponent(nextPath) : ""));
    } catch {
      // Keep the public response generic to avoid revealing whether an account exists.
      toast.success("If the address is registered, a six-digit code has been sent.");
      router.push("/two-factor?email=" + encodeURIComponent(parsed.data) + (nextPath ? "&next=" + encodeURIComponent(nextPath) : ""));
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = async () => {
    setBusy(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/two-factor?next=%2Fgoogle-onboarding",
      });
      if (result?.error) throw new Error(result.error.message || "Google sign-in was rejected.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to continue with Google.");
      setBusy(false);
    }
  };

  return (
    <Card className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-950">
      <CardHeader className="space-y-5 px-6 pb-5 pt-8 sm:px-9">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700">
            <Image src="/logo.png" alt="CNERSH emblem" width={52} height={52} priority className="h-full w-full object-contain" />
          </div>
        </div>
        <div className="space-y-2 text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {"Welcome to CNERSH"}
          </CardTitle>
          <CardDescription className="mx-auto max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
            {"Sign in to the national health research ethics portal using a secure email code or Google."}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="px-6 pb-5 sm:px-9">
        {accountMessage && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <p className="font-semibold">{accountMessage}</p>
            {accountStatus === "banned" && accountReason && (
              <p className="mt-1 leading-5">Reason: {accountReason}</p>
            )}
            {accountStatus === "banned" && (
              <p className="mt-2 text-xs">If you need clarification, contact CNERSH support.</p>
            )}
          </div>
        )}
        <form onSubmit={sendCode} className="space-y-4">
          <label className="block space-y-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            Email address
            <span className="relative block">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required className="h-12 rounded-xl border-slate-200 pl-10 dark:border-slate-700 dark:bg-slate-900" />
            </span>
          </label>
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl bg-[#2b7cb8] font-semibold hover:bg-[#23689c]">
            {busy ? <Spinner className="size-4" /> : "Continue with email"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col px-6 pb-7 pt-1 sm:px-9">
        <div className="relative my-3 w-full">
          <div className="absolute inset-0 flex items-center"><Separator className="w-full bg-slate-200 dark:bg-slate-800" /></div>
          <div className="relative flex justify-center text-xs"><span className="bg-white px-3 text-slate-500 dark:bg-slate-950">OR</span></div>
        </div>
        <Button type="button" variant="outline" disabled={busy} onClick={signInWithGoogle} className="h-12 w-full rounded-xl border-slate-200 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900">
          <svg className="mr-2 h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.73 1.22 9.24 3.6l6.9-6.9C35.68 2.4 30.2 0 24 0 14.64 0 6.4 5.4 2.44 13.24l8.04 6.24C12.6 13.02 17.76 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.5 24.5c0-1.64-.14-3.2-.4-4.7H24v9h12.7c-.55 2.96-2.2 5.47-4.7 7.16l7.2 5.6C43.9 37.8 46.5 31.7 46.5 24.5z"/>
            <path fill="#FBBC05" d="M10.48 28.48A14.5 14.5 0 019.5 24c0-1.56.27-3.07.75-4.48l-8.04-6.24A23.96 23.96 0 000 24c0 3.8.9 7.4 2.48 10.72l8-6.24z"/>
            <path fill="#34A853" d="M24 48c6.2 0 11.68-2.05 15.58-5.6l-7.2-5.6c-2 1.35-4.55 2.15-8.38 2.15-6.24 0-11.4-3.52-13.52-8.98l-8 6.24C6.4 42.6 14.64 48 24 48z"/>
          </svg>
          Continue with Google
        </Button>
        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          New to CNERSH? <Link href="/sign-up" className="font-semibold text-[#17649a] hover:underline">Create an account</Link>
        </p>
      </CardFooter>
    </Card>
  );
}
