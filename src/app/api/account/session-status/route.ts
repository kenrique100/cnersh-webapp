import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * Minimal account-state endpoint used by the authenticated dashboard's
 * session guard. The user id is an unguessable UUID already known to that
 * browser; this endpoint exposes no profile or account data.
 */
export async function GET(request: NextRequest) {
    const userId = request.nextUrl.searchParams.get("userId");
    if (!userId || userId.length > 128) {
        return NextResponse.json({ status: "deleted" }, {
            status: 400,
            headers: { "Cache-Control": "no-store" },
        });
    }

    const account = await db.user.findUnique({
        where: { id: userId },
        select: { banned: true, banReason: true, role: true },
    });

    const payload = !account
        ? { status: "deleted" as const }
        : account.banned
            ? { status: "banned" as const, reason: account.banReason }
            : { status: "active" as const, role: account.role };

    return NextResponse.json(payload, {
        headers: {
            "Cache-Control": "no-store, max-age=0",
            "Pragma": "no-cache",
        },
    });
}
