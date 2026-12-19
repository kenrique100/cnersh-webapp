import { NextRequest } from "next/server";

function escapeXml(value: string): string {
    return value.replace(/[<>&"']/g, (char) => {
        switch (char) {
            case "<": return "&lt;";
            case ">": return "&gt;";
            case "&": return "&amp;";
            case '"': return "&quot;";
            case "'": return "&apos;";
            default: return char;
        }
    });
}

export async function GET(request: NextRequest): Promise<Response> {
    const params = request.nextUrl.searchParams;
    const title = escapeXml((params.get("title") || "Shared article").slice(0, 100));
    const domain = escapeXml((params.get("domain") || "External website").slice(0, 60));
    const words = title.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (next.length > 26 && line) {
            lines.push(line);
            line = word;
        } else line = next;
    }
    if (line) lines.push(line);
    const titleLines = lines.slice(0, 3).map((item, index) =>
        `<text x="72" y="${238 + index * 54}" class="title">${item}</text>`
    ).join("");

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#082f61"/><stop offset="1" stop-color="#087e78"/></linearGradient><pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#fff" stroke-opacity=".08"/></pattern></defs>
      <rect width="1200" height="630" fill="url(#bg)"/><rect width="1200" height="630" fill="url(#grid)"/>
      <circle cx="1080" cy="100" r="260" fill="#fff" opacity=".06"/><circle cx="1120" cy="540" r="210" fill="#22c55e" opacity=".12"/>
      <rect x="72" y="76" width="10" height="72" rx="5" fill="#22c55e"/>
      <text x="108" y="124" fill="#fff" font-family="Arial,sans-serif" font-size="34" font-weight="700">CNERSH</text>
      <text x="72" y="196" fill="#a7f3d0" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="4">SHARED LINK</text>
      <g font-family="Arial,sans-serif" font-size="44" font-weight="700" fill="#fff">${titleLines}</g>
      <path d="M72 472H1128" stroke="#fff" stroke-opacity=".28" stroke-width="2"/>
      <text x="72" y="530" fill="#dbeafe" font-family="Arial,sans-serif" font-size="26">${domain}</text>
      <text x="1128" y="530" fill="#a7f3d0" font-family="Arial,sans-serif" font-size="24" text-anchor="end">CNERSH</text>
    </svg>`;
    return new Response(svg, {
        headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=86400, s-maxage=86400" },
    });
}
