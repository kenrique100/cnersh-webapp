"use client";

import { useState } from "react";
import { uploadFile, type UploadedFileData } from "@/lib/uploadthing-client";

export function useUploadFile() {
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const upload = async (file: File): Promise<UploadedFileData | null> => {
        setIsUploading(true);
        setError(null);
        try {
            return await uploadFile(file);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unknown error");
            return null;
        } finally {
            setIsUploading(false);
        }
    };

    return { upload, isUploading, error };
}