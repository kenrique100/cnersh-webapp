"use client";

import React from "react";

export type ReactionType = "Like" | "Celebrate" | "Support" | "Love" | "Insightful" | "Funny";

/** Order and labels mirror the familiar six-reaction interaction. */
export const REACTION_ORDER: ReactionType[] = [
    "Like", "Celebrate", "Support", "Love", "Insightful", "Funny",
];

export const REACTION_EMOJI: Record<ReactionType, string> = {
    Like: "👍", Celebrate: "👏", Support: "🤗", Love: "❤️", Insightful: "💡", Funny: "😆",
};

export const REACTION_COLORS: Record<ReactionType, string> = {
    Like: "#1877D2", Celebrate: "#238A55", Support: "#8061B5",
    Love: "#E45A4F", Insightful: "#D99A18", Funny: "#1599B5",
};

export const REACTION_PASTEL_COLORS: Record<ReactionType, string> = {
    Like: "#4A9FE8", Celebrate: "#83C95B", Support: "#B69BCB",
    Love: "#E9785B", Insightful: "#F2C45A", Funny: "#69C7D2",
};

export function isReactionType(value: string): value is ReactionType {
    return (REACTION_ORDER as string[]).includes(value);
}

export function getReactionEmojiChar(label: string | null | undefined): string {
    return label && isReactionType(label) ? REACTION_EMOJI[label] : "";
}

export interface ReactionIconProps {
    type: ReactionType | string;
    size?: number;
    className?: string;
    style?: React.CSSProperties;
}

/**
 * Original, inline SVG reaction illustrations. The art is intentionally drawn
 * in this project rather than using platform emoji fonts, so it stays crisp
 * and visually consistent across operating systems and browsers.
 */
export function ReactionIcon({ type, size = 24, className = "", style }: ReactionIconProps) {
    const common = {
        viewBox: "0 0 64 64",
        width: size,
        height: size,
        className: `inline-block shrink-0 select-none ${className}`,
        style,
        role: "img" as const,
        "aria-label": type,
    };

    switch (type) {
        case "Like":
            return <svg {...common}><path d="M19 29 30 11c2-4 8-3 8 2l-2 10h12c5 0 8 4 7 9l-4 20c-1 4-4 6-8 6H25c-4 0-6-3-6-7V29Z" fill="#F5B98D" stroke="#9A5B3C" strokeWidth="2.4" strokeLinejoin="round"/><path d="M8 27h12v29H8z" fill="#2878C8" stroke="#14549A" strokeWidth="2.4" strokeLinejoin="round"/><path d="m30 13-2 10" stroke="#FFE0C6" strokeWidth="3" strokeLinecap="round"/></svg>;
        case "Celebrate":
            // Two clapping hands with clear motion marks, matching the green Celebrate reaction.
            return <svg {...common}>
                <g stroke="#704A35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 29 17 18c2-2 5-2 7 0l7 8-8 18-9-2-7-6c-2-2-1-5 1-7Z" fill="#F3C39D"/>
                    <path d="m17 18 6-8c2-2 5-1 6 1l3 4-8 11" fill="#FFD7B8"/>
                    <path d="m25 24 7-9c2-2 5-1 6 1l2 4-9 11" fill="#F8CBA8"/>
                    <path d="m33 30 7-8c2-2 5-1 6 1l-4 9-9 11-10 3-8-5" fill="#EBAF86"/>
                    <path d="m56 29-9-11c-2-2-5-2-7 0l-7 7 8 18 9-2 7-6c2-2 1-5-1-7Z" fill="#F3C39D"/>
                    <path d="m47 18-6-8c-2-2-5-1-6 1l-3 4 8 11" fill="#FFD7B8"/>
                    <path d="m39 24-7-9c-2-2-5-1-6 1l-2 4 9 11" fill="#F8CBA8"/>
                    <path d="m31 30-7-8c-2-2-5-1-6 1l4 9 9 11 10 3 8-5" fill="#EBAF86"/>
                </g>
                <g fill="none" stroke="#238A55" strokeWidth="3" strokeLinecap="round">
                    <path d="m7 10 5 4m10-8 1 6m24-6-1 6m11-2-5 4M4 23l6 1m44-1 6-1"/>
                </g>
            </svg>;
        case "Support":
            // Two open hands gently holding a heart: a distinct Support symbol.
            return <svg {...common}>
                <path d="M7 39c5-5 10-7 16-5l7 3 4 8-9 5c-5 2-10 1-14-2l-5-4c-2-1-1-4 1-5Z" fill="#F2C19B" stroke="#805B49" strokeWidth="2.2" strokeLinejoin="round"/>
                <path d="M57 39c-5-5-10-7-16-5l-7 3-4 8 9 5c5 2 10 1 14-2l5-4c2-1 1-4-1-5Z" fill="#F2C19B" stroke="#805B49" strokeWidth="2.2" strokeLinejoin="round"/>
                <path d="M32 42S15 31 15 20c0-9 11-12 17-3 6-9 17-6 17 3 0 11-17 22-17 22Z" fill="#E85D78" stroke="#A83D5C" strokeWidth="2.4" strokeLinejoin="round"/>
                <path d="M21 21c1-4 4-6 7-5" fill="none" stroke="#FFD3DC" strokeWidth="3" strokeLinecap="round"/>
                <path d="m12 53 8 3m32-3-8 3" stroke="#A9795D" strokeWidth="2.2" strokeLinecap="round"/>
            </svg>;
        case "Love":
            return <svg {...common}><path d="M32 54S8 39 8 22C8 8 25 5 32 18 39 5 56 8 56 22c0 17-24 32-24 32Z" fill="#F05B55" stroke="#C83F42" strokeWidth="2.5" strokeLinejoin="round"/><path d="M17 21c1-5 5-7 9-6" fill="none" stroke="#FFB1A7" strokeWidth="4" strokeLinecap="round"/><path d="m43 12 2-5m7 12 5-2" stroke="#F6A15E" strokeWidth="2.5" strokeLinecap="round"/></svg>;
        case "Insightful":
            return <svg {...common}><path d="M32 7c-12 0-20 9-20 20 0 8 4 13 10 18 2 2 3 4 3 7h14c0-3 1-5 3-7 6-5 10-10 10-18C52 16 44 7 32 7Z" fill="#FFD34F" stroke="#B77A1F" strokeWidth="2.5"/><path d="M25 52h14m-12 5h10" stroke="#8E6A37" strokeWidth="3" strokeLinecap="round"/><path d="M23 28c0-6 4-10 9-10" stroke="#FFF2B4" strokeWidth="4" strokeLinecap="round"/><path d="m32 1 0 4m22 7-4 3M10 12l4 3" stroke="#DDA52B" strokeWidth="2.5" strokeLinecap="round"/></svg>;
        case "Funny":
            return <svg {...common}><circle cx="32" cy="32" r="25" fill="#72D5DB" stroke="#258EA1" strokeWidth="2.5"/><path d="M19 26c3-4 7-4 10 0m6 0c3-4 7-4 10 0" fill="none" stroke="#27566A" strokeWidth="3.5" strokeLinecap="round"/><path d="M18 36c4 11 24 16 31 0-8 4-22 4-31 0Z" fill="#FFF" stroke="#27566A" strokeWidth="2.2" strokeLinejoin="round"/><path d="M27 41h10l-2 8h-6z" fill="#F27B86"/><path d="M14 18 9 13m41 5 5-5" stroke="#D5FFFF" strokeWidth="3" strokeLinecap="round"/></svg>;
        default:
            return <svg {...common}><circle cx="32" cy="32" r="25" fill="#D9EAFE"/><text x="32" y="43" textAnchor="middle" fontSize="34">👍</text></svg>;
    }
}

type SimpleIconProps = Omit<ReactionIconProps, "type">;
export const LikeIcon = (props: SimpleIconProps) => <ReactionIcon type="Like" {...props} />;
export const CelebrateIcon = (props: SimpleIconProps) => <ReactionIcon type="Celebrate" {...props} />;
export const SupportIcon = (props: SimpleIconProps) => <ReactionIcon type="Support" {...props} />;
export const LoveIcon = (props: SimpleIconProps) => <ReactionIcon type="Love" {...props} />;
export const InsightfulIcon = (props: SimpleIconProps) => <ReactionIcon type="Insightful" {...props} />;
export const FunnyIcon = (props: SimpleIconProps) => <ReactionIcon type="Funny" {...props} />;

export const REACTION_ICONS: Record<ReactionType, React.ComponentType<SimpleIconProps>> = {
    Like: LikeIcon, Celebrate: CelebrateIcon, Support: SupportIcon,
    Love: LoveIcon, Insightful: InsightfulIcon, Funny: FunnyIcon,
};
