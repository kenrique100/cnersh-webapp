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

export default function GoogleProfileOnboarding({ name, initialImage }: { name: string; initialImage: string | null }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [profession, setProfession] = useState("");
  const [professionOther, setProfessionOther] = useState("");
  const [image, setImage] = useState<string | null>(initialImage);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username.trim()) || !profession || !image || (profession === "Other" && !professionOther.trim())) {
      toast.error("Choose a username, select your profession and upload a profile picture to complete your profile.");
      return;
    }
    setSaving(true);
    try {
      const result = await completeGoogleProfile({ username, profession, professionOther, image });
      toast.success("Your profile has been completed.");
      router.replace(result.dashboardPath);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally { setSaving(false); }
  };

  const skip = async () => {
    setSaving(true);
    try {
      const result = await skipGoogleProfile();
      router.replace(result.dashboardPath);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to continue.");
    } finally { setSaving(false); }
  };

  return (
    <Dialog open>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" onPointerDownOutside={(event) => event.preventDefault()} onEscapeKeyDown={(event) => event.preventDefault()}>
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Briefcase className="h-6 w-6" /></div>
          <DialogTitle className="text-center">Complete your CNERSH profile</DialogTitle>
          <DialogDescription className="text-center">Welcome{name ? ", " + name : ""}. Choose a username, add your profession and profile picture so the community can recognize you. You can skip this and complete it later in Settings.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <Field className="gap-2">
            <FieldLabel htmlFor="profile-username"><AtSign className="mr-1 inline h-4 w-4" />Username</FieldLabel>
            <Input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24))} minLength={3} maxLength={24} autoComplete="username" placeholder="e.g. mireille_nguema" aria-describedby="username-help" />
            <p id="username-help" className="text-xs text-muted-foreground">3–24 characters. Letters, numbers and underscores only. Your username must be unique.</p>
          </Field>
          <Field className="gap-2">
            <FieldLabel>Profile picture</FieldLabel>
            <ImageUpload variant="profile" defaultUrl={image} onChange={setImage} />
          </Field>
          <Field className="gap-2">
            <FieldLabel>Profession</FieldLabel>
            <Select value={profession} onValueChange={(value) => { setProfession(value); if (value !== "Other") setProfessionOther(""); }}>
              <SelectTrigger><SelectValue placeholder="Select your profession" /></SelectTrigger>
              <SelectContent>{PROFESSIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          {profession === "Other" && <Field className="gap-2"><FieldLabel>Specify your profession</FieldLabel><Input value={professionOther} onChange={(event) => setProfessionOther(event.target.value.slice(0, 100))} maxLength={100} placeholder="Enter your profession" /></Field>}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="flex-1" onClick={save} disabled={saving}>{saving ? "Saving..." : <><CheckCircle2 className="mr-2 h-4 w-4" />Save profile</>}</Button>
            <Button className="flex-1" variant="outline" onClick={skip} disabled={saving}>Skip for now</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
