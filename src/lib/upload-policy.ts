const CATEGORIES = ["image", "video", "audio", "document"] as const;

export type UploadCategory = (typeof CATEGORIES)[number];

type UploadPolicyEntry = {
    maxBytes: number;
    mimes: readonly string[];
};

export const UPLOAD_POLICY: Record<UploadCategory, UploadPolicyEntry> = {
    image: {
        maxBytes: 16 * 1024 * 1024,
        mimes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
    },
    video: {
        maxBytes: 64 * 1024 * 1024,
        mimes: ["video/mp4", "video/webm", "video/ogg"],
    },
    audio: {
        maxBytes: 8 * 1024 * 1024,
        mimes: ["audio/mpeg", "audio/wav", "audio/ogg", "audio/webm", "audio/mp4"],
    },
    // Kept for classification and legacy records; document uploads are disabled.
    document: {
        maxBytes: 16 * 1024 * 1024,
        mimes: ["application/pdf"],
    },
};

export const UPLOAD_PURPOSES = ["general", "protocol-submission"] as const;
export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];

export const PROTOCOL_SUBMISSION: UploadPurpose = "protocol-submission";

export function getUploadCategory(mimeType: string): UploadCategory {
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType.startsWith("audio/")) return "audio";
    return "document";
}

export function isPublicUploadMimeType(mimeType: string): boolean {
    const category = getUploadCategory(mimeType);
    return category !== "document" && UPLOAD_POLICY[category].mimes.includes(mimeType);
}
