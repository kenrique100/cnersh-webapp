import { authIsRequired } from "@/lib/auth-utils";
import { getTopics, getCommunityUsers } from "@/app/actions/community";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import CommunityClient from "@/components/community-client";

export const dynamic = "force-dynamic";

export default async function CommunityPage() {
    const session = await authIsRequired();

    const currentUser = await db.user.findUnique({
        where: { id: session.user.id },
        select: { role: true },
    });

    if (currentUser?.role !== "admin" && currentUser?.role !== "secretariat") {
        redirect("/dashboard");
    }

    let topics: Awaited<ReturnType<typeof getTopics>>["topics"] = [];
    let users: Awaited<ReturnType<typeof getCommunityUsers>> = [];

    try {
        const [topicsResult, usersResult] = await Promise.all([
            getTopics(undefined, 1, 50),
            getCommunityUsers(),
        ]);

        topics = topicsResult.topics;
        users = usersResult;
    } catch (error) {
        console.error("Error loading community page data:", error);
    }

    return (
        <div className="w-full h-[calc(100dvh-4rem)] bg-[#F3F2EF] dark:bg-gray-900 flex overflow-hidden sm:p-4 lg:p-6">
            <div className="flex-1 min-w-0 sm:rounded-xl overflow-hidden border-0 sm:border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 shadow-sm">
                <CommunityClient
                    initialTopics={JSON.parse(JSON.stringify(topics))}
                    users={JSON.parse(JSON.stringify(users))}
                    isAdmin={true}
                    currentUserId={session.user.id}
                    currentUserRole={currentUser?.role || "admin"}
                />
            </div>
        </div>
    );
}