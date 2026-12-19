import { test, expect } from "@playwright/test";

const viewports = [
  { name: "Desktop", width: 1920, height: 1080 },
  { name: "Laptop", width: 1366, height: 768 },
  { name: "Tablet", width: 768, height: 1024 },
  { name: "Mobile", width: 390, height: 844 },
  { name: "Small Mobile", width: 320, height: 720 }
];

for (const viewport of viewports) {

  test(`SCP-15 responsive - ${viewport.name}`, async ({ page }) => {

    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height
    });

    await page.goto("/?preview=admin-internships");

    await expect(page.locator(".scp-admin-shell")).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "Internship Opportunities Management"
      })
    ).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));

    expect(
      dimensions.document,
      `${viewport.name}: horizontal overflow detected`
    ).toBeLessThanOrEqual(dimensions.viewport + 1);

    await page.screenshot({
      path: `test-results/scp15-${viewport.name.replaceAll(" ", "-")}.png`,
      fullPage: true
    });
  });
}

