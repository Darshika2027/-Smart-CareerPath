import { test, expect } from "@playwright/test";

test.describe("SCP-15 Internship Management UI", () => {

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/#admin-preview");
    await expect(page.locator("body")).toContainText(/internship/i, {
      timeout: 20000
    });
  });

  test("SCP15-UI-01 - Internship Management page loads", async ({ page }) => {
    await expect(page.locator("body")).toContainText(/internship/i);
  });

  test("SCP15-UI-02 - Analytics tab is available and opens", async ({ page }) => {
    const analyticsTab = page.getByRole("tab", { name: /analytics/i });

    await expect(analyticsTab).toBeVisible();
    await analyticsTab.click();

    await expect(page.getByText(/analytics overview/i)).toBeVisible();
  });

  test("SCP15-UI-03 - Internship search field accepts input", async ({ page }) => {
    const search = page.getByRole("textbox", {
      name: "Search internships"
    });

    await expect(search).toBeVisible();
    await search.fill("Software Engineer");

    await expect(search).toHaveValue("Software Engineer");
  });

  test("SCP15-UI-04 - Dashboard content remains visible on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await expect(page.locator("body")).toContainText(/internship/i);

    await expect(page.locator("body")).toBeVisible();
  });

  test("SCP15-UI-05 - Dashboard content remains visible on tablet", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });

    await expect(page.locator("body")).toContainText(/internship/i);

    await expect(page.locator("body")).toBeVisible();
  });

  test("SCP15-UI-06 - Dashboard content remains visible on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });

    await expect(page.locator("body")).toContainText(/internship/i);

    await expect(page.locator("body")).toBeVisible();
  });

});
