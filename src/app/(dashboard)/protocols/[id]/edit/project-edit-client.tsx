"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ProtocolFormWizard, { type ProtocolFormPayload } from "@/components/protocol-form-wizard";
import { updateProject } from "@/app/actions/project";

interface ProjectEditClientProps {
  projectId: string;
  userId: string;
  initialData: Record<string, unknown>;
}

export default function ProjectEditClient({ projectId, userId, initialData }: ProjectEditClientProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (payload: ProtocolFormPayload) => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await updateProject(projectId, payload);
      try {
        window.localStorage.removeItem(`cnersh-protocol-edit:${projectId}:${userId}`);
      } catch {
        // Autosave cleanup is best effort.
      }
      toast.success("All protocol sections have been saved.");
      router.replace(`/protocols/${projectId}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save protocol changes.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ProtocolFormWizard
      key={projectId}
      userId={userId}
      initialData={initialData}
      draftKey={`cnersh-protocol-edit:${projectId}:${userId}`}
      onSubmit={handleSave}
      isSubmitting={isSaving}
      disabled={isSaving}
    />
  );
}
