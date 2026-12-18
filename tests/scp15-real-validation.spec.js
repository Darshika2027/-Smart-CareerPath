import { test, expect } from "@playwright/test";

test.describe("SCP-15 Real listing publication validation", () => {
  test("Real Published listing requires source URL, verification details and checked date", async ({ page }) => {
    await page.goto("/#admin-preview");
    await page.getByRole("button", { name: /Create Internship/i }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.locator('input').first().fill("Real Listing Validation Test");
    await dialog.getByLabel(/Career Category/i).selectOption("career-software");
    await dialog.getByLabel(/Listing Type/i).selectOption("Real");
    await dialog.getByLabel(/Publication Status/i).selectOption("Published");

    const skill = dialog.locator(".scp-skill-option").first();
    await skill.click();

    await dialog.getByRole("button", { name: /Create Internship/i }).click();
    await expect(dialog.getByRole("alert")).toContainText(/source URL is required/i);

    await dialog.getByLabel(/Source URL/i).fill("https://example.org/careers");
    await dialog.getByRole("button", { name: /Create Internship/i }).click();
    await expect(dialog.getByRole("alert")).toContainText(/verification details/i);

    await dialog.getByLabel(/Verification Details/i).fill("Official careers page checked by QA.");
    await dialog.getByRole("button", { name: /Create Internship/i }).click();
    await expect(dialog.getByRole("alert")).toContainText(/date the source was checked/i);

    await dialog.getByLabel(/Source Checked Date/i).fill("2026-12-18");
    await dialog.getByRole("button", { name: /Create Internship/i }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Real Listing Validation Test")).toBeVisible();
  });
});

