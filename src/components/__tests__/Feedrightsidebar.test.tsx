import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import FeedRightSidebar from "@/components/feed-right-sidebar";

jest.mock("@/components/ui/card", () => ({
    Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    CardContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    CardHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    CardTitle: ({ children }: { children: React.ReactNode }) => <h3>{children}</h3>,
}));

jest.mock("@/components/recent-health-news", () => ({ __esModule: true, default: ({ isNewsManager }: { isNewsManager?: boolean }) => <div data-testid="recent-health-news">{isNewsManager ? <a href="/admin/health-news">Manage</a> : null}Recent Health News</div> }));

jest.mock("@/components/project-tracker", () => {
    function ProjectTrackerMock() {
        return <div data-testid="project-tracker" />;
    }
    ProjectTrackerMock.displayName = "ProjectTrackerMock";
    return ProjectTrackerMock;
});

jest.mock("@/lib/utils", () => ({
    cn: (...c: (string | boolean | undefined)[]) => c.filter(Boolean).join(" "),
}));

jest.mock("next/navigation", () => ({
    usePathname: () => "/feeds",
}));

jest.mock("next/link", () => {
    function LinkMock({ children, href }: React.PropsWithChildren<{ href: string }>) {
        return <a href={href}>{children}</a>;
    }
    LinkMock.displayName = "LinkMock";
    return LinkMock;
});

jest.mock("lucide-react", () => {
    const icon = (name: string) => {
        function Icon() {
            return <span data-testid={`icon-${name}`} />;
        }
        Icon.displayName = name;
        return Icon;
    };
    return {
        SearchIcon: icon("Search"),
        FileTextIcon: icon("FileText"),
        ChevronDownIcon: icon("ChevronDown"),
        Users: icon("Users"),
        FolderIcon: icon("Folder"),
        DownloadIcon: icon("Download"),
    };
});


describe("FeedRightSidebar", () => {
    it("renders the protocol tracker", () => {
        render(<FeedRightSidebar />);
        expect(screen.getByTestId("project-tracker")).toBeInTheDocument();
    });

    it("renders the Our Pages section header", () => {
        render(<FeedRightSidebar />);
        expect(screen.getByText("Our Pages")).toBeInTheDocument();
    });

    it("renders Our Pages for guests (isLoggedIn=false)", () => {
        render(<FeedRightSidebar isLoggedIn={false} />);
        expect(screen.getByText("Our Pages")).toBeInTheDocument();
        expect(screen.getByText("Track Your Protocol")).toBeInTheDocument();
    });

    it("renders Our Pages before Track Your Protocol in the DOM", () => {
        const { container } = render(<FeedRightSidebar isLoggedIn={false} />);
        const html = container.innerHTML;
        expect(html.indexOf("Our Pages")).toBeLessThan(html.indexOf("Track Your Protocol"));
    });

    it("expands Our Pages to show its items when clicked", () => {
        render(<FeedRightSidebar />);
        fireEvent.click(screen.getByText("Our Pages"));
        expect(screen.getByText("About Us")).toBeInTheDocument();
        expect(screen.getByText("Contract Rex Org")).toBeInTheDocument();
        expect(screen.getByText("Community Members")).toBeInTheDocument();
    });

    it("replaces the activity panel with Recent Health News for every visitor", () => {
        render(<FeedRightSidebar isLoggedIn={false} />);
        expect(screen.getByTestId("recent-health-news")).toBeInTheDocument();
        expect(screen.queryByText("Your Activity")).not.toBeInTheDocument();
    });

    it("shows the Manage News link only to administrators and Secretariat", () => {
        const { rerender } = render(<FeedRightSidebar isNewsManager={false} />);
        expect(screen.queryByRole("link", { name: "Manage News" })).not.toBeInTheDocument();
        rerender(<FeedRightSidebar isNewsManager />);
        expect(screen.getByRole("link", { name: "Manage" })).toHaveAttribute("href", "/admin/health-news");
    });

    it("places Recent Health News below Track Your Protocol", () => {
        const { container } = render(<FeedRightSidebar />);
        const html = container.innerHTML;
        expect(html.indexOf("Track Your Protocol")).toBeLessThan(html.indexOf("recent-health-news"));
    });
});