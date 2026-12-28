import {
  isDisposableEmailDomain,
  validateEmailAddress,
} from "@/lib/email-validation";

describe("email registration validation", () => {
  it("accepts valid personal and institutional addresses", () => {
    expect(validateEmailAddress("Researcher@university.edu").valid).toBe(true);
    expect(validateEmailAddress("person@health.gov.cm")).toEqual({
      valid: true,
      value: "person@health.gov.cm",
    });
  });

  it("rejects known disposable email providers", () => {
    expect(isDisposableEmailDomain("mailinator.com")).toBe(true);
    expect(validateEmailAddress("tester@mailinator.com")).toEqual({
      valid: false,
      message: "Temporary or disposable email addresses are not allowed.",
    });
  });

  it("rejects disposable providers on nested subdomains", () => {
    expect(isDisposableEmailDomain("inbox.mailinator.com")).toBe(true);
  });

  it("normalizes email casing and whitespace", () => {
    expect(validateEmailAddress("  Researcher@University.EDU ")).toEqual({
      valid: true,
      value: "researcher@university.edu",
    });
  });

  it("rejects malformed addresses and invalid local-part punctuation", () => {
    expect(validateEmailAddress("not-an-email").valid).toBe(false);
    expect(validateEmailAddress(".person@example.org").valid).toBe(false);
    expect(validateEmailAddress("person..name@example.org").valid).toBe(false);
  });
});
