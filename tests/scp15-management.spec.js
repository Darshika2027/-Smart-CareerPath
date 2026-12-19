import { test, expect } from "@playwright/test";

test.describe("SCP-15 Internship Management", () => {

  test.beforeEach(async ({ page }) => {
    await page.goto("/?preview=admin-internships");
    await expect(page.locator(".scp-admin-shell")).toBeVisible();
  });

  test("Admin management page loads", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: "Internship Opportunities Management"
      })
    ).toBeVisible();

    await expect(
      page.getByRole("button", { name: /Create Internship/i })
    ).toBeVisible();

    await expect(
      page.getByRole("tab", { name: /Internship Records/i })
    ).toBeVisible();

    await page.screenshot({
      path: "test-results/scp15-management.png",
      fullPage: true
    });
  });

  test("Internship records are displayed in preview mode", async ({ page }) => {
    await expect(page.getByText("Frontend Developer Intern")).toBeVisible();
    await expect(page.getByText("QA Engineer Intern")).toBeVisible();
  });

  test("Search filters internship records", async ({ page }) => {
    const search = page.getByPlaceholder(
      "Search by title, organization, or keyword..."
    );

    await search.fill("QA Engineer");

    await expect(page.getByText("QA Engineer Intern")).toBeVisible();
    await expect(page.getByText("Frontend Developer Intern")).toHaveCount(0);
  });

  test("Analytics tab opens", async ({ page }) => {
    await page.getByRole("tab", { name: /Analytics/i }).click();

    await expect(
      page.getByRole("heading", { name: "Analytics Overview" })
    ).toBeVisible();
  });

  test("Create internship form opens", async ({ page }) => {
    await page.getByRole("button", {
      name: /Create Internship/i
    }).click();

    await expect(page.getByRole("dialog")).toBeVisible();

    await page.screenshot({
      path: "test-results/scp15-create-form.png",
      fullPage: true
    });
  });

});

