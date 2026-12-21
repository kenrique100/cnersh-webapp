import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import FeedRightSidebar from "@/components/feed-right-sidebar";

const mockUsePathname = jest.fn(() => "/feeds");

jest.mock("next/navigation", () => ({
    usePathname: () => mockUsePathname(),
}));

jest.mock("lucide-react", () => {
    const icon = (name: string) => {
        function Icon({ className }: { className?: string }) {
            return <span data-testid={`icon-${name}`} className={className} />;
        }
        Icon.displayName = name;
        return Icon;
    };
    const cache = new Map<string, ReturnType<typeof icon>>();
    return new Proxy({} as Record<string, ReturnType<typeof icon>>, {
        get(_target, prop: string) {
            if (prop === "__esModule") return true;
            if (typeof prop !== "string") return undefined;
            if (!cache.has(prop)) {
                const label = prop.endsWith("Icon") ? prop.slice(0, -4) : prop;
                cache.set(prop, icon(label));
            }
            return cache.get(prop);
        },
    });
});

jest.mock("@/components/ui/card", () => ({
    Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    CardContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    CardHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    CardTitle: ({ children }: { children: React.ReactNode }) => <h3>{children}</h3>,
}));

jest.mock("@/components/project-tracker", () => ({
    __esModule: true,
    default: () => <div data-testid="project-tracker" />,
}));

jest.mock("@/components/recent-health-news", () => ({
    __esModule: true,
    default: () => <div data-testid="recent-health-news">Recent Health News</div>,
}));

jest.mock("@/lib/utils", () => ({
    cn: (...classes: (string | boolean | undefined)[]) =>
        classes.filter(Boolean).join(" "),
}));

describe("FeedRightSidebar", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockUsePathname.mockReturnValue("/feeds");
    });

    it("renders the Our Pages toggle button", () => {
        render(<FeedRightSidebar />);
        expect(screen.getByRole("button", { name: "Our Pages" })).toBeInTheDocument();
    });

    it("renders all the Our Pages links", () => {
        render(<FeedRightSidebar />);
        expect(screen.getByRole("link", { name: "About Us" })).toHaveAttribute(
            "href",
            "/pages/about",
        );
        expect(screen.getByRole("link", { name: "Contract Rex Org" })).toHaveAttribute(
            "href",
            "/pages/contract-rex",
        );
        expect(screen.getByRole("link", { name: "Article" })).toHaveAttribute(
            "href",
            "/pages/article",
        );
        const membersLink = screen.getByRole("link", { name: "Community Members" });
        expect(membersLink).toHaveAttribute("href", "/membership.pdf");
        expect(membersLink).toHaveAttribute("target", "_blank");
        expect(membersLink).toHaveAttribute("rel", "noopener noreferrer");
    });

    it("renders the Track Your Protocol section with the ProjectTracker", () => {
        render(<FeedRightSidebar />);
        expect(
            screen.getByRole("heading", { name: /Track Your Protocol/i }),
        ).toBeInTheDocument();
        expect(screen.getByTestId("project-tracker")).toBeInTheDocument();
    });

    it("renders the RecentHealthNews widget", () => {
        render(<FeedRightSidebar />);
        expect(screen.getByTestId("recent-health-news")).toBeInTheDocument();
    });

    it("starts with the Our Pages section collapsed", () => {
        render(<FeedRightSidebar />);
        expect(screen.getByRole("button", { name: "Our Pages" })).toHaveAttribute(
            "aria-expanded",
            "false",
        );
    });

    it("expands the Our Pages section on click", () => {
        render(<FeedRightSidebar />);
        const toggle = screen.getByRole("button", { name: "Our Pages" });
        fireEvent.click(toggle);
        expect(toggle).toHaveAttribute("aria-expanded", "true");
    });

    it("collapses the Our Pages section on a second click", () => {
        render(<FeedRightSidebar />);
        const toggle = screen.getByRole("button", { name: "Our Pages" });
        fireEvent.click(toggle);
        fireEvent.click(toggle);
        expect(toggle).toHaveAttribute("aria-expanded", "false");
    });

    it("auto-expands Our Pages when on a /pages/* route", () => {
        mockUsePathname.mockReturnValue("/pages/about");
        render(<FeedRightSidebar />);
        expect(screen.getByRole("button", { name: "Our Pages" })).toHaveAttribute(
            "aria-expanded",
            "true",
        );
    });

    it("does not render a Manage link even when isNewsManager is true", () => {
        render(<FeedRightSidebar isNewsManager />);
        expect(screen.queryByRole("link", { name: "Manage" })).not.toBeInTheDocument();
    });
});