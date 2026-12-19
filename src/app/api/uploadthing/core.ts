import { createUploadthing, type FileRouter } from "uploadthing/next";
import { z } from "zod";
import { authSession } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { performBasicMalwareCheck, validateMimeType } from "@/lib/file-validation";
import { sanitizeFilename } from "@/lib/sanitize-filename";
import { utapi } from "@/lib/uploadthing";
import { PROTOCOL_SUBMISSION, UPLOAD_PURPOSES } from "@/lib/upload-policy";

const f = createUploadthing();

const uploadInputSchema = z.object({
    uploadPurpose: z.enum(UPLOAD_PURPOSES).optional(),
});

type StoredFileType = "image" | "video" | "audio" | "document";

function resolveFileType(mimeType: string): StoredFileType {
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType.startsWith("audio/")) return "audio";
    return "document";
}

async function deleteFile(key: string): Promise<void> {
    try {
        await utapi.deleteFiles(key);
    } catch (err) {
        console.error("[uploadthing] delete failed:", key, err);
    }
}

export const ourFileRouter = {
    upload: f({
        image: { maxFileSize: "16MB", maxFileCount: 1, acl: "public-read" },
        video: { maxFileSize: "64MB", maxFileCount: 1, acl: "public-read" },
        audio: { maxFileSize: "8MB", maxFileCount: 1, acl: "public-read" },
        pdf: { maxFileSize: "16MB", maxFileCount: 1, acl: "public-read" },
    })
        .input(uploadInputSchema)
        .middleware(async ({ input }) => {
            const session = await authSession();
            if (!session) throw new Error("Unauthorized");
            if (!session.user.emailVerified) throw new Error("Email not verified");
            if (input.uploadPurpose === PROTOCOL_SUBMISSION) {
                throw new Error("Protocol document uploads are temporarily disabled.");
            }
            return { userId: session.user.id };
        })
        .onUploadComplete(async ({ metadata, file }) => {
            // UploadThing public-read media is fetched through its canonical CDN URL.
            // Validation must fail closed if the object cannot be fetched.
            let buffer: Buffer;
            try {
                const response = await fetch(file.ufsUrl);
                if (!response.ok) throw new Error(`Storage returned HTTP ${response.status}`);
                buffer = Buffer.from(await response.arrayBuffer());
            } catch (err) {
                await deleteFile(file.key);
                console.error("[uploadthing] failed to fetch uploaded media for validation:", file.key, err);
                throw new Error("Unable to validate uploaded file");
            }

            if (!validateMimeType(buffer, file.type)) {
                await deleteFile(file.key);
                throw new Error("File content does not match declared type");
            }

            const malwareCheck = await performBasicMalwareCheck(buffer, file.name);
            if (!malwareCheck.safe) {
                await deleteFile(file.key);
                throw new Error(malwareCheck.error ?? "File failed security check");
            }

            const safeName = sanitizeFilename(file.name) || "unnamed";

            let stored;
            try {
                stored = await db.file.create({
                    data: {
                        filename: safeName,
                        mimeType: file.type,
                        size: file.size,
                        url: file.ufsUrl,
                        storageKey: file.key,
                        type: resolveFileType(file.type),
                        userId: metadata.userId,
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
            } catch (err) {
                await deleteFile(file.key);
                console.error("[uploadthing] DB write failed:", err);
                throw new Error("Failed to save file");
            }

            const viewUrl = file.ufsUrl;

            return {
                fileId: stored.id,
                url: viewUrl,
                viewUrl,
                name: stored.filename,
                type: stored.mimeType,
                size: stored.size,
                category: stored.type,
                createdAt: stored.createdAt.toISOString(),
            };
        }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
