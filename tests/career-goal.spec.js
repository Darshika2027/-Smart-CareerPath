import { test, expect } from "@playwright/test";

test.describe("Career Goal Feature", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/career-goal");
  });

  test("displays all three career paths", async ({ page }) => {
    await expect(page.getByText("CHOOSE YOUR DIRECTION")).toBeVisible();
    await expect(page.locator(".career-card")).toHaveCount(3);

    await expect(page.getByText("Frontend Developer")).toBeVisible();
    await expect(page.getByText("UI/UX Designer")).toBeVisible();
    await expect(page.getByText("QA Engineer")).toBeVisible();
  });

  test("allows a student to select a career path in preview mode", async ({ page }) => {
    const uiuxCard = page.locator(".career-card").filter({
      hasText: "UI/UX Designer",
    });

    await uiuxCard.getByRole("button", { name: /Choose this path/ }).click();

    await expect(
      uiuxCard.getByRole("button", { name: /Selected/ })
    ).toBeVisible();
  });

  test("keeps save button disabled in preview mode", async ({ page }) => {
    await expect(
      page.getByText("Preview mode: Log in to save your career goal.")
    ).toBeVisible();

    await expect(
      page.getByRole("button", { name: /Save my career goal/ })
    ).toBeDisabled();
  });
    test("keeps all career paths visible after page reload", async ({ page }) => {
    await page.reload();

    await expect(page.locator(".career-card")).toHaveCount(3);
    await expect(page.getByText("Frontend Developer")).toBeVisible();
    await expect(page.getByText("UI/UX Designer")).toBeVisible();
    await expect(page.getByText("QA Engineer")).toBeVisible();
  });
});
