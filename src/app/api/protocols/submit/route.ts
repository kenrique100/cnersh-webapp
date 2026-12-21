import { NextResponse } from "next/server";
import { submitProject, type SubmitProjectInput } from "@/app/actions/project";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
    let payload: unknown;

    try {
        payload = await request.json();
    } catch {
        return NextResponse.json(
            { success: false, error: "The submission body must be valid JSON." },
            { status: 400, headers: { "Cache-Control": "no-store" } }
        );
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return NextResponse.json(
            { success: false, error: "A protocol submission object is required." },
            { status: 400, headers: { "Cache-Control": "no-store" } }
        );
    }

    try {
        // submitProject independently verifies the authenticated session and
        // rejects admin/secretariat roles before accepting applicant data.
        const result = await submitProject(payload as SubmitProjectInput);
        return NextResponse.json(result, {
            status: 200,
            headers: { "Cache-Control": "no-store" },
        });
    } catch (error) {
        console.error("[protocol-submit-api] unexpected failure:", error);
        return NextResponse.json(
            {
                success: false,
                isDuplicate: false,
                reason: "unknown",
                error: "Failed to submit protocol. Please try again later.",
            },
            { status: 500, headers: { "Cache-Control": "no-store" } }
        );
    }
}
