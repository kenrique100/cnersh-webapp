"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Briefcase, CheckCircle2, AtSign } from "lucide-react";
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
      const result = await completeGoogleProfile({ username, profession, professionOther, image });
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
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        onPointerDownOutside={(event) => { if (required) event.preventDefault(); }}
        onEscapeKeyDown={(event) => { if (required) event.preventDefault(); }}
      >
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Briefcase className="h-6 w-6" /></div>
          <DialogTitle className="text-center">Complete your CNERSH profile</DialogTitle>
          <DialogDescription className="text-center">
            Welcome{name ? ", " + name : ""}. Create a unique username and select your profession to continue. You can also add or change your profile picture.
            {required ? " Your username and profession are required." : " You can skip this and complete it later in Settings."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <Field className="gap-2">
            <FieldLabel htmlFor="profile-username"><AtSign className="mr-1 inline h-4 w-4" />Username <span className="text-destructive">*</span></FieldLabel>
            <Input
              id="profile-username"
              value={username}
              onChange={(event) => setUsername(event.target.value.replace(/[^a-zA-Z0-9_ ]/g, "").slice(0, 24))}
              minLength={3}
              maxLength={24}
              autoComplete="username"
              placeholder="e.g. John Doe"
              required
              aria-describedby="username-help"
            />
            <p id="username-help" className="text-xs text-muted-foreground">3–24 characters. Letters, numbers, spaces and underscores are allowed. Your username must be unique.</p>
          </Field>
          <Field className="gap-2">
            <FieldLabel>Profile picture <span className="text-xs font-normal text-muted-foreground">(optional)</span></FieldLabel>
            <ImageUpload variant="profile" defaultUrl={image} onChange={setImage} />
          </Field>
          <Field className="gap-2">
            <FieldLabel>Profession <span className="text-destructive">*</span></FieldLabel>
            <Select value={profession} onValueChange={(value) => { setProfession(value); if (value !== "Other") setProfessionOther(""); }}>
              <SelectTrigger aria-required="true"><SelectValue placeholder="Select your profession" /></SelectTrigger>
              <SelectContent>{PROFESSIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          {profession === "Other" && (
            <Field className="gap-2">
              <FieldLabel>Specify your profession <span className="text-destructive">*</span></FieldLabel>
              <Input value={professionOther} onChange={(event) => setProfessionOther(event.target.value.slice(0, 100))} maxLength={100} placeholder="Enter your profession" required />
            </Field>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="flex-1" onClick={save} disabled={saving || !validUsername || !validProfession}>
              {saving ? "Saving..." : <><CheckCircle2 className="mr-2 h-4 w-4" />Save profile</>}
            </Button>
            {!required && <Button className="flex-1" variant="outline" onClick={skip} disabled={saving}>Skip for now</Button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
