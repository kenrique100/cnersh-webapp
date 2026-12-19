import { UTApi } from "uploadthing/server";
import { z } from "zod";

/** Validate storage configuration without initializing the UploadThing SDK. */
export const uploadthingEnvSchema = z.object({
    UPLOADTHING_TOKEN: z
        .string({ required_error: "UPLOADTHING_TOKEN is required" })
        .min(1, "UPLOADTHING_TOKEN is required")
        .refine((token) => token.startsWith("eyJ"), "UPLOADTHING_TOKEN must be a JWT starting with eyJ"),
});

let client: UTApi | undefined;

export function getUtapi(): UTApi {
    if (!client) {
        client = new UTApi();
    }
    return client;
}

type LazyMethod = "uploadFiles" | "deleteFiles";
function lazy<K extends LazyMethod>(method: K): UTApi[K] {
    return ((...args: unknown[]) => {
        const api = getUtapi();
        return (api[method] as (...forwarded: unknown[]) => unknown).apply(api, args);
    }) as UTApi[K];
}

export const utapi: Pick<UTApi, LazyMethod> = {
    uploadFiles: lazy("uploadFiles"),
    deleteFiles: lazy("deleteFiles"),
};

type SignedUrlResult = string | { url: string };

interface SigningApi {
    generateSignedURL?: (
        key: string,
        opts: { expiresIn: number },
    ) => Promise<SignedUrlResult>;
    generateSignedUrl?: (
        key: string,
        opts: { expiresIn: number },
    ) => Promise<SignedUrlResult>;
    getSignedUrl?: (
        key: string,
        opts: { expiresIn: number },
    ) => Promise<SignedUrlResult>;
}

function unwrapSignedUrl(result: SignedUrlResult): string | null {
    if (typeof result === "string") return result;
    if (result && typeof result === "object" && "url" in result) {
        const url = (result as { url?: unknown }).url;
        return typeof url === "string" ? url : null;
    }
    return null;
}

export async function getSignedUrl(
    storageKey: string,
    expiresInSeconds: number,
): Promise<string | null> {
    const api = getUtapi() as unknown as SigningApi;
    const opts = { expiresIn: expiresInSeconds };

    const signingMethods = [
        "generateSignedURL",
        "generateSignedUrl",
        "getSignedUrl",
    ] as const;

    for (const method of signingMethods) {
        const fn = api[method];
        if (typeof fn !== "function") continue;
        try {
            const result = await fn(storageKey, opts);
            const url = unwrapSignedUrl(result);
            if (url) return url;
        } catch (err) {
            console.error(
                `[uploadthing] failed to sign URL for key: ${storageKey} via ${method}`,
                err,
            );
            return null;
        }
    }

    console.error(
        "[uploadthing] no signing method is available in the installed SDK. " +
        "Private file access cannot be signed. Verify the `uploadthing` " +
        "version in package.json exposes a signing method.",
    );
    return null;
}