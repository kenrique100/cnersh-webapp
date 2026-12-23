import React from "react";
import { render, screen } from "@testing-library/react";
import { OTPEmail } from "@/emails/otp-email";

jest.mock("@react-email/components", () => {
  const actual = jest.requireActual("@react-email/components");
  return {
    ...actual,
    Html: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    Head: () => null,
    Body: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    Tailwind: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    Preview: ({ children }: { children: React.ReactNode }) => (
        <span data-testid="email-preview">{children}</span>
    ),
  };
});

describe("OTPEmail", () => {
  it("renders the OTP and CNERSH logo", () => {
    render(<OTPEmail otpCode="482951" />);
    expect(screen.getByText("482951")).toBeInTheDocument();
    expect(
        screen.getByText(
            /Your National Ethics Committee for Health Research on Humans verification code is 482951\./i
        )
    ).toBeInTheDocument();
    expect(screen.getByAltText("CNERSH")).toBeInTheDocument();
  });

  it("keeps security codes outside optional email preferences", () => {
    render(<OTPEmail otpCode="482951" />);
    expect(screen.queryByRole("link", { name: /unsubscribe/i })).not.toBeInTheDocument();
    expect(screen.getByText(/will never ask for this code/i)).toBeInTheDocument();
  });
});