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
    if (options?.purpose === PROTOCOL_SUBMISSION) {
        throw new Error("Protocol document uploads are temporarily disabled.");
    }

    if (!isPublicUploadMimeType(file.type)) {
        throw new Error("Unsupported file type. Upload an image, video, audio file, or PDF.");
    }

    const result = await uploadFiles("upload", {
        files: [file],
        input: { uploadPurpose: options?.purpose ?? "general" },
    });
    const serverData = result?.[0]?.serverData as UploadedFileData | undefined;
    if (!serverData) {
        throw new Error("Upload failed: the storage provider did not return file metadata.");
    }
    return serverData;
}
