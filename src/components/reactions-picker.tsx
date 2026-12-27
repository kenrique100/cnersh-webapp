"use client";

import React, { useState, useRef, useEffect } from "react";
import { ThumbsUp } from "lucide-react";
import {
    ReactionIcon,
    REACTION_COLORS,
    REACTION_ORDER,
    REACTION_PASTEL_COLORS,
    type ReactionType,
} from "@/components/reaction-icons";
import { cn } from "@/lib/utils";

const QUICK_REACTIONS = REACTION_ORDER.map((label) => ({
    label,
    tooltip: label,
}));

export interface ReactionsPickerProps {
    postId: string;
    initialReaction?: string | null;
    initialCount?: number;
    onReact?: (postId: string, reactionType: string | null) => void | Promise<void>;
    onCountClick?: () => void;
    className?: string;
    compact?: boolean;
}

export function ReactionsPicker({
                                    postId,
                                    initialReaction,
                                    initialCount = 0,
                                    onReact,
                                    onCountClick,
                                    className,
                                    compact = false,
                                }: ReactionsPickerProps) {
    const [selectedReaction, setSelectedReaction] = useState<ReactionType | null>(
        () => (initialReaction as ReactionType) ?? null
    );
    const [count, setCount] = useState(initialCount);
    const [showQuickPicker, setShowQuickPicker] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const hoverTimerRef = useRef<number | null>(null);
    const leaveTimerRef = useRef<number | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const touchTimerRef = useRef<number | null>(null);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSelectedReaction((initialReaction as ReactionType) ?? null);
    }, [initialReaction]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCount(initialCount);
    }, [initialCount]);

    useEffect(() => {
        const handleOutsideClick = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setShowQuickPicker(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, []);

    const handleMouseEnter = () => {
        if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
        hoverTimerRef.current = window.setTimeout(() => setShowQuickPicker(true), 350);
    };

    const handleMouseLeave = () => {
        if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
        leaveTimerRef.current = window.setTimeout(() => setShowQuickPicker(false), 300);
    };

    const emitReaction = (reaction: ReactionType | null) => {
        return onReact?.(postId, reaction);
    };

    const handleQuickReact = async (label: ReactionType) => {
        if (isSubmitting) return;
        setShowQuickPicker(false);
        setIsSubmitting(true);
        const previousReaction = selectedReaction;
        const previousCount = count;
        const isSame = selectedReaction === label;

        if (isSame) {
            setSelectedReaction(null);
            setCount((c) => Math.max(0, c - 1));
            try {
                const result = emitReaction(null);
                if (result instanceof Promise) await result;
            } catch {
                setSelectedReaction(previousReaction);
                setCount(previousCount);
            } finally {
                setIsSubmitting(false);
            }
            return;
        }

        if (!selectedReaction) {
            setCount((c) => c + 1);
        }

        setSelectedReaction(label);
        try {
            const result = emitReaction(label);
            if (result instanceof Promise) await result;
        } catch {
            setSelectedReaction(previousReaction);
            setCount(previousCount);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleMainClick = async () => {
        if (showQuickPicker || isSubmitting) return;
        setIsSubmitting(true);
        const previousReaction = selectedReaction;
        const previousCount = count;

        if (selectedReaction) {
            setSelectedReaction(null);
            setCount((c) => Math.max(0, c - 1));
            try {
                const result = emitReaction(null);
                if (result instanceof Promise) await result;
            } catch {
                setSelectedReaction(previousReaction);
                setCount(previousCount);
            } finally {
                setIsSubmitting(false);
            }
            return;
        }

        setSelectedReaction("Like");
        setCount((c) => c + 1);
        try {
            const result = emitReaction("Like");
            if (result instanceof Promise) await result;
        } catch {
            setSelectedReaction(previousReaction);
            setCount(previousCount);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isActive = !!selectedReaction;

    return (
        <div
            ref={containerRef}
            className={cn("relative min-w-0 w-full", className)}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onFocusCapture={() => setShowQuickPicker(true)}
            onBlurCapture={(event) => {
                if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
                    setShowQuickPicker(false);
                }
            }}
        >
            {showQuickPicker && (
                <div
                    className="absolute bottom-full left-0 z-50 mb-3 flex items-center gap-1.5 rounded-full border border-gray-200/90 bg-white px-2.5 py-2 shadow-[0_6px_22px_rgba(0,0,0,0.16)] ring-1 ring-black/[0.03] dark:border-gray-700 dark:bg-gray-900 dark:ring-white/[0.06] animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-200"
                    onMouseEnter={() => { if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current); }}
                    onMouseLeave={handleMouseLeave}
                >
                    {QUICK_REACTIONS.map((r) => (
                        <button
                            key={r.label}
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => void handleQuickReact(r.label)}
                            className={cn("group relative flex shrink-0 items-center justify-center rounded-full transition-transform duration-150 ease-out hover:z-10 hover:-translate-y-2 hover:scale-125 focus-visible:z-10 focus-visible:-translate-y-2 focus-visible:scale-125 focus-visible:outline-none cursor-pointer", "h-10 w-10")}
                            title={r.tooltip}
                            aria-label={r.tooltip}
                        >
                            <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-white shadow-[0_1px_3px_rgba(0,0,0,0.12)] ring-1 ring-black/[0.04] dark:border-gray-800 dark:ring-white/[0.08]" style={{ backgroundColor: REACTION_PASTEL_COLORS[r.label] }}><ReactionIcon type={r.label} size={35} className="select-none" /></span>
                            <span
                                role="tooltip"
                                className="pointer-events-none absolute bottom-full left-1/2 z-[60] mb-2 w-max min-w-max -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2.5 py-1.5 text-[11px] font-semibold leading-none text-white opacity-0 shadow-lg transition-opacity duration-100 group-hover:opacity-100 group-focus-visible:opacity-100"
                                style={{ writingMode: "horizontal-tb", textOrientation: "mixed", wordBreak: "keep-all" }}
                            >
                                {r.tooltip}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            <div className="inline-flex min-w-0 items-center gap-1">
                <button
                    type="button"
                    onClick={() => void handleMainClick()}
                    onTouchStart={() => {
                        touchTimerRef.current = window.setTimeout(() => setShowQuickPicker(true), 450);
                    }}
                    onTouchEnd={() => {
                        if (touchTimerRef.current) window.clearTimeout(touchTimerRef.current);
                    }}
                    onTouchCancel={() => {
                        if (touchTimerRef.current) window.clearTimeout(touchTimerRef.current);
                    }}
                    aria-label={selectedReaction ? `Remove ${selectedReaction} reaction` : "Like"}
                    aria-pressed={isActive}
                    disabled={isSubmitting}
                    className={cn(
                        "flex min-w-0 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800",
                        isActive
                            ? "bg-transparent"
                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    )}
                    style={isActive ? { color: REACTION_COLORS[selectedReaction] } : undefined}
                >
                    {isActive ? (
                        <ReactionIcon type={selectedReaction} size={18} />
                    ) : (
                        <ThumbsUp className="h-4 w-4" />
                    )}
                    {!compact && <span>{isActive ? selectedReaction : "Like"}</span>}
                </button>
                {count > 0 && (
                    <button
                        type="button"
                        onClick={onCountClick}
                        aria-label={count + " reactions"}
                        title="View reactions"
                        className="rounded px-1 py-1 text-xs font-semibold tabular-nums text-gray-500 hover:text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                        {count}
                    </button>
                )}
            </div>
        </div>
    );
}