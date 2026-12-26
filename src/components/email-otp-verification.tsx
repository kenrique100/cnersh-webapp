"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { authEmailClientSchema } from "@/lib/email-validation-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

export function EmailOtpVerification() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const requestedNext = params.get("next");
  const nextPath = requestedNext?.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/feeds";
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const verifyCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\\d{6}$/.test(otp)) {
      toast.error("Enter the six-digit code from your email.");
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.signIn.emailOtp({ email, otp });
      if (result.error) throw new Error(result.error.message || "The code could not be verified.");
      toast.success("You are signed in securely.");
      router.replace(nextPath);
      router.refresh();
    } catch {
      toast.error("The code is invalid or expired. Request a new code and try again.");
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    if (!authEmailClientSchema.safeParse(email).success) {
      router.replace("/sign-in");
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
      if (result.error) throw new Error(result.error.message);
      toast.success("If the address is registered, a new code has been sent.");
    } catch {
      toast.success("If the address is registered, a new code has been sent.");
    } finally {
      setBusy(false);
    }
  };

  if (!authEmailClientSchema.safeParse(email).success) {
    return (
      <Card className="w-full rounded-2xl border-slate-200 dark:border-slate-800">
        <CardHeader><CardTitle>Verify your email</CardTitle><CardDescription>Start by entering your email address to receive a sign-in code.</CardDescription></CardHeader>
        <CardContent><Button className="w-full" onClick={() => router.replace("/sign-in")}>Return to sign in</Button></CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-950">
      <CardHeader className="space-y-5 px-6 pb-5 pt-8 sm:px-9">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700">
            <Image src="/logo.png" alt="CNERSH emblem" width={52} height={52} priority className="h-full w-full object-contain" />
          </div>
        </div>
        <div className="space-y-2 text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Check your email</CardTitle>
          <CardDescription className="mx-auto max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
            Enter the six-digit security code sent to <span className="font-medium text-slate-800 dark:text-slate-200">{email}</span>.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="px-6 pb-5 sm:px-9">
        <form onSubmit={verifyCode} className="space-y-4">
          <label className="block space-y-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            Six-digit email code
            <span className="relative block">
              <ShieldCheck className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="000000" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\\D/g, "").slice(0, 6))} required className="h-12 rounded-xl border-slate-200 pl-10 text-center text-lg tracking-[0.45em] dark:border-slate-700 dark:bg-slate-900" />
            </span>
          </label>
          <Button type="submit" disabled={busy || otp.length !== 6} className="h-12 w-full rounded-xl bg-[#123b60] font-semibold hover:bg-[#0d2f4d]">
            {busy ? <Spinner className="size-4" /> : "Verify and sign in"}
          </Button>
        </form>
        <div className="mt-5 flex items-center justify-between text-sm">
          <Link href="/sign-in" className="inline-flex items-center gap-1 text-slate-600 hover:text-[#123b60] dark:text-slate-400"><ArrowLeft className="h-3.5 w-3.5" /> Change email</Link>
          <button type="button" disabled={busy} onClick={resendCode} className="font-medium text-[#17649a] hover:underline disabled:opacity-50">Resend code</button>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col px-6 pb-7 pt-1 sm:px-9">
        <div className="relative my-3 w-full">
          <div className="absolute inset-0 flex items-center"><Separator className="w-full bg-slate-200 dark:bg-slate-800" /></div>
          <div className="relative flex justify-center text-xs"><span className="bg-white px-3 text-slate-500 dark:bg-slate-950">SECURE EMAIL VERIFICATION</span></div>
        </div>
        <p className="text-center text-xs leading-5 text-slate-500 dark:text-slate-400">The code expires after 10 minutes. If your account has not yet verified its email, complete the email verification link first.</p>
      </CardFooter>
    </Card>
  );
}
