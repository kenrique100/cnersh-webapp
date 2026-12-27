import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import {
  ReactionIcon, REACTION_ICONS, REACTION_EMOJI, REACTION_ORDER,
  isReactionType, getReactionEmojiChar,
} from "../reaction-icons";

describe("Reaction icons", () => {
  it("renders an accessible SVG illustration for every supported reaction", () => {
    render(<div>{REACTION_ORDER.map((type) => <ReactionIcon key={type} type={type} size={28} />)}</div>);
    for (const type of REACTION_ORDER) {
      const icon = screen.getByRole("img", { name: type });
      expect(icon.tagName.toLowerCase()).toBe("svg");
      expect(icon).toHaveAttribute("width", "28");
      expect(icon.querySelector("path, circle")).toBeInTheDocument();
    }
  });

  it("uses separate, distinct illustrations for Celebrate and Support", () => {
    render(<div><ReactionIcon type="Celebrate" /><ReactionIcon type="Support" /></div>);
    const celebrate = screen.getByRole("img", { name: "Celebrate" });
    const support = screen.getByRole("img", { name: "Support" });
    expect(celebrate.querySelectorAll("path").length).toBeGreaterThan(2);
    expect(support.querySelectorAll("path").length).toBeGreaterThan(2);
    expect(celebrate).not.toEqual(support);
  });

  it("keeps every reaction mapping and accessible label", () => {
    expect(Object.keys(REACTION_ICONS)).toEqual(REACTION_ORDER);
    for (const type of REACTION_ORDER) {
      expect(REACTION_EMOJI[type]).toBeTruthy();
      expect(isReactionType(type)).toBe(true);
    }
    expect(isReactionType("unknown")).toBe(false);
  });

  it("returns the expected reaction characters", () => {
    expect(getReactionEmojiChar("Like")).toBe("👍");
    expect(getReactionEmojiChar("Celebrate")).toBe("👏");
    expect(getReactionEmojiChar("Support")).toBe("🤗");
    expect(getReactionEmojiChar("Love")).toBe("❤️");
    expect(getReactionEmojiChar("Insightful")).toBe("💡");
    expect(getReactionEmojiChar("Funny")).toBe("😆");
    expect(getReactionEmojiChar(null)).toBe("");
  });
});
