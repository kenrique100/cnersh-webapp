import { createUploadthing, type FileRouter } from "uploadthing/next";
import { PDFDocument } from "pdf-lib";
import { z } from "zod";
import { authSession } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { performBasicMalwareCheck, validateMimeType } from "@/lib/file-validation";
import { sanitizeFilename } from "@/lib/sanitize-filename";
import { getSignedUrl, utapi } from "@/lib/uploadthing";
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
        image: { maxFileSize: "16MB", maxFileCount: 1 },
        video: { maxFileSize: "64MB", maxFileCount: 1 },
        audio: { maxFileSize: "8MB", maxFileCount: 1 },
        pdf: { maxFileSize: "16MB", maxFileCount: 1 },
    })
        .input(uploadInputSchema)
        .middleware(async ({ input }) => {
            const session = await authSession();
            if (!session) throw new Error("Unauthorized");
            if (!session.user.emailVerified) throw new Error("Email not verified");
            return {
                userId: session.user.id,
                enforcePdfPageLimit: input.uploadPurpose === PROTOCOL_SUBMISSION,
            };
        })
        .onUploadComplete(async ({ metadata, file }) => {
            const signedUrl = await getSignedUrl(file.key, 60);

            if (signedUrl) {
                const response = await fetch(signedUrl);
                const buffer = Buffer.from(await response.arrayBuffer());

                if (!validateMimeType(buffer, file.type)) {
                    await deleteFile(file.key);
                    throw new Error("File content does not match declared type");
                }

                const malwareCheck = await performBasicMalwareCheck(buffer, file.name);
                if (!malwareCheck.safe) {
                    await deleteFile(file.key);
                    throw new Error(malwareCheck.error ?? "File failed security check");
                }

                if (file.type === "application/pdf" && metadata.enforcePdfPageLimit) {
                    let pageCount: number;
                    try {
                        const pdfDoc = await PDFDocument.load(buffer);
                        pageCount = pdfDoc.getPageCount();
                    } catch {
                        await deleteFile(file.key);
                        throw new Error("Invalid or corrupted PDF file");
                    }
                    if (pageCount === 0) {
                        await deleteFile(file.key);
                        throw new Error("PDF is empty");
                    }
                    if (pageCount > 4) {
                        await deleteFile(file.key);
                        throw new Error(`PDF has ${pageCount} pages. Maximum allowed is 4 pages.`);
                    }
                }
            } else {
                console.warn(
                    "[uploadthing] content validation skipped for key:",
                    file.key,
                    "— SDK getSignedUrl unavailable",
                );
            }

            const safeName = sanitizeFilename(file.name) || "unnamed";

            let stored;
            try {
                stored = await db.file.create({
                    data: {
                        filename: safeName,
                        mimeType: file.type,
                        size: file.size,
                        url: null,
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

            const viewUrl = `/api/files/view?storageKey=${encodeURIComponent(stored.storageKey ?? file.key)}`;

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