import type { Metadata } from "next";

const DEFAULT_SITE_URL = "https://www.cameroon-national-ethics-com.net";

export function createPublicPageMetadata(input: {
    title: string;
    description: string;
    path: string;
}): Metadata {
    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || DEFAULT_SITE_URL;
    const canonicalUrl = new URL(input.path, siteUrl).toString();
    const imageUrl = new URL(
        "/api/link-preview/thumbnail?title=" + encodeURIComponent(input.title) + "&domain=CNERSH",
        siteUrl,
    ).toString();

    return {
        title: input.title + " | CNERSH",
        description: input.description,
        alternates: { canonical: canonicalUrl },
        openGraph: {
            title: input.title,
            description: input.description,
            url: canonicalUrl,
            siteName: "Cameroon National Ethics Committee for Research in Health",
            type: "website",
            images: [{ url: imageUrl, width: 1200, height: 630, alt: input.title }],
        },
        twitter: {
            card: "summary_large_image",
            title: input.title,
            description: input.description,
            images: [imageUrl],
        },
    };
}
