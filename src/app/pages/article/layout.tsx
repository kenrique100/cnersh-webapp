import type { Metadata } from "next";
import { createPublicPageMetadata } from "@/lib/page-metadata";

export const metadata: Metadata = createPublicPageMetadata({
    title: "Privacy Information",
    description: "Information about privacy, responsible data use and safeguards for people using the CNERSH platform.",
    path: "/pages/article",
});

export default function ArticleLayout({ children }: { children: React.ReactNode }) {
    return children;
}
