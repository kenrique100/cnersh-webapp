import { NextRequest, NextResponse } from "next/server";
import { verifiedAuthSession } from "@/lib/auth-utils";
import { performBasicMalwareCheck, validateMimeType } from "@/lib/file-validation";
import { sanitizeFilename } from "@/lib/sanitize-filename";
import { withRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { withIdempotency } from "@/middleware/idempotency";
import { db } from "@/lib/db";
import { utapi } from "@/lib/uploadthing";
import type { FileType } from "@/generated/prisma";
import {
  UPLOAD_POLICY,
  getUploadCategory,
  isPublicUploadMimeType,
} from "@/lib/upload-policy";

export const maxDuration = 60;
export const runtime = "nodejs";

const MAX_REQUEST_BYTES = UPLOAD_POLICY.video.maxBytes + 5 * 1024 * 1024;
const requestSessions = new WeakMap<NextRequest, ReturnType<typeof verifiedAuthSession>>();

function getRequestSession(req: NextRequest): ReturnType<typeof verifiedAuthSession> {
  const existing = requestSessions.get(req);
  if (existing) return existing;
  const pending = verifiedAuthSession();
  requestSessions.set(req, pending);
  return pending;
}

async function cleanupUploadedFile(storageKey: string): Promise<void> {
  try {
    const deletion = await utapi.deleteFiles(storageKey);
    if (!deletion.success) {
      throw new Error("Storage provider did not confirm deletion");
    }
  } catch (error) {
    console.error("[upload] failed to compensate orphaned storage object:", storageKey, error);
  }
}

function resolveFileType(mimeType: string): FileType {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  return "document";
}


async function uploadHandler(req: NextRequest): Promise<NextResponse> {
  let session;
  try {
    session = await getRequestSession(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized or email OTP verification required" }, { status: 401 });
  }

  if (!process.env.UPLOADTHING_TOKEN) {
    return NextResponse.json(
        { error: "Storage not configured" },
        { status: 503 },
    );
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "Request too large" }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const sanitizedFilename = sanitizeFilename(file.name);
  if (!sanitizedFilename || sanitizedFilename === "unnamed") {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const category = getUploadCategory(file.type);
  const policy = UPLOAD_POLICY[category];

  // This legacy endpoint is for public media only. Document uploads use the
  // dedicated UploadThing router and its document-specific validation path.
  if (category === "document" || !isPublicUploadMimeType(file.type) || !policy.mimes.includes(file.type)) {
    return NextResponse.json(
        { error: `File type ${file.type} is not allowed.` },
        { status: 400 },
    );
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty." }, { status: 400 });
  }

  if (file.size > policy.maxBytes) {
    return NextResponse.json({ error: "File exceeds size limit." }, { status: 400 });
  }

  let fileBuffer: Buffer;
  try {
    fileBuffer = Buffer.from(await file.arrayBuffer());
  } catch {
    return NextResponse.json({ error: "Failed to read file data" }, { status: 500 });
  }

  if (!validateMimeType(fileBuffer, file.type)) {
    return NextResponse.json(
        { error: "File content does not match declared type." },
        { status: 400 },
    );
  }

  const malwareCheck = await performBasicMalwareCheck(fileBuffer, file.name);
  if (!malwareCheck.safe) {
    return NextResponse.json(
        { error: malwareCheck.error ?? "File failed security check" },
        { status: 400 },
    );
  }


  let uploadResult;
  try {
    const uploadFile = new File(
        [new Uint8Array(fileBuffer)],
        sanitizedFilename,
        { type: file.type },
    );
    uploadResult = await utapi.uploadFiles(uploadFile, { acl: "public-read" });
  } catch (err) {
    console.error("[upload] UploadThing upload failed:", err);
    const message =
        err instanceof Error && /MISSING_ENV|invalid API key/i.test(err.message)
            ? "Storage is not configured"
            : "Failed to upload file to storage";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  if (uploadResult.error) {
    console.error("[upload] UploadThing error:", uploadResult.error);
    return NextResponse.json({ error: "Upload service error" }, { status: 502 });
  }

  const uploadedData = uploadResult.data as typeof uploadResult.data & {
    key: string;
  };
  const key = uploadedData.key;
  const publicUrl = uploadedData.url;
  if (!key || !publicUrl) {
    console.error("[upload] upload response did not include a key");
    return NextResponse.json({ error: "Upload service error" }, { status: 502 });
  }

  try {
    const stored = await db.file.create({
      data: {
        filename: sanitizedFilename,
        mimeType: file.type,
        size: file.size,
        url: publicUrl,
        storageKey: key,
        type: resolveFileType(file.type),
        userId: session.user.id,
      },
      select: {
        id: true,
        filename: true,
        mimeType: true,
        size: true,
        type: true,
        createdAt: true,
        storageKey: true,
      },
    });

    const viewUrl = publicUrl;

    return NextResponse.json({
      fileId: stored.id,
      url: viewUrl,
      viewUrl,
      name: stored.filename,
      type: stored.mimeType,
      size: stored.size,
      category: stored.type,
      createdAt: stored.createdAt,
    });
  } catch (err) {
    console.error("[upload] DB write failed:", err);
    await cleanupUploadedFile(key);
    return NextResponse.json({ error: "Failed to save file" }, { status: 500 });
  }
}

const rateLimitedHandler = withRateLimit(uploadHandler, RATE_LIMITS.fileUpload, {
  keyPrefix: "upload",
  getUserId: async (req) => {
    try {
      const session = await getRequestSession(req);
      return session.user.id;
    } catch {
      return undefined;
    }
  },
});

const idempotentHandler = withIdempotency(rateLimitedHandler, {
  lockTtlSeconds: 120,
  responseTtlSeconds: 86_400,
  getScope: async (req) => {
    try {
      const session = await getRequestSession(req);
      return session.user.id;
    } catch {
      return undefined;
    }
  },
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    return await idempotentHandler(req);
  } catch (err) {
    console.error("[upload] unexpected error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}