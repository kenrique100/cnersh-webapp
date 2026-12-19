/**
 * @jest-environment node
 */

jest.mock("next/headers", () => ({
    cookies: jest.fn(),
}));

import { cookies } from "next/headers";
import { getLocaleFromCookie, LOCALE_COOKIE } from "@/lib/locale";

const mockedCookies = cookies as jest.MockedFunction<typeof cookies>;

function storeWith(value: string | undefined) {
    return {
        get: (name: string) => (name === LOCALE_COOKIE && value !== undefined ? { value } : undefined),
    } as never;
}

describe("getLocaleFromCookie", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("defaults to en when no cookie is set", async () => {
        mockedCookies.mockResolvedValue(storeWith(undefined));
        expect(await getLocaleFromCookie()).toBe("en");
    });

    it("returns en when the cookie is en", async () => {
        mockedCookies.mockResolvedValue(storeWith("en"));
        expect(await getLocaleFromCookie()).toBe("en");
    });

    it("returns fr when the cookie is fr", async () => {
        mockedCookies.mockResolvedValue(storeWith("fr"));
        expect(await getLocaleFromCookie()).toBe("fr");
    });

    it("falls back to en for an unknown cookie value", async () => {
        mockedCookies.mockResolvedValue(storeWith("de"));
        expect(await getLocaleFromCookie()).toBe("en");
    });

    it("falls back to en for a malformed cookie value", async () => {
        mockedCookies.mockResolvedValue(storeWith(""));
        expect(await getLocaleFromCookie()).toBe("en");
    });
});