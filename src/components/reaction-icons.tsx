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
    Like: "#D9EAFE", Celebrate: "#DDF3D9", Support: "#E9DDF6",
    Love: "#FBE1DC", Insightful: "#F8EBC8", Funny: "#D8F1F4",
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
            return <svg {...common}><path d="m14 14 8-5 13 25-8 5z" fill="#F2B88C" stroke="#8D5B43" strokeWidth="2"/><path d="m35 39 8-5 8 15-8 5z" fill="#E8A97C" stroke="#8D5B43" strokeWidth="2"/><path d="m19 12 5-5 7 9-5 5zm22 21 6-6 8 8-6 6z" fill="#F7C9A5" stroke="#8D5B43" strokeWidth="1.8"/><path d="m8 6 4 5m8-9 1 7m29 2 6-4m-3 16 7 1" stroke="#4EAD70" strokeWidth="3" strokeLinecap="round"/><path d="m12 25 7-4 8 14-7 4z" fill="#7BCB91" opacity=".9"/></svg>;
        case "Support":
            return <svg {...common}><path d="M12 42c5-9 10-15 17-18 4-2 7 1 5 5l-5 7 10-8c4-3 8 1 5 5l-9 11c-4 5-9 8-16 8H12z" fill="#E9B18A" stroke="#9B684D" strokeWidth="2.2" strokeLinejoin="round"/><path d="M31 17c-5-7-15-3-13 5 1 5 9 10 13 13 4-3 12-8 13-13 2-8-8-12-13-5Z" fill="#D86B91" stroke="#A94470" strokeWidth="2"/><path d="m8 49 7-2m30-3 8 1" stroke="#F7D0B1" strokeWidth="3" strokeLinecap="round"/></svg>;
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
