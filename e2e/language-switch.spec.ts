import { test, expect } from "@playwright/test";

test.describe("language switch", () => {
    test("sets html lang, persists across reload and navigation", async ({ page }) => {
        await page.goto("/");
        await expect(page.locator("html")).toHaveAttribute("lang", "en");

        await page.getByRole("button", { name: "Switch to French" }).click();
        await page.waitForLoadState("networkidle");
        await expect(page.locator("html")).toHaveAttribute("lang", "fr");

        await page.reload();
        await expect(page.locator("html")).toHaveAttribute("lang", "fr");

        await page.goto("/protocols");
        await expect(page.locator("html")).toHaveAttribute("lang", "fr");

        await page.getByRole("button", { name: "Switch to English" }).click();
        await page.waitForLoadState("networkidle");
        await expect(page.locator("html")).toHaveAttribute("lang", "en");
    });

    test("mobile sheet renders without horizontal overflow at 320px", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto("/");
        await page.getByRole("button", { name: /open.*menu|menu/i }).first().click();

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
    });
});