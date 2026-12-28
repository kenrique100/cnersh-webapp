import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import TwoFactorVerification from "@/components/two-factor-verification";

const mockReplace = jest.fn();
const mockRefresh = jest.fn();
const mockSendOtp = jest.fn();
const mockVerifyOtp = jest.fn();
const mockMarkVerified = jest.fn();
const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, refresh: mockRefresh }),
  useSearchParams: () => ({ get: (key: string) => key === "next" ? "/" : null }),
}));
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => {
    const { priority: _priority, ...rest } = props;
    return <img {...rest} />;
  },
}));
jest.mock("@/lib/auth-client", () => ({
  authClient: { twoFactor: { sendOtp: (...args: unknown[]) => mockSendOtp(...args), verifyOtp: (...args: unknown[]) => mockVerifyOtp(...args) } },
}));
jest.mock("@/app/actions/auth-security", () => ({
  markLoginOtpVerified: (...args: unknown[]) => mockMarkVerified(...args),
}));
jest.mock("sonner", () => ({
  toast: { success: (...args: unknown[]) => mockToastSuccess(...args), error: (...args: unknown[]) => mockToastError(...args) },
}));

describe("TwoFactorVerification", () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
    mockSendOtp.mockResolvedValue({});
    mockVerifyOtp.mockResolvedValue({});
    mockMarkVerified.mockResolvedValue({ success: true, dashboardPath: "/feeds" });
  });

  it("automatically sends an OTP when the challenge page mounts", async () => {
    render(<TwoFactorVerification />);
    await waitFor(() => expect(mockSendOtp).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole("button", { name: "Resend Code" })).toBeDisabled());
    expect(screen.getByText("Two-step verification")).toBeInTheDocument();
    expect(screen.queryByText(/Your device may offer to fill the code automatically/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /send verification code/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resend Code" })).toBeDisabled();
  });

  it("shows an existing server resend cooldown without presenting it as a failed sign-in", async () => {
    mockSendOtp.mockResolvedValueOnce({
      error: { message: "A verification code was recently sent. Please wait 1 minute before requesting another." },
    });
    render(<TwoFactorVerification />);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/code was sent recently/i));
    expect(screen.getByRole("button", { name: "Resend Code" })).toBeDisabled();
    expect(mockToastError).not.toHaveBeenCalled();
    expect(window.localStorage.getItem("cnersh-otp-cooldown-until")).not.toBeNull();
  });

  it("pastes and automatically verifies all six digits, then returns to the requested page", async () => {
    render(<TwoFactorVerification />);
    await waitFor(() => expect(mockSendOtp).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByLabelText("Verification digit 1 of 6")).toBeEnabled());
    expect(screen.getByRole("group", { name: "Six-digit verification code" }).querySelectorAll("input")).toHaveLength(6);
    fireEvent.change(screen.getByLabelText("Verification digit 1 of 6"), { target: { value: "123456" } });
    await waitFor(() => expect(mockVerifyOtp).toHaveBeenCalledWith({ code: "123456", trustDevice: false }));
    expect(mockMarkVerified).toHaveBeenCalledWith("123456");
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
    expect(window.localStorage.getItem("cnersh-otp-cooldown-until")).toBeNull();
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("restores the five-hour resend cooldown after a page reload", () => {
    window.localStorage.setItem("cnersh-otp-cooldown-until", String(Date.now() + 4 * 60 * 60 * 1000));
    render(<TwoFactorVerification />);
    expect(mockSendOtp).not.toHaveBeenCalled();
    expect(window.localStorage.getItem("cnersh-otp-cooldown-until")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Resend Code" })).toBeDisabled();
    expect(screen.getByText(/2\d{2}:\d{2}/)).toBeInTheDocument();
  });

  it("locks verification after the server reports too many attempts", async () => {
    mockVerifyOtp.mockResolvedValueOnce({ error: { message: "Too many verification attempts. The security lockout lasts five hours." } });
    render(<TwoFactorVerification />);
    await waitFor(() => expect(mockSendOtp).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByLabelText("Verification digit 1 of 6"), { target: { value: "123456" } });
    await waitFor(() => expect(screen.getByText(/Verification is temporarily locked/)).toBeInTheDocument());
    expect(screen.getByLabelText("Verification digit 1 of 6")).toBeDisabled();
  });

  it("starts the one-minute resend cooldown after the initial email is sent", async () => {
    render(<TwoFactorVerification />);
    await waitFor(
        () => expect(screen.getByText(/00:5[0-9]/)).toBeInTheDocument(),
        { timeout: 3000 }
    );
    expect(screen.getByRole("button", { name: "Resend Code" })).toBeDisabled();
  });
});