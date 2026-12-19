"use client";

import { genUploader } from "uploadthing/client";
import type { OurFileRouter } from "@/app/api/uploadthing/core";
import {
    isPublicUploadMimeType,
    PROTOCOL_SUBMISSION,
    type UploadPurpose,
} from "@/lib/upload-policy";

const { uploadFiles } = genUploader<OurFileRouter>();

export type UploadedFileData = {
    fileId: string;
    url: string;
    viewUrl: string;
    name: string;
    type: string;
    size: number;
    category: string;
    createdAt: string;
};

export async function uploadFile(
    file: File,
    options?: { purpose?: UploadPurpose },
): Promise<UploadedFileData> {
    if (options?.purpose === PROTOCOL_SUBMISSION || file.type === "application/pdf") {
        throw new Error("PDF and protocol document uploads are temporarily disabled. You can still provide a document URL.");
    }

    if (!isPublicUploadMimeType(file.type)) {
        throw new Error("Only image, audio, and video uploads are currently supported.");
    }

    const result = await uploadFiles("upload", {
        files: [file],
        input: { uploadPurpose: options?.purpose ?? "general" },
    });
    const serverData = result?.[0]?.serverData as UploadedFileData | undefined;
    if (!serverData) {
        throw new Error("Upload failed");
    }
    return serverData;
}
