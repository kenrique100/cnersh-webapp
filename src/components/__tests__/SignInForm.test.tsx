import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignInForm } from "@/components/sign-in";

const mockSendVerificationOtp = jest.fn();
const mockSignInSocial = jest.fn();

jest.mock("@/lib/auth-client", () => ({
    authClient: {
        emailOtp: {
            sendVerificationOtp: (...args: unknown[]) =>
                mockSendVerificationOtp(...args),
        },
        signIn: {
            social: (...args: unknown[]) => mockSignInSocial(...args),
            emailOtp: jest.fn(),
        },
    },
}));

jest.mock("next/image", () => ({
    __esModule: true,
    default: ({
                  src,
                  alt,
                  width,
                  height,
                  priority: _priority,
                  ...rest
              }: {
        src: string;
        alt: string;
        width?: number;
        height?: number;
        priority?: boolean;
    }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            {...rest}
        />
    ),
}));

jest.mock("next/link", () => ({
    __esModule: true,
    default: ({
                  children,
                  href,
              }: {
        children: React.ReactNode;
        href: string;
    }) => <a href={href}>{children}</a>,
}));

jest.mock("next/navigation", () => ({
    useRouter: () => ({
        push: jest.fn(),
        replace: jest.fn(),
        refresh: jest.fn(),
    }),
    useSearchParams: () => new URLSearchParams(),
    usePathname: () => "/sign-in",
}));

describe("SignInForm", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("renders the CNERSH emblem", () => {
        render(<SignInForm />);
        const logo = screen.getByAltText("CNERSH emblem");
        expect(logo).toBeInTheDocument();
        expect(logo).toHaveAttribute("src", "/logo.png");
    });

    it("renders the welcome heading", () => {
        render(<SignInForm />);
        expect(screen.getByText("Welcome to CNERSH")).toBeInTheDocument();
    });

    it("renders the description text", () => {
        render(<SignInForm />);
        expect(
            screen.getByText(
                /sign in to the national health research ethics portal/i
            )
        ).toBeInTheDocument();
    });

    it("renders the email address input with the expected placeholder", () => {
        render(<SignInForm />);
        const input = screen.getByPlaceholderText("you@example.com");
        expect(input).toBeInTheDocument();
        expect(input).toHaveAttribute("type", "email");
        expect(input).toBeRequired();
    });

    it("labels the email input as Email address", () => {
        render(<SignInForm />);
        expect(screen.getByLabelText(/email address/i)).toBe(
            screen.getByPlaceholderText("you@example.com")
        );
    });

    it("renders the Continue with email submit button", () => {
        render(<SignInForm />);
        const button = screen.getByRole("button", {
            name: /continue with email/i,
        });
        expect(button).toBeInTheDocument();
        expect(button).toHaveAttribute("type", "submit");
    });

    it("renders the Continue with Google button", () => {
        render(<SignInForm />);
        const button = screen.getByRole("button", {
            name: /continue with google/i,
        });
        expect(button).toBeInTheDocument();
        expect(button).toHaveAttribute("type", "button");
    });

    it("renders a link to create an account", () => {
        render(<SignInForm />);
        const link = screen.getByRole("link", {
            name: /create an account/i,
        });
        expect(link).toHaveAttribute("href", "/sign-up");
    });

    it("sends an email OTP when the form is submitted", async () => {
        const user = userEvent.setup();
        mockSendVerificationOtp.mockResolvedValue({});
        render(<SignInForm />);

        await user.type(
            screen.getByPlaceholderText("you@example.com"),
            "user@example.com"
        );
        await user.click(
            screen.getByRole("button", { name: /continue with email/i })
        );

        await waitFor(() => {
            expect(mockSendVerificationOtp).toHaveBeenCalledWith(
                expect.objectContaining({
                    email: "user@example.com",
                    type: "sign-in",
                })
            );
        });
    });

    it("starts Google OAuth sign-in when Continue with Google is clicked", async () => {
        const user = userEvent.setup();
        mockSignInSocial.mockResolvedValue({});
        render(<SignInForm />);

        await user.click(
            screen.getByRole("button", { name: /continue with google/i })
        );

        await waitFor(() => {
            expect(mockSignInSocial).toHaveBeenCalledWith(
                expect.objectContaining({ provider: "google" })
            );
        });
    });

    it("does not call the auth client when the email input is empty", async () => {
        const user = userEvent.setup();
        render(<SignInForm />);

        await user.click(
            screen.getByRole("button", { name: /continue with email/i })
        );

        expect(mockSendVerificationOtp).not.toHaveBeenCalled();
    });
});