import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { CommunityPostCard } from "../CommunityPostCard";
import { ReplyData, TopicUser } from "../types";

jest.mock("next/image", () => ({
    __esModule: true,
    default: (props: Record<string, unknown>) => {
        const { unoptimized, ...rest } = props as {
            unoptimized?: boolean;
        } & Record<string, unknown>;
        void unoptimized;
        // eslint-disable-next-line jsx-a11y/alt-text
        return <img {...(rest as React.ImgHTMLAttributes<HTMLImageElement>)} />;
    },
}));

jest.mock("@/components/ui/avatar", () => ({
    Avatar: ({
                 children,
                 className,
             }: {
        children?: React.ReactNode;
        className?: string;
    }) => (
        <div data-testid="avatar" className={className}>
            {children}
        </div>
    ),
    AvatarImage: ({ src, alt }: { src?: string; alt?: string }) =>
        src ? <img src={src} alt={alt} data-testid="avatar-image" /> : null,
    AvatarFallback: ({
                         children,
                         className,
                     }: {
        children?: React.ReactNode;
        className?: string;
    }) => (
        <span data-testid="avatar-fallback" className={className}>
            {children}
        </span>
    ),
}));

// The shadcn Popover is mocked to render its content inline so reaction
// buttons are queryable without simulating actual popover opening.
jest.mock("@/components/ui/popover", () => ({
    Popover: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    PopoverContent: ({ children }: { children?: React.ReactNode }) => (
        <div data-testid="popover-content">{children}</div>
    ),
    PopoverTrigger: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

jest.mock("@/components/link-preview", () => ({
    __esModule: true,
    default: ({ url }: { url: string }) => <div data-testid="link-preview">{url}</div>,
}));

jest.mock("../utils", () => ({
    getDisplayName: (user: { name?: string | null; role?: string }) => {
        if (user?.role === "admin" || user?.role === "secretariat") return "CNERSH Admin";
        return user?.name ?? "Anonymous";
    },
    formatTime: jest.fn(() => "12:00"),
    formatDate: jest.fn(() => "Jan 15, 2024"),
}));

const mockUser: TopicUser = { id: "u1", name: "Alice", image: null, role: "member" };

const createReply = (overrides: Partial<ReplyData> = {}): ReplyData => ({
    id: "r1",
    content: "Hello world",
    createdAt: new Date("2024-01-15T12:00:00Z"),
    user: mockUser,
    children: [],
    ...overrides,
});

const defaultProps = {
    reply: createReply(),
    prevReply: null as ReplyData | null,
    allReplies: [] as ReplyData[],
    currentUserId: "u1",
    isAdmin: false,
    editingReplyId: null as string | null,
    editingContent: "",
    activeMessageId: null as string | null,
    onSetEditingContent: jest.fn(),
    onEditReply: jest.fn(),
    onCancelEdit: jest.fn(),
    onMessageTap: jest.fn(),
    onUserClick: jest.fn(),
    onDeleteReply: jest.fn(),
    onReportChat: jest.fn(),
    onReplyTo: jest.fn(),
    onStartEditReply: jest.fn(),
    onVotePoll: jest.fn(),
    onReactToReply: jest.fn(),
};

describe("CommunityPostCard", () => {
    beforeEach(() => jest.clearAllMocks());

    it("renders the message content", () => {
        render(<CommunityPostCard {...defaultProps} />);
        expect(screen.getByText("Hello world")).toBeInTheDocument();
    });

    it("renders each message as its own bubble with sender name and avatar", () => {
        render(<CommunityPostCard {...defaultProps} />);
        expect(screen.getByText("Alice")).toBeInTheDocument();
        expect(screen.getByTestId("avatar-fallback")).toHaveTextContent("A");
    });

    it("shows the timestamp on the bubble", () => {
        render(<CommunityPostCard {...defaultProps} />);
        // formatTime is mocked to return "12:00"
        expect(screen.getAllByText("12:00").length).toBeGreaterThan(0);
    });

    it("shows the timestamp on every consecutive bubble from the same user", () => {
        const first = createReply({ id: "r1", content: "First" });
        const second = createReply({ id: "r2", content: "Second" });

        const { container } = render(
            <div>
                <CommunityPostCard {...defaultProps} reply={first} />
                <CommunityPostCard
                    {...defaultProps}
                    reply={second}
                    prevReply={first}
                />
            </div>
        );

        // Two separate bubbles.
        const posts = container.querySelectorAll(
            '[data-testid^="community-post-"]'
        );
        expect(posts.length).toBe(2);

        // The sender name appears on BOTH bubbles (no merging/grouping).
        expect(screen.getAllByText("Alice").length).toBe(2);

        // Each bubble shows its own time.
        expect(screen.getAllByText("12:00").length).toBe(2);
    });

    it("aligns the current user's message to the right", () => {
        const { container } = render(
            <CommunityPostCard {...defaultProps} currentUserId="u1" />
        );
        const wrapper = container.querySelector(
            '[data-testid="community-post-r1"]'
        );
        expect(wrapper?.className).toContain("justify-end");
    });

    it("aligns other users' messages to the left", () => {
        const { container } = render(
            <CommunityPostCard {...defaultProps} currentUserId="u999" />
        );
        const wrapper = container.querySelector(
            '[data-testid="community-post-r1"]'
        );
        expect(wrapper?.className).toContain("justify-start");
    });

    it("renders reply reference when parentId is set", () => {
        const parent = createReply({
            id: "parent",
            content: "Parent text",
            user: { ...mockUser, name: "Bob" },
        });
        const reply = createReply({ parentId: "parent" });
        render(
            <CommunityPostCard
                {...defaultProps}
                reply={reply}
                allReplies={[parent, reply]}
            />
        );
        expect(screen.getByText("Parent text")).toBeInTheDocument();
        expect(screen.getByText("Bob")).toBeInTheDocument();
    });

    it("enters edit mode when edit button clicked and calls onStartEditReply", () => {
        render(<CommunityPostCard {...defaultProps} />);
        fireEvent.click(screen.getByTitle("Edit message"));
        expect(defaultProps.onStartEditReply).toHaveBeenCalledWith("r1", "Hello world");
    });

    it("triggers onDeleteReply when trash icon clicked (admin)", () => {
        render(<CommunityPostCard {...defaultProps} isAdmin={true} />);
        fireEvent.click(screen.getByTitle("Delete message"));
        expect(defaultProps.onDeleteReply).toHaveBeenCalledWith("r1");
    });

    it("triggers onReportChat when flag icon clicked (other user's message)", () => {
        render(<CommunityPostCard {...defaultProps} currentUserId="u2" />);
        fireEvent.click(screen.getByTitle("Report message"));
        expect(defaultProps.onReportChat).toHaveBeenCalledWith("r1");
    });

    it("triggers onReplyTo when reply button clicked", () => {
        render(<CommunityPostCard {...defaultProps} />);
        fireEvent.click(screen.getByTitle("Reply"));
        expect(defaultProps.onReplyTo).toHaveBeenCalledWith(defaultProps.reply);
    });

    it("renders poll and calls onVotePoll on option click", () => {
        const pollReply = createReply({
            pollQuestion: "Q?",
            pollOptions: ["Yes", "No"],
            pollVotes: {},
        });
        render(<CommunityPostCard {...defaultProps} reply={pollReply} />);
        fireEvent.click(screen.getByText("Yes"));
        expect(defaultProps.onVotePoll).toHaveBeenCalledWith("r1", 0);
    });

    it("renders voice note with audio element", () => {
        const vnReply = createReply({ voiceNote: "blob:audio" });
        const { container } = render(
            <CommunityPostCard {...defaultProps} reply={vnReply} />
        );
        const audioEl = container.querySelector("audio");
        expect(audioEl).toBeInTheDocument();
        expect(audioEl).toHaveAttribute("src", "blob:audio");
    });

    it("shows the reaction picker with the six quick reactions", () => {
        render(<CommunityPostCard {...defaultProps} />);
        const popoverContents = screen.getAllByTestId("popover-content");
        expect(popoverContents.length).toBeGreaterThan(0);

        // All six quick reactions are rendered inside the popover content.
        const firstPopover = popoverContents[0];
        expect(within(firstPopover).getByText("👍")).toBeInTheDocument();
        expect(within(firstPopover).getByText("❤️")).toBeInTheDocument();
        expect(within(firstPopover).getByText("😂")).toBeInTheDocument();
        expect(within(firstPopover).getByText("😮")).toBeInTheDocument();
        expect(within(firstPopover).getByText("😢")).toBeInTheDocument();
        expect(within(firstPopover).getByText("🙏")).toBeInTheDocument();
    });

    it("triggers onReactToReply when a reaction emoji is clicked", () => {
        render(<CommunityPostCard {...defaultProps} />);
        const popoverContents = screen.getAllByTestId("popover-content");
        const thumbsUpBtn = within(popoverContents[0]).getByText("👍");
        fireEvent.click(thumbsUpBtn);
        expect(defaultProps.onReactToReply).toHaveBeenCalledWith("r1", "👍");
    });

    it("uses 😮 (U+1F62E) not 😲 for the surprised reaction", () => {
        render(<CommunityPostCard {...defaultProps} />);
        const popoverContents = screen.getAllByTestId("popover-content");
        const popover = popoverContents[0];
        expect(within(popover).getByText("😮")).toBeInTheDocument();
        // The wrong codepoint must not be present.
        expect(within(popover).queryByText("😲")).toBeNull();
    });

    it("renders the floating reaction row when reactions exist", () => {
        const reply = createReply({
            reactions: { "👍": ["u1", "u2"], "❤️": ["u1"] },
        });
        render(<CommunityPostCard {...defaultProps} reply={reply} />);
        const bar = screen.getByTestId("reaction-bar");
        expect(bar).toBeInTheDocument();
        expect(within(bar).getByText("👍")).toBeInTheDocument();
        expect(within(bar).getByText("❤️")).toBeInTheDocument();
    });

    it("does not render the floating reaction row when there are no reactions", () => {
        render(<CommunityPostCard {...defaultProps} />);
        expect(screen.queryByTestId("reaction-bar")).toBeNull();
    });

    it("anchors the floating reaction row to the right for the current user", () => {
        const reply = createReply({ reactions: { "👍": ["u1"] } });
        render(
            <CommunityPostCard
                {...defaultProps}
                reply={reply}
                currentUserId="u1"
            />
        );
        const bar = screen.getByTestId("reaction-bar");
        expect(bar.className).toContain("right-3");
        expect(bar.className).toContain("absolute");
    });

    it("anchors the floating reaction row to the left for other users", () => {
        const reply = createReply({ reactions: { "👍": ["u1"] } });
        render(
            <CommunityPostCard
                {...defaultProps}
                reply={reply}
                currentUserId="u999"
            />
        );
        const bar = screen.getByTestId("reaction-bar");
        expect(bar.className).toContain("left-3");
        expect(bar.className).toContain("absolute");
    });

    it("renders child replies recursively", () => {
        const childReply: ReplyData = createReply({
            id: "c1",
            content: "Child content",
            user: { ...mockUser, name: "Charlie" },
        });
        const parent = createReply({ children: [childReply] });
        render(
            <CommunityPostCard
                {...defaultProps}
                reply={parent}
                allReplies={[parent, childReply]}
            />
        );
        expect(screen.getByText("Child content")).toBeInTheDocument();
        expect(screen.getByText("Charlie")).toBeInTheDocument();
    });
});