import { authIsRequired } from "@/lib/auth-utils";
import ProjectSubmitClient from "@/components/project-submit-client";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SubmitProjectPage() {
    const session = await authIsRequired();
    if (session.user.role === "admin" || session.user.role === "secretariat") {
        redirect("/admin/protocol-review");
    }

    return (
        <main className="w-full min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-900">
            <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                        Medical Research Ethics Protocol Submission
                    </h1>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600 dark:text-gray-400">
                        Submit your research protocol for ethical review and approval by the National Ethics Committee for Human Health Research (CNERSH)
                    </p>
                </div>
                <ProjectSubmitClient userId={session.user.id} />
            </div>
        </main>
    );
}