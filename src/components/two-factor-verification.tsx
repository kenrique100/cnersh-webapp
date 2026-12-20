"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { markLoginOtpVerified } from "@/app/actions/auth-security";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export default function TwoFactorVerification() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") === "/google-onboarding" ? "/google-onboarding" : "/dashboard";
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const sendCode = async () => {
    setSending(true);
    try {
      const result = await authClient.twoFactor.sendOtp({ trustDevice: false });
      if (result.error) throw new Error(result.error.message || "Unable to send verification code.");
      setSent(true);
      setCooldown(60);
      toast.success("A verification code has been sent to your registered email.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send verification code.");
    } finally {
      setSending(false);
    }
  };

  const verifyCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) { toast.error("Enter the six-digit verification code."); return; }
    setVerifying(true);
    try {
      const result = await authClient.twoFactor.verifyOtp({ code, trustDevice: false });
      if (result.error) throw new Error(result.error.message || "The verification code is invalid or expired.");
      const verification = await markLoginOtpVerified(code);
      toast.success("Your identity has been verified.");
      router.replace(nextPath === "/google-onboarding" ? nextPath : verification.dashboardPath);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verification failed. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gray-50 px-4 py-10 dark:bg-gray-900">
      <Card className="w-full max-w-md border-gray-200 shadow-lg dark:border-gray-800 dark:bg-gray-950">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Verify your sign-in</CardTitle>
          <CardDescription>Enter the one-time code sent to your registered email address. The code expires after 60 seconds.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!sent ? (
            <Button className="w-full" onClick={sendCode} disabled={sending}>
              {sending ? <Spinner className="size-4" /> : "Send verification code"}
            </Button>
          ) : (
            <>
              <form onSubmit={verifyCode} className="space-y-4">
                <label htmlFor="login-otp" className="text-sm font-medium">Six-digit email code</label>
                <Input id="login-otp" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className="h-12 text-center text-xl tracking-[0.5em]" />
                <Button type="submit" className="w-full" disabled={verifying || code.length !== 6}>
                  {verifying ? <Spinner className="size-4" /> : "Verify and continue"}
                </Button>
              </form>
              <div className="text-center text-sm text-muted-foreground">
                {cooldown > 0 ? "You can request another code in " + cooldown + "s." : "Didn't receive the code?"}
              </div>
              <Button variant="outline" className="w-full" onClick={sendCode} disabled={sending || cooldown > 0}>
                {sending ? <Spinner className="size-4" /> : "Resend code"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
