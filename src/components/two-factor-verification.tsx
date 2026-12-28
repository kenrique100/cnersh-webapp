"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { markEmailOtpVerified, markLoginOtpVerified } from "@/app/actions/auth-security";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

const RESEND_COOLDOWN_SECONDS = 60;
const CODE_LENGTH = 6;
const OTP_COOLDOWN_STORAGE_KEY = "cnersh-otp-cooldown-until";

export default function TwoFactorVerification() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const requestedNext = nextParam?.startsWith("/") && !nextParam.startsWith("//") ? nextParam : null;
  const nextPath = requestedNext ?? "/feeds";
  const email = (searchParams.get("email") ?? "").trim().toLowerCase();
  const emailMode = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [sent, setSent] = useState(emailMode);
  const [cooldown, setCooldown] = useState(0);
  const [lockedOut, setLockedOut] = useState(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const submitted = useRef(false);
  const autoSendStarted = useRef(false);
  const sendInFlight = useRef(false);
  const [sendNotice, setSendNotice] = useState(emailMode ? "A verification code has been sent. Check your email inbox." : "");

  const sendCode = useCallback(async (resend = false) => {
    if (sendInFlight.current || sending || (resend && cooldown > 0)) return;
    sendInFlight.current = true;
    setSending(true);
    setSendNotice("");
    try {
      if (emailMode) {
        const result = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
        if (result.error) throw new Error(result.error.message || "Unable to send the verification code.");
        setSent(true);
        setSendNotice("A verification code has been sent. Check your email inbox.");
        setCooldown(RESEND_COOLDOWN_SECONDS);
        window.localStorage.setItem(OTP_COOLDOWN_STORAGE_KEY, String(Date.now() + RESEND_COOLDOWN_SECONDS * 1000));
        setDigits(Array(CODE_LENGTH).fill(""));
        submitted.current = false;
        if (resend) toast.success("A new verification code has been sent.");
        inputs.current[0]?.focus();
        return;
      }
      const result = await authClient.twoFactor.sendOtp({ trustDevice: false });
      if (result.error) throw new Error(result.error.message || "Unable to send the verification code.");
      setSent(true);
      setSendNotice("A verification code has been sent. Check your email inbox.");
      setCooldown(RESEND_COOLDOWN_SECONDS);
      window.localStorage.setItem(OTP_COOLDOWN_STORAGE_KEY, String(Date.now() + RESEND_COOLDOWN_SECONDS * 1000));
      setDigits(Array(CODE_LENGTH).fill(""));
      submitted.current = false;
      if (resend) toast.success("A new verification code has been sent.");
      else toast.success("A verification code has been sent to your email address.");
      inputs.current[0]?.focus();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to send the verification code.";
      if (/recently sent|wait (?:1|2) minutes|try again in 60 seconds/i.test(message)) {
        setSent(true);
        const existingUntil = Number(window.localStorage.getItem(OTP_COOLDOWN_STORAGE_KEY)) || Date.now() + RESEND_COOLDOWN_SECONDS * 1000;
        window.localStorage.setItem(OTP_COOLDOWN_STORAGE_KEY, String(existingUntil));
        setCooldown(Math.max(1, Math.ceil((existingUntil - Date.now()) / 1000)));
        setSendNotice("A code was sent recently. Check your inbox, or request another when the timer ends.");
      } else {
        toast.error(message);
      }
    } finally {
      sendInFlight.current = false;
      setSending(false);
    }
  }, [sending, cooldown, emailMode, email]);

  useEffect(() => {
    if (emailMode) {
      setSent(true);
      return;
    }
    if (autoSendStarted.current) return;
    autoSendStarted.current = true;
    const cooldownUntil = Number(window.localStorage.getItem(OTP_COOLDOWN_STORAGE_KEY)) || 0;
    const remaining = Math.ceil((cooldownUntil - Date.now()) / 1000);
    if (remaining > 0) {
      setSent(true);
      setCooldown(remaining);
      setLockedOut(remaining > RESEND_COOLDOWN_SECONDS);
      return;
    }
    window.localStorage.removeItem(OTP_COOLDOWN_STORAGE_KEY);
    void sendCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (sent && !sending && !verifying && !lockedOut) {
      inputs.current[0]?.focus();
    }
  }, [sent, sending, verifying, lockedOut]);

  useEffect(() => {
    if (cooldown <= 0) {
      setLockedOut(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setCooldown((value) => {
        if (value <= 1) {
          window.localStorage.removeItem(OTP_COOLDOWN_STORAGE_KEY);
          setLockedOut(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const verifyCode = useCallback(async (value: string) => {
    if (submitted.current || value.length !== CODE_LENGTH) return;
    submitted.current = true;
    setVerifying(true);
    try {
      if (emailMode) {
        const result = await authClient.signIn.emailOtp({ email, otp: value });
        if (result.error) throw new Error(result.error.message || "The verification code is invalid or expired.");
        const verification = await markEmailOtpVerified();
        if (!verification?.success) throw new Error("The verification session could not be finalized.");
        window.localStorage.removeItem(OTP_COOLDOWN_STORAGE_KEY);
        toast.success("Your email has been verified.");
        router.replace(requestedNext ?? verification.dashboardPath);
        router.refresh();
        return;
      }
      const result = await authClient.twoFactor.verifyOtp({ code: value, trustDevice: false });
      if (result.error) throw new Error(result.error.message || "The verification code is invalid or expired.");
      const verification = await markLoginOtpVerified(value);
      if (!verification?.success) throw new Error("The verification session could not be finalized.");
      window.localStorage.removeItem(OTP_COOLDOWN_STORAGE_KEY);
      toast.success("Your identity has been verified.");
      router.replace(nextPath);
      router.refresh();
    } catch (error) {
      submitted.current = false;
      setDigits(Array(CODE_LENGTH).fill(""));
      inputs.current[0]?.focus();
      const message = error instanceof Error ? error.message : "Verification failed. Please try again.";
      if (/too many|attempts|rate limit|temporarily (?:locked|blocked)|blocked for 5 minutes/i.test(message)) {
        const until = Date.now() + 5 * 60 * 1000;
        window.localStorage.setItem(OTP_COOLDOWN_STORAGE_KEY, String(until));
        setCooldown(5 * 60);
        setLockedOut(true);
      }
      toast.error(message);
    } finally {
      setVerifying(false);
    }
  }, [nextPath, requestedNext, router, emailMode, email]);

  const updateDigit = (index: number, raw: string) => {
    const numeric = raw.replace(/\D/g, "");
    if (numeric.length > 1) {
      const pasted = numeric.slice(0, CODE_LENGTH).split("");
      const next = Array(CODE_LENGTH).fill("");
      pasted.forEach((digit, position) => { next[position] = digit; });
      setDigits(next);
      if (pasted.length === CODE_LENGTH) void verifyCode(pasted.join(""));
      else inputs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = numeric.slice(-1);
    setDigits(next);
    if (numeric && index < CODE_LENGTH - 1) inputs.current[index + 1]?.focus();
    if (next.every(Boolean)) void verifyCode(next.join(""));
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") { if (digits[index]) { const next = [...digits]; next[index] = ""; setDigits(next); } else if (index > 0) { inputs.current[index - 1]?.focus(); } }
    if (event.key === "ArrowLeft" && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) inputs.current[index + 1]?.focus();
  };

  const formatCooldown = () => {
    const minutes = Math.floor(cooldown / 60);
    const seconds = cooldown % 60;
    return [minutes, seconds].map((v) => String(v).padStart(2, "0")).join(":");
  };

  return (
      <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#f4f8f5] px-4 py-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[url('/background.png')] bg-no-repeat bg-center opacity-[0.07]" style={{ backgroundSize: "min(62vw, 520px) auto" }} />
        <Card className="relative z-10 w-full max-w-[500px] rounded-[28px] border-0 bg-white/95 shadow-[0_20px_55px_rgba(35,32,20,0.14)] backdrop-blur-sm">
          <CardContent className="px-7 pb-8 pt-9 sm:px-12 sm:pb-10">
            <div className="mb-7 flex justify-center">
              <Image src="/logo.png" alt="CNERSH" width={112} height={72} className="h-[68px] w-auto object-contain" priority />
            </div>
            <div className="mb-2 flex justify-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-[#eaf3ee] text-[#176b4d]" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="1.8">
                  <rect x="4" y="10" width="16" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 1 1 8 0v3" />
                  <path d="M12 14v3" />
                </svg>
              </span>
            </div>
            <h1 className="text-center text-[24px] font-bold tracking-tight text-[#202124]">Two-step verification</h1>
            <p className="mx-auto mt-2 max-w-[340px] text-center text-sm leading-6 text-[#666]">
{emailMode ? <>Enter the 6-digit security code sent to <strong>{email}</strong> to finish signing in.</> : "Enter the 6-digit security code sent to your registered email to finish signing in."}
            </p>
            {sending && !sent ? (
                <div className="flex justify-center py-10"><Spinner className="size-6" /></div>
            ) : (
                <>
                  <div className="mt-9 flex justify-center" role="group" aria-label="Six-digit verification code">
                    <div className="grid w-full max-w-[340px] grid-cols-6 gap-2 sm:gap-3">
                      {digits.map((digit, index) => (
                        <Input
                          key={index}
                          ref={(element) => { inputs.current[index] = element; }}
                          id={index === 0 ? "cnersh-one-time-code" : `cnersh-one-time-code-${index + 1}`}
                          name={index === 0 ? "one-time-code" : undefined}
                          type="text"
                          inputMode="numeric"
                          autoComplete={index === 0 ? "one-time-code" : "off"}
                          pattern="[0-9]*"
                          enterKeyHint="done"
                          aria-label={`Verification digit ${index + 1} of 6`}
                          value={digit}
                          onChange={(event) => updateDigit(index, event.target.value)}
                          onKeyDown={(event) => handleKeyDown(index, event)}
                          onPaste={(event) => {
                            event.preventDefault();
                            updateDigit(index, event.clipboardData.getData("text"));
                          }}
                          maxLength={CODE_LENGTH}
                          disabled={verifying || !sent || lockedOut}
                          className="h-12 min-w-0 rounded-lg border border-[#d7dadd] bg-white px-0 text-center text-xl font-semibold tabular-nums text-[#202124] shadow-sm transition focus-visible:border-[#176b4d] focus-visible:ring-2 focus-visible:ring-[#176b4d]/20 sm:h-14 sm:text-2xl"
                        />
                      ))}
                    </div>
                  </div>
                  {verifying && <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500"><Spinner className="size-4" /> Verifying code…</div>}
                  {sendNotice && <p role="status" aria-live="polite" className="mt-4 text-center text-xs leading-5 text-[#176b4d]">{sendNotice}</p>}
                  <p className="mt-7 text-center text-[13px] text-[#555]">
                    Want to change your email address?{" "}
                    <button type="button" onClick={async () => { try { await authClient.signOut(); } finally { window.localStorage.removeItem(OTP_COOLDOWN_STORAGE_KEY); router.replace("/sign-in"); router.refresh(); } }} className="font-medium text-[#176b4d] underline underline-offset-2">Change here</button>
                  </p>
                  <div className="mt-5 text-center text-[12px] text-[#777]">
                    {lockedOut ? `Verification is temporarily locked. Try again in ${formatCooldown()}.` : cooldown > 0 ? `Resend available in ${formatCooldown()}.` : "Didn't receive a code?"}
                  </div>
                  <button
                      type="button"
                      onClick={() => void sendCode(true)}
                      disabled={sending || (sent && cooldown > 0)}
                      className="mx-auto mt-2 block text-[12px] font-medium text-[#333] underline underline-offset-2 disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
                  >
                    {sending ? "Sending…" : "Resend Code"}
                  </button>
                </>
            )}
          </CardContent>
        </Card>
      </main>
  );
}