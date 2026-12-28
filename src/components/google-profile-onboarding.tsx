"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AtSign, BriefcaseBusiness, Camera, CheckCircle2, Loader2, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import ImageUpload from "@/components/image-upload";
import { PROFESSIONS } from "@/lib/user-display";
import { completeGoogleProfile, skipGoogleProfile } from "@/app/actions/auth-security";

interface ProfileOnboardingProps {
  name: string;
  initialImage: string | null;
  required?: boolean;
  returnToHome?: boolean;
}

export default function GoogleProfileOnboarding({
                                                  name,
                                                  initialImage,
                                                  required = false,
                                                  returnToHome = false,
                                                }: ProfileOnboardingProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [profession, setProfession] = useState("");
  const [professionOther, setProfessionOther] = useState("");
  const [image, setImage] = useState<string | null>(initialImage);
  const [saving, setSaving] = useState(false);

  const normalizedUsername = username.trim().replace(/\s+/g, " ");
  const validUsername = /^[a-zA-Z0-9_ ]{3,24}$/.test(normalizedUsername) && normalizedUsername.length >= 3;
  const validProfession = Boolean(profession) && (profession !== "Other" || Boolean(professionOther.trim()));

  const save = async () => {
    if (!validUsername || !validProfession) {
      toast.error("A username and profession are required to continue.");
      return;
    }
    setSaving(true);
    try {
      const result = await completeGoogleProfile({ username: normalizedUsername, profession, professionOther, image });
      toast.success("Your profile has been completed.");
      router.replace(returnToHome ? "/" : result.dashboardPath);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const skip = async () => {
    setSaving(true);
    try {
      const result = await skipGoogleProfile();
      router.replace(result.dashboardPath);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to continue.");
    } finally {
      setSaving(false);
    }
  };

  return (
      <Dialog open>
        <DialogContent
            showCloseButton={!required}
            className="flex max-h-[min(92dvh,900px)] w-[calc(100vw-1rem)] max-w-4xl min-h-0 flex-col gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:w-[calc(100vw-2rem)] sm:rounded-3xl"
            onPointerDownOutside={(event) => { if (required) event.preventDefault(); }}
            onEscapeKeyDown={(event) => { if (required) event.preventDefault(); }}
        >
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#082f6b] via-[#0b55a1] to-[#1683c7] px-4 py-4 text-white sm:px-8 sm:py-6">
            <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 h-56 w-56 rounded-full border-[28px] border-white/10" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-cyan-300/10 blur-2xl" />
            <div className="relative flex items-start gap-3 pr-7 sm:gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner backdrop-blur sm:h-14 sm:w-14"><Sparkles className="h-5 w-5 sm:h-6 sm:w-6" /></div>
              <div className="min-w-0">
                <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-blue-50 sm:text-[11px]"><ShieldCheck className="h-3.5 w-3.5" /> Profile setup</div>
                <DialogHeader className="gap-1 text-left">
                  <DialogTitle className="text-xl font-bold tracking-tight text-white sm:text-2xl">Let&apos;s complete your profile{name ? ", " + name.split(" ")[0] : ""}</DialogTitle>
                  <DialogDescription className="max-w-xl text-xs leading-relaxed text-blue-100 sm:text-sm">Add the details that help the CNERSH research community recognise and connect with you. Your username and profession are required.</DialogDescription>
                </DialogHeader>
              </div>
            </div>
            <div className="relative mt-5 flex items-center gap-2 text-[11px] text-blue-100 sm:mt-6 sm:text-xs">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-blue-800"><CheckCircle2 className="h-3.5 w-3.5" /></span>
              <span className="font-medium text-white">Your account is verified</span><span className="h-px flex-1 bg-white/25" /><span className="font-semibold text-white">Finish your profile</span>
            </div>
          </div>

          <form onSubmit={(event) => { event.preventDefault(); if (!saving) void save(); }} aria-busy={saving} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-7 sm:py-6">
              <div className="grid min-w-0 grid-cols-1 items-start gap-5 md:grid-cols-[minmax(220px,0.9fr)_minmax(0,1.1fr)] md:gap-7">
                <section className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/90 p-3 dark:border-slate-800 dark:bg-slate-900/60 sm:p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Camera className="h-4 w-4" /></span>
                    <div><h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Profile picture</h3><p className="text-[11px] text-slate-500 dark:text-slate-400">Optional · JPG, PNG or WebP</p></div>
                  </div>
                  <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-2 py-3 dark:border-slate-700 dark:bg-slate-950 sm:px-3 sm:py-4">
                    <ImageUpload variant="profile" defaultUrl={image} onChange={setImage} />
                    <p className="mt-3 max-w-[220px] text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">Choose a clear photo so colleagues can recognise you in the community.</p>
                  </div>
                </section>

                <section className="min-w-0 space-y-5 md:pt-1">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><UserRound className="h-4 w-4" /></span><div><h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Your public identity</h3><p className="text-[11px] text-slate-500 dark:text-slate-400">This is how you appear to other members.</p></div></div>
                    <Field className="gap-2">
                      <FieldLabel htmlFor="profile-username" className="text-xs font-semibold text-slate-700 dark:text-slate-300">Username <span className="text-rose-500">*</span></FieldLabel>
                      <div className="relative"><AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value.replace(/[^a-zA-Z0-9_ ]/g, "").slice(0, 24))} disabled={saving} minLength={3} maxLength={24} autoComplete="nickname" autoCapitalize="words" placeholder="e.g. John Doe" required aria-describedby="username-help" className="h-11 rounded-xl border-slate-200 bg-white pl-10 text-sm shadow-sm transition focus-visible:border-blue-500 focus-visible:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950" /></div>
                      <div className="flex items-start justify-between gap-2"><p id="username-help" className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">3–24 characters. Names with spaces are welcome. Your username must be unique.</p><span className="shrink-0 text-[10px] tabular-nums text-slate-400">{username.length}/24</span></div>
                    </Field>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"><BriefcaseBusiness className="h-4 w-4" /></span><div><h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Professional information</h3><p className="text-[11px] text-slate-500 dark:text-slate-400">Help the community understand your field.</p></div></div>
                    <Field className="gap-2">
                      <FieldLabel htmlFor="profile-profession" className="text-xs font-semibold text-slate-700 dark:text-slate-300">Profession <span className="text-rose-500">*</span></FieldLabel>
                      <Select value={profession} onValueChange={(value) => { setProfession(value); if (value !== "Other") setProfessionOther(""); }}>
                        <SelectTrigger id="profile-profession" disabled={saving} aria-required="true" className="h-11 w-full rounded-xl border-slate-200 bg-white text-sm shadow-sm dark:border-slate-700 dark:bg-slate-950"><SelectValue placeholder="Select your profession" /></SelectTrigger>
                        <SelectContent className="max-h-64">{PROFESSIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
                      </Select>
                    </Field>
                    {profession === "Other" && <Field className="gap-2"><FieldLabel htmlFor="profile-profession-other" className="text-xs font-semibold text-slate-700 dark:text-slate-300">Specify your profession <span className="text-rose-500">*</span></FieldLabel><Input id="profile-profession-other" value={professionOther} onChange={(event) => setProfessionOther(event.target.value.slice(0, 100))} maxLength={100} placeholder="Enter your profession" required className="h-11 rounded-xl border-slate-200 bg-white text-sm shadow-sm dark:border-slate-700 dark:bg-slate-950" /></Field>}
                  </div>
                </section>
              </div>
            </div>

            <div className="shrink-0 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 sm:px-7 sm:py-4">
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                {!required ? <Button type="button" variant="ghost" onClick={skip} disabled={saving} className="h-11 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900">Skip for now</Button> : <p className="text-center text-[11px] text-slate-500 sm:text-left"><span className="text-rose-500">*</span> Required fields</p>}
                <Button type="submit" disabled={saving || !validUsername || !validProfession} className="h-12 w-full rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-900/15 transition hover:from-blue-800 hover:via-blue-700 hover:to-cyan-700 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:from-slate-200 disabled:via-slate-200 disabled:to-slate-300 disabled:text-slate-500 disabled:shadow-none sm:w-auto sm:min-w-[210px]">
                  {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving profile…</> : <><CheckCircle2 className="mr-2 h-4 w-4" />Save and continue</>}
                </Button>
              </div>
              <p className="mt-2 text-center text-[10px] text-slate-400 sm:text-right">Your profile details can be updated later in account settings.</p>
            </div>
          </form>
        </DialogContent>
      </Dialog>
  );
}