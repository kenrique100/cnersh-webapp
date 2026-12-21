import { NextRequest, NextResponse } from "next/server";
import { withRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { assertSafeUrl, fetchSafeUrl } from "@/lib/ssrf-guard";
import { parseHtmlMetadata } from "@/lib/extract-metadata";
import { getCachedPreview, setCachedPreview, type CachedPreview } from "@/lib/cache";
import { sanitizeText } from "@/lib/sanitize";

export const runtime = "nodejs";
export const maxDuration = 10;

const MAX_REDIRECTS = 5;
const MAX_BYTES = 100 * 1024;
const FETCH_TIMEOUT_MS = 6000;
const USER_AGENT =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function fallback(domain: string, title = domain): CachedPreview {
    const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
    const thumbnail = `/api/link-preview/thumbnail?title=${encodeURIComponent(title)}&domain=${encodeURIComponent(domain)}`;
    return { title, description: "", image: thumbnail, favicon, domain };
}

const OWN_PAGE_METADATA: Record<string, { title: string; description: string }> = {
    "/pages": {
        title: "CNERSH Public Information",
        description: "Official information, resources and public pages from the Cameroon National Ethics Committee for Research in Health.",
    },
    "/pages/about": {
        title: "About CNERSH",
        description: "Learn about CNERSH, its mission, values and role in protecting research participants and promoting ethical health research in Cameroon.",
    },
    "/pages/accessibility": {
        title: "CNERSH Accessibility",
        description: "Accessibility information and inclusive access commitments for the CNERSH platform.",
    },
    "/pages/article": {
        title: "CNERSH Privacy Information",
        description: "Information about privacy, responsible data use and safeguards for people using the CNERSH platform.",
    },
    "/pages/contract-rex": {
        title: "Contract Rex Org",
        description: "Information about Contract Rex Org and its relationship to the CNERSH platform.",
    },
    "/pages/privacy-terms": {
        title: "CNERSH Privacy and Terms",
        description: "Read the privacy information and terms governing use of the CNERSH platform.",
    },
    "/pages/support": {
        title: "Contact CNERSH Support",
        description: "Get support with CNERSH account access, research ethics enquiries and application assistance.",
    },
};

function ownPagePreview(url: URL): CachedPreview | null {
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const metadata = OWN_PAGE_METADATA[pathname];
    if (!metadata) return null;
    const image = new URL(
        "/api/link-preview/thumbnail?title=" + encodeURIComponent(metadata.title) + "&domain=CNERSH",
        url.origin,
    ).toString();
    return {
        title: metadata.title,
        description: metadata.description,
        image,
        favicon: new URL("/favicon.ico", url.origin).toString(),
        domain: url.hostname.replace(/^www\./, ""),
    };
}

async function safeFetchHtml(startUrl: string): Promise<{ html: string; finalUrl: string } | null> {
    let currentUrl = startUrl;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const response = await fetchSafeUrl(currentUrl, {
            timeoutMs: FETCH_TIMEOUT_MS,
            maxBytes: MAX_BYTES,
            headers: {
                "User-Agent": USER_AGENT,
                Accept: "text/html,application/xhtml+xml",
                "Accept-Language": "en-US,en;q=0.9",
            },
        });
        if ([301, 302, 303, 307, 308].includes(response.status)) {
            const location = response.headers.get("location");
            if (!location) return null;
            currentUrl = new URL(location, currentUrl).href;
            continue;
        }
        if (response.status < 200 || response.status >= 300) return null;
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("text/html")) return null;
        return { html: new TextDecoder().decode(response.body), finalUrl: currentUrl };
    }
    return null;
}

async function handler(req: NextRequest): Promise<NextResponse> {
    const url = req.nextUrl.searchParams.get("url");
    if (!url) return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });

    let parsedUrl: URL;
    try {
        parsedUrl = new URL(url);
    } catch {
        return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }
    if (
        (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") ||
        parsedUrl.username ||
        parsedUrl.password
    ) {
        return NextResponse.json({ error: "URL not allowed" }, { status: 400 });
    }
    const domain = parsedUrl.hostname.replace(/^www\./, "");
    let configuredHost = req.nextUrl.hostname;
    try {
        if (process.env.NEXT_PUBLIC_APP_URL) {
            configuredHost = new URL(process.env.NEXT_PUBLIC_APP_URL).hostname;
        }
    } catch {
        // Fall back to the request host when the optional public URL is malformed.
    }
    const ownHost = (host: string) => host.replace(/^www\./, "").toLowerCase();
    const ownPreview =
        ownHost(parsedUrl.hostname) === ownHost(configuredHost)
            ? ownPagePreview(parsedUrl)
            : null;

    if (!ownPreview) {
        try {
            await assertSafeUrl(url);
        } catch {
            return NextResponse.json({ error: "URL not allowed" }, { status: 400 });
        }
    }

    const cached = await getCachedPreview(url);
    if (cached) {
        return NextResponse.json(cached, {
            status: 200,
            headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400", "X-Cache": "HIT" },
        });
    }

    if (ownPreview) {
        await setCachedPreview(url, ownPreview);
        return NextResponse.json(ownPreview, {
            status: 200,
            headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400", "X-Cache": "MISS" },
        });
    }

    let result: CachedPreview;
    try {
        const fetched = await safeFetchHtml(url);
        if (!fetched) {
            result = fallback(domain);
        } else {
            const meta = parseHtmlMetadata(fetched.html, fetched.finalUrl);
            const title = sanitizeText(meta.title) || domain;
            const generated = fallback(domain, title);
            result = {
                title,
                description: sanitizeText(meta.description),
                image: meta.image || generated.image,
                favicon: meta.favicon || generated.favicon,
                domain,
            };
        }
    } catch {
        result = fallback(domain);
    }

    await setCachedPreview(url, result);
    return NextResponse.json(result, {
        status: 200,
        headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400", "X-Cache": "MISS" },
    });
}

export const GET = withRateLimit(handler, RATE_LIMITS.linkPreview, { keyPrefix: "link-preview" });