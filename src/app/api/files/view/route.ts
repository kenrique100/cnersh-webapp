import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifiedAuthSession } from "@/lib/auth-utils";
import { getSignedUrl } from "@/lib/uploadthing";

const PRIVATE_HEADERS = {
    "Cache-Control": "private, no-store, max-age=0",
    Vary: "Cookie",
};

// Short enough that a leaked signed URL is of limited use; long enough that
// large downloads complete on slow connections.
const SIGNED_URL_TTL_SECONDS = 180;

function jsonError(error: string, status: number): NextResponse {
    return NextResponse.json({ error }, { status, headers: PRIVATE_HEADERS });
}

function redirectTo(url: string): NextResponse {
    const response = NextResponse.redirect(url, { status: 302 });
    for (const [name, value] of Object.entries(PRIVATE_HEADERS)) {
        response.headers.set(name, value);
    }
    return response;
}

export async function GET(request: NextRequest) {
    let session;
    try {
        session = await verifiedAuthSession();
    } catch {
        return jsonError("Unauthorized", 401);
    }

    const { searchParams } = request.nextUrl;
    const storageKeyParam = searchParams.get("storageKey")?.trim() || null;
    const fileIdParam = searchParams.get("id")?.trim() || null;

    if (!storageKeyParam && !fileIdParam) {
        return jsonError("Provide a storageKey or id query parameter", 400);
    }

    let file: {
        url: string | null;
        storageKey: string | null;
        userId: string;
    } | null;
    try {
        file = storageKeyParam
            ? await db.file.findUnique({
                where: { storageKey: storageKeyParam },
                select: { url: true, storageKey: true, userId: true },
            })
            : await db.file.findUnique({
                where: { id: fileIdParam! },
                select: { url: true, storageKey: true, userId: true },
            });
    } catch (error) {
        console.error("[files/view] DB lookup error:", error);
        return jsonError("Database error", 500);
    }

    const role = session.user.role;
    const isAdmin = role === "admin" || role === "secretariat";
    if (!file || (!isAdmin && file.userId !== session.user.id)) {
        return jsonError("File not found", 404);
    }

    // New public media records store their canonical CDN URL. Keep this
    // authenticated ownership gate even though the underlying media URL is public.
    if (file.url) {
        return redirectTo(file.url);
    }

    // Legacy private records have no public URL; preserve signed access for them.
    if (file.storageKey) {
        const signed = await getSignedUrl(file.storageKey, SIGNED_URL_TTL_SECONDS);
        if (signed) return redirectTo(signed);

        console.error("[files/view] signing failed for legacy private file");
        return jsonError("File temporarily unavailable", 502);
    }

    return jsonError("File not found", 404);
}
