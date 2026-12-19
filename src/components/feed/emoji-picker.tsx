"use client";

import React from "react";

/**
 * EmojiPicker — extracted from feed-client.tsx.
 *
 * NOTE: every entry in `EMOJI_LIST` must be unique — the grid uses the emoji
 * character as the React `key`, and duplicate keys trigger a runtime warning.
 */
const EMOJI_LIST = [
    "😀", "😂", "😍", "🤔", "👍", "👎", "🎉", "🔥",
    "❤️", "💯", "🙏", "👏", "🤝", "💪", "✅", "⭐",
    "🚀", "💡", "📌", "🎯", "👀", "✨", "⚡", "🌟",
    "😁", "😅", "🤣", "😊", "😎", "😢", "😭", "😡",
    "😱", "🥶", "🥵", "😴", "🤯", "🥳", "😇", "🤗",
    "👋", "👌", "✌️", "🤟", "🙌", "🤲", "🫶",
    "💃", "🕺", "👨‍💻", "👩‍💻", "🧠", "🫡",
    "💖", "💘", "💔", "❣️", "💕", "💞", "💓",
    "📢", "📣", "📷", "🎥", "🎵", "🎶", "🛠️", "⚙️",
    "🔒", "🔑", "💻", "📱", "🖥️", "🧾", "📊", "📈",
    "🌍", "🌈", "☀️", "🌙", "🌊", "🌴", "🍀",
    "🌸", "🌺", "🌻",
    "🍕", "🍔", "🍟", "🍿", "🍩", "🍎", "🍉", "🍻",
    "☕", "🍷",
    "❗", "❓", "⭕", "❌", "✔️", "➕", "➖", "➰",
];

interface EmojiPickerProps {
    onSelect: (emoji: string) => void;
    columns?: number;
}

export default function EmojiPicker({ onSelect, columns = 8 }: EmojiPickerProps) {
    return (
        <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
            {EMOJI_LIST.map((emoji) => (
                <button
                    key={emoji}
                    type="button"
                    onClick={() => onSelect(emoji)}
                    className="text-lg hover:bg-gray-100 dark:hover:bg-gray-800 rounded p-1 cursor-pointer"
                >
                    {emoji}
                </button>
            ))}
        </div>
    );
}