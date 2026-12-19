import { test, expect } from "@playwright/test";

const viewports = [
  { name: "Desktop", width: 1920, height: 1080 },
  { name: "Laptop", width: 1366, height: 768 },
  { name: "Tablet", width: 768, height: 1024 },
  { name: "Mobile", width: 390, height: 844 },
  { name: "Small Mobile", width: 320, height: 720 },
];

test.describe("SCP-26 Access Denied UI", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/?preview=access-denied");
    await expect(
      page.getByRole("heading", { name: "Access Denied" })
    ).toBeVisible();
  });

  test("renders Access Denied content", async ({ page }) => {
    await expect(page.getByText(
      "You do not have permission to access this page."
    )).toBeVisible();

    await expect(page.getByText(
      "Administrator access is required."
    )).toBeVisible();

    await expect(
      page.getByRole("button", { name: /Back to Dashboard/i })
    ).toBeVisible();

    await expect(
      page.getByRole("button", { name: /Back to Internships/i })
    ).toBeVisible();
  });

  test("renders sidebar and header", async ({ page }) => {
    await expect(page.locator(".scp26-sidebar")).toBeVisible();
    await expect(page.locator(".scp26-header")).toBeVisible();
    await expect(page.locator(".scp26-content")).toBeVisible();
    await expect(page.locator(".scp26-card")).toBeVisible();
  });

  test("uses full available viewport height", async ({ page }) => {
    const layout = page.locator(".scp26-layout");

    const dimensions = await layout.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      viewportHeight: window.innerHeight,
      width: element.getBoundingClientRect().width,
      viewportWidth: window.innerWidth,
    }));

    expect(
      Math.abs(dimensions.height - dimensions.viewportHeight)
    ).toBeLessThanOrEqual(2);

    expect(
      Math.abs(dimensions.width - dimensions.viewportWidth)
    ).toBeLessThanOrEqual(2);
  });

  for (const viewport of viewports) {
    test(`responsive layout - ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      await page.reload();

      await expect(
        page.getByRole("heading", { name: "Access Denied" })
      ).toBeVisible();

      await expect(page.locator(".scp26-layout")).toBeVisible();
      await expect(page.locator(".scp26-card")).toBeVisible();

      const dimensions = await page.evaluate(() => ({
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));

      expect(
        dimensions.documentWidth
      ).toBeLessThanOrEqual(dimensions.viewportWidth);
    });
  }

  test("Dashboard button navigates to dashboard", async ({ page }) => {
    await page.getByRole(
      "button",
      { name: /Back to Dashboard/i }
    ).click();

    await expect(page).toHaveURL(/\/$/);
  });

  test("Internships button navigates to internship preview", async ({ page }) => {
    await page.getByRole(
      "button",
      { name: /Back to Internships/i }
    ).click();

    await expect(page).toHaveURL(/preview=internships/);
  });
});
