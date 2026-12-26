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

/** Badge background color per reaction (LinkedIn/Facebook-style circles). */
const REACTION_BADGE_COLORS: Record<ReactionType, string> = {
    Like: "#0A66C2",
    Love: "#E84B64",
    Celebrate: "#17A34A",
    Support: "#5B7083",
    Insightful: "#F5B326",
    Funny: "#0284C7",
};

/** Filled white SVG path per reaction, drawn on the circular badge. */
const REACTION_ICON_SVG: Record<ReactionType, React.ReactNode> = {
    Like: (
        <path d="M7.2 10.1 11.1 2.8c.5-.9 1.6-1.2 2.4-.7.8.5 1.1 1.5.8 2.4l-1.1 3.1h5.2c1.5 0 2.6 1.3 2.4 2.8l-1.2 9.1c-.2 1.2-1.2 2.1-2.4 2.1H7.2V10.1ZM2.5 10h3.2v11.6H2.5z" />
    ),
    Love: (
        <path d="M12 21s-8.2-4.9-9.8-10.1C.8 6.8 3.1 3.5 6.7 3.5c2.2 0 4 1.2 5.3 3 1.3-1.8 3.1-3 5.3-3 3.6 0 5.9 3.3 4.5 7.4C20.2 16.1 12 21 12 21Z" />
    ),
    Celebrate: (
        <path d="M2 22l4-12 9 9-13 3zm19-13.42l-2.14-2.14-2.06 2.07 2.14 2.14L21 8.58zM14.5 6L18 2.5 15.86.36 12.35 3.88 14.5 6zM3.88 12.35L.36 15.86 2.5 18 6 14.5 3.88 12.35zM22 9l-2 2 2 2 2-2-2-2zM14 17l-2 2 2 2 2-2-2-2zM22 17l-2 2 2 2 2-2-2-2z" />
    ),
    Support: (
        <path d="M1 11h4v11H1zm15-7.75C16.31 2.64 14.12 2 12 2S7.69 2.64 6 3.25v13.5c1.69.61 3.88 1.25 6 1.25s4.31-.64 6-1.25V3.25zM12 16c-2.29 0-4.25-.5-6-1.18V4.89c1.62-.5 3.75-1.14 6-1.14s4.38.64 6 1.14v9.93c-1.75.68-3.71 1.18-6 1.18zm7 0v-5h4v11h-4zm-1.5-7.5c-1.5 0-2.5 1-2.5 1s-1-1-2.5-1S10 10 10 10s1 1 2.5 1S15 10 15 10s-.5-1.5-2.5-1.5z" />
    ),
    Insightful: (
        <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z" />
    ),
    Funny: (
        <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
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

    const diameter = size + 8;
    return (
        <span
            role="img"
            aria-label={type}
            className={`inline-flex shrink-0 items-center justify-center leading-none rounded-full select-none shadow-sm ${className}`}
            style={{
                width: diameter,
                height: diameter,
                backgroundColor: REACTION_BADGE_COLORS[type],
                lineHeight: 1,
                ...style,
            }}
        >
            <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width={size}
                height={size}
                fill="white"
            >
                {REACTION_ICON_SVG[type]}
            </svg>
        </span>
    );
}


type SimpleIconProps = Omit<ReactionIconProps, "type">;

export function LikeIcon(props: SimpleIconProps) { return <ReactionIcon type="Like" {...props} />; }
export function CelebrateIcon(props: SimpleIconProps) { return <ReactionIcon type="Celebrate" {...props} />; }
export function SupportIcon(props: SimpleIconProps) { return <ReactionIcon type="Support" {...props} />; }
export function LoveIcon(props: SimpleIconProps) { return <ReactionIcon type="Love" {...props} />; }
export function InsightfulIcon(props: SimpleIconProps) { return <ReactionIcon type="Insightful" {...props} />; }
export function FunnyIcon(props: SimpleIconProps) { return <ReactionIcon type="Funny" {...props} />; }

export const REACTION_ICONS: Record<ReactionType, React.ComponentType<SimpleIconProps>> = {
    Like: LikeIcon,
    Celebrate: CelebrateIcon,
    Support: SupportIcon,
    Love: LoveIcon,
    Insightful: InsightfulIcon,
    Funny: FunnyIcon,
};