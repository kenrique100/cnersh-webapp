"use client";

import React from "react";

export type ReactionType =
    | "Like"
    | "Celebrate"
    | "Support"
    | "Love"
    | "Insightful"
    | "Funny";

/** WhatsApp-style order: most-used reactions first. */
export const REACTION_ORDER: ReactionType[] = [
    "Like",
    "Love",
    "Funny",
    "Celebrate",
    "Insightful",
    "Support",
];

/** The single source of truth for how each reaction renders. */
export const REACTION_EMOJI: Record<ReactionType, string> = {
    Like: "👍",
    Love: "❤️",
    Funny: "😂",
    Celebrate: "🎉",
    Insightful: "💡",
    Support: "🙏",
};

/** Kept for backwards compatibility — no longer used for icon fills. */
export const REACTION_COLORS: Record<ReactionType, string> = {
    Like: "#0A66C2",
    Celebrate: "#17A34A",
    Support: "#5B7083",
    Love: "#F56B62",
    Insightful: "#F5B326",
    Funny: "#0284C7",
};

export const REACTION_PASTEL_COLORS: Record<ReactionType, string> = {
    Like: "#D0E4FF",
    Celebrate: "#C8F7D5",
    Support: "#D3DCE6",
    Love: "#FFD1CD",
    Insightful: "#FDE7B6",
    Funny: "#E0F2FE",
};

/** Filled SVG paths per reaction. Celebrate and Support use multiple
 *  elements so they render as distinct, richer illustrations. */
const REACTION_ICON_SVG: Record<ReactionType, React.ReactNode> = {
    Like: (
        <>
            <path d="M7.2 10.1 11.1 2.8c.5-.9 1.6-1.2 2.4-.7.8.5 1.1 1.5.8 2.4l-1.1 3.1h5.2c1.5 0 2.6 1.3 2.4 2.8l-1.2 9.1c-.2 1.2-1.2 2.1-2.4 2.1H7.2V10.1ZM2.5 10h3.2v11.6H2.5z" />
        </>
    ),
    Love: (
        <>
            <path d="M12 21s-8.2-4.9-9.8-10.1C.8 6.8 3.1 3.5 6.7 3.5c2.2 0 4 1.2 5.3 3 1.3-1.8 3.1-3 5.3-3 3.6 0 5.9 3.3 4.5 7.4C20.2 16.1 12 21 12 21Z" />
        </>
    ),
    Funny: (
        <>
            <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
        </>
    ),
    Celebrate: (
        <>
            <path d="M2 22l4-12 9 9-13 3z" />
            <path d="M14.5 5.5 18 2.5l1.5 2.5-3.5 2z" />
            <path d="M19 8l2.5-1.5L23 9.5l-2.5 1.5z" />
            <path d="M15 11l2-1" />
            <circle cx="19" cy="14" r="1" />
            <circle cx="15" cy="17" r="1" />
        </>
    ),
    Insightful: (
        <>
            <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z" />
        </>
    ),
    Support: (
        <>
            <path d="M12 21s-8.2-4.9-9.8-10.1C.8 6.8 3.1 3.5 6.7 3.5c2.2 0 4 1.2 5.3 3 1.3-1.8 3.1-3 5.3-3 3.6 0 5.9 3.3 4.5 7.4C20.2 16.1 12 21 12 21Z" />
            <path d="M2 22h3l2-1.5-1-2L4 20H2z" />
            <path d="M22 22h-3l-2-1.5 1-2L20 20h2z" />
        </>
    ),
};

export function isReactionType(value: string): value is ReactionType {
    return (REACTION_ORDER as string[]).includes(value);
}

/** Convenience: get the emoji character for a label, or "" if unknown. */
export function getReactionEmojiChar(label: string | null | undefined): string {
    if (!label) return "";
    return isReactionType(label) ? REACTION_EMOJI[label] : "";
}

export interface ReactionIconProps {
    type: ReactionType | string;
    /** Font size in pixels. Default 24. */
    size?: number;
    className?: string;
    style?: React.CSSProperties;
}

/**
 * Renders a reaction as an accessible SVG. Unknown types fall back to
 * a plain 👍 emoji span.
 */
export function ReactionIcon({
                                 type,
                                 size = 24,
                                 className = "",
                                 style,
                             }: ReactionIconProps) {
    if (!isReactionType(type)) {
        return (
            <span
                role="img"
                aria-label={String(type)}
                className={`inline-flex shrink-0 items-center justify-center leading-none select-none ${className}`}
                style={{ fontSize: size, lineHeight: 1, ...style }}
            >
                👍
            </span>
        );
    }

    return (
        <svg
            role="img"
            aria-label={type}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="currentColor"
            className={className}
            style={style}
        >
            {REACTION_ICON_SVG[type]}
        </svg>
    );
}


type SimpleIconProps = Omit<ReactionIconProps, "type">;

export function LikeIcon(props: SimpleIconProps) { return <ReactionIcon type="Like" {...props} />; }
export function LoveIcon(props: SimpleIconProps) { return <ReactionIcon type="Love" {...props} />; }
export function FunnyIcon(props: SimpleIconProps) { return <ReactionIcon type="Funny" {...props} />; }
export function CelebrateIcon(props: SimpleIconProps) { return <ReactionIcon type="Celebrate" {...props} />; }
export function InsightfulIcon(props: SimpleIconProps) { return <ReactionIcon type="Insightful" {...props} />; }
export function SupportIcon(props: SimpleIconProps) { return <ReactionIcon type="Support" {...props} />; }

/** Keys MUST match REACTION_ORDER — tests assert Object.keys(...) equality. */
export const REACTION_ICONS: Record<ReactionType, React.ComponentType<SimpleIconProps>> = {
    Like: LikeIcon,
    Love: LoveIcon,
    Funny: FunnyIcon,
    Celebrate: CelebrateIcon,
    Insightful: InsightfulIcon,
    Support: SupportIcon,
};