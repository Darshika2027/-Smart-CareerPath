import { test, expect } from "@playwright/test";

const URL = "http://127.0.0.1:5173/?preview=admin-internships#admin-preview";

test.describe("SCP-15 safe frontend checks", () => {
  test("admin preview loads without page crash", async ({ page }) => {
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));

    await page.goto(URL, { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).not.toBeEmpty();
    await expect(page.locator("body")).toContainText(/Internship/i, { timeout: 20000 });

    expect(errors).toEqual([]);
  });

  test("internship management interface is visible", async ({ page }) => {
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /Internship Opportunities Management/i })).toBeVisible({ timeout: 20000 });
  });

  test("search input accepts text", async ({ page }) => {
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    const search = page.getByPlaceholder("Search by title, organization, or keyword...");
    await expect(search).toBeVisible({ timeout: 15000 });
    await search.fill("QA");
    await expect(search).toHaveValue("QA");
    await search.clear();
  });

  test("status and listing type filters are available", async ({ page }) => {
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    const status = page.getByLabel("Filter by status");
    const type = page.getByLabel("Filter by listing type");

    await expect(status).toBeVisible({ timeout: 15000 });
    await expect(type).toBeVisible();
    await expect(status.locator("option")).toHaveCount(4);
    await expect(type.locator("option")).toHaveCount(4);
  });

  test("analytics tab opens", async ({ page }) => {
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    const analytics = page.getByRole("tab", { name: /Analytics/i });
    await expect(analytics).toBeVisible({ timeout: 15000 });
    await analytics.click();
    await expect(analytics).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Analytics Overview" })).toBeVisible();
  });

  test("create form opens without saving", async ({ page }) => {
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    const create = page.getByRole("button", { name: /Create Internship/i }).first();
    await expect(create).toBeVisible({ timeout: 15000 });
    await create.click();
    await expect(page.getByRole("dialog").first()).toBeVisible();
    await expect(page.getByLabel(/Internship Title/i)).toBeVisible();
  });

  test("mobile viewport has no horizontal page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);

    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth
    }));

    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 2);
  });
});
