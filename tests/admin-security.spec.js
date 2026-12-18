import { test, expect } from "@playwright/test";

test("SCP-15 development preview renders demo records", async ({ page }) => {

  await page.goto("/?preview=admin-internships");

  await expect(page.locator(".scp-admin-shell")).toBeVisible();

  await expect(
    page.getByText("Frontend Developer Intern")
  ).toBeVisible();

  await expect(
    page.getByText("QA Engineer Intern")
  ).toBeVisible();

  await page.screenshot({
    path: "test-results/scp15-preview.png",
    fullPage: true
  });
});

