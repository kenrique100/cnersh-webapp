"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { EyeIcon, PencilIcon, TrashIcon, Loader2, SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteProject, resubmitProtocol } from "@/app/actions/project";

interface ProtocolCardActionsProps {
    projectId: string;
    initialTitle: string;
    initialDescription: string;
    status: string;
}

const EDITABLE_STATUSES = new Set(["DRAFT", "SUBMITTED", "RETURNED_INCOMPLETE", "PENDING_REVIEW"]);
const DELETABLE_STATUSES = new Set(["DRAFT", "SUBMITTED", "RETURNED_INCOMPLETE", "PENDING_REVIEW"]);
const RESUBMIT_STATUSES = new Set(["RETURNED_INCOMPLETE", "RESUBMIT"]);

export default function ProtocolCardActions({
                                                projectId,
                                                initialTitle,
                                                initialDescription,
                                                status,
                                            }: ProtocolCardActionsProps) {
    const router = useRouter();
    const [isDeleting, setIsDeleting] = React.useState(false);
    const [isResubmitting, setIsResubmitting] = React.useState(false);
    const canEdit = EDITABLE_STATUSES.has(status);
    const canDelete = DELETABLE_STATUSES.has(status);
    const canResubmit = RESUBMIT_STATUSES.has(status);

    const handleDelete = async () => {
        if (!confirm("Are you sure you want to delete this protocol?")) return;
        setIsDeleting(true);
        try {
            await deleteProject(projectId);
            toast.success("Protocol deleted");
            router.refresh();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to delete protocol");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleResubmit = async () => {
        if (!confirm("Resubmit this protocol for review?")) return;
        setIsResubmitting(true);
        try {
            await resubmitProtocol(projectId);
            toast.success("Protocol resubmitted for review");
            router.refresh();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to resubmit protocol");
        } finally {
            setIsResubmitting(false);
        }
    };

    return (
        <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                    <Link href={`/protocols/${projectId}`}>
                        <EyeIcon className="h-4 w-4 mr-1.5" />
                        View
                    </Link>
                </Button>
                {canEdit && (
                    <Button size="sm" variant="outline" onClick={() => router.push(`/protocols/${projectId}/edit`)}>
                        <PencilIcon className="h-4 w-4 mr-1.5" />
                        Edit all 18 stages
                    </Button>
                )}
                {canDelete && (
                    <Button size="sm" variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                        {isDeleting ? (
                            <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                        ) : (
                            <TrashIcon className="h-4 w-4 mr-1.5" />
                        )}
                        {isDeleting ? "Deleting..." : "Delete"}
                    </Button>
                )}
                {canResubmit && (
                    <Button
                        size="sm"
                        onClick={handleResubmit}
                        disabled={isResubmitting}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                        {isResubmitting ? (
                            <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                        ) : (
                            <SendIcon className="h-4 w-4 mr-1.5" />
                        )}
                        {isResubmitting ? "Resubmitting..." : "Resubmit"}
                    </Button>
                )}
            </div>

        </div>
    );
}