import { authIsRequired } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import COIDeclarationClient from "./coi-client";

export const dynamic = "force-dynamic";

export default async function COIDeclarationPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ assignmentId?: string }>;
}) {
    const session = await authIsRequired();
    const { id } = await params;
    const { assignmentId } = await searchParams;

    if (!assignmentId) {
        redirect(`/protocols/${id}`);
    }

    const assignment = await db.reviewAssignment.findUnique({
        where: { id: assignmentId },
        include: {
            project: { select: { id: true, title: true, category: true, status: true } },
            coiDeclaration: true,
        },
    });

    if (!assignment || assignment.project.id !== id) notFound();
    if (session.user.role !== "admin") redirect("/admin/protocol-review");
    if (assignment.coiDeclaration) redirect(`/protocols/${id}`);
    if (!["PENDING_COI", "ACTIVE", "COMPLETED"].includes(assignment.status)) redirect(`/protocols/${id}`);
    if (!["PENDING_REVIEW", "UNDER_REVIEW"].includes(assignment.project.status)) redirect(`/protocols/${id}`);

    // Verify the current user is the assigned reviewer
    if (assignment.reviewerId !== session.user.id) {
        redirect(`/protocols/${id}`);
    }

    return (
        <COIDeclarationClient
            assignmentId={assignmentId}
            projectId={id}
            projectTitle={assignment.project.title}
            projectCategory={assignment.project.category}
        />
    );
}
