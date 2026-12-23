import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { authIsRequired } from "@/lib/auth-utils";
import { getProjectById } from "@/app/actions/project";
import { OWNER_MUTABLE_STATUSES } from "@/lib/status-transitions";
import ProjectEditClient from "./project-edit-client";

export const dynamic = "force-dynamic";

function toFormData(project: {
  title: string;
  description: string;
  objectives: string | null;
  category: string;
  location: string | null;
  timeline: string | null;
  budget: string | null;
  document: string | null;
  formData: unknown;
}): Record<string, unknown> {
  const stored =
    project.formData && typeof project.formData === "object" && !Array.isArray(project.formData)
      ? (JSON.parse(JSON.stringify(project.formData)) as Record<string, unknown>)
      : {};

  const objectiveLines = (project.objectives ?? "").split("\n").filter(Boolean);
  const timelineParts = (project.timeline ?? "").split(/\\s+to\\s+/i);
  const budgetMatch = (project.budget ?? "").match(/^\\s*([\\d,.]+)\\s*(.*)?$/);

  return {
    ...stored,
    protocolTitle: stored.protocolTitle ?? project.title,
    projectDescription: stored.projectDescription ?? project.description,
    studyType: stored.studyType ?? project.category,
    studyLocation: stored.studyLocation ?? project.location ?? "",
    generalObjective: stored.generalObjective ?? objectiveLines[0] ?? "",
    specificObjectives: stored.specificObjectives ?? (objectiveLines.slice(1).length ? objectiveLines.slice(1) : [""]),
    studyStartDate: stored.studyStartDate ?? timelineParts[0] ?? "",
    studyEndDate: stored.studyEndDate ?? timelineParts[1] ?? "",
    totalBudget: stored.totalBudget ?? budgetMatch?.[1]?.replace(/,/g, "") ?? "",
    budgetCurrency: stored.budgetCurrency ?? budgetMatch?.[2]?.trim() ?? "XAF",
    protocolDocument: stored.protocolDocument ?? { url: project.document ?? "", name: "" },
  };
}

export default async function EditProtocolPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await authIsRequired();
  const { id } = await params;
  let project;
  try {
    project = await getProjectById(id);
  } catch {
    notFound();
  }
  if (!project || project.userId !== session.user.id) notFound();
  if (!OWNER_MUTABLE_STATUSES.includes(project.status)) {
    redirect(`/protocols/${id}`);
  }

  return (
    <main className="min-h-[calc(100dvh-4rem)] bg-gray-50 px-3 py-6 dark:bg-gray-900 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <Link href={`/protocols/${id}`} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-950 dark:text-gray-300 dark:hover:text-white">
          <ArrowLeftIcon className="h-4 w-4" />
          Back to protocol
        </Link>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-950 dark:text-white">Edit protocol</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
            Update any of the 18 sections. Your existing information and uploaded documents are preloaded.
            Editing is locked once formal review begins.
          </p>
          <p className="mt-2 text-xs text-gray-500">Tracking code: {project.trackingCode}</p>
        </div>
        <ProjectEditClient
          projectId={project.id}
          userId={session.user.id}
          initialData={toFormData(project)}
        />
      </div>
    </main>
  );
}
