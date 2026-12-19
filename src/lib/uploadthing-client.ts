"use client";

import { genUploader } from "uploadthing/client";
import type { OurFileRouter } from "@/app/api/uploadthing/core";
import type { UploadPurpose } from "@/lib/upload-policy";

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
    const purpose: UploadPurpose = options?.purpose ?? "general";
    const result = await uploadFiles("upload", {
        files: [file],
        input: { uploadPurpose: purpose },
    });
    const serverData = result?.[0]?.serverData as UploadedFileData | undefined;
    if (!serverData) {
        throw new Error("Upload failed");
    }
    return serverData;
}