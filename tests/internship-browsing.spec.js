
import { test, expect } from "@playwright/test";

const internships = [
  {
    id: "test-1",
    title: "Frontend Developer Intern",
    company_name: "Demo Company A",
    description: "Frontend development internship",
    source_url: null,
    checked_at: null,
    listing_type: "Demo",
    listing_status: "Published",
    career_path_id: "career-1",
    career_paths: { name: "Frontend Developer" },
  },
  {
    id: "test-2",
    title: "QA Engineering Intern",
    company_name: "Demo Company B",
    description: "QA internship",
    source_url: null,
    checked_at: null,
    listing_type: "Demo",
    listing_status: "Published",
    career_path_id: "career-2",
    career_paths: { name: "QA Engineer" },
  },
  {
    id: "test-3",
    title: "UI/UX Design Intern",
    company_name: "Demo Company C",
    description: "Historical reference",
    source_url: null,
    checked_at: null,
    listing_type: "Historical",
    listing_status: "Published",
    career_path_id: "career-3",
    career_paths: { name: "UI/UX Designer" },
  },
];

async function openInternshipPage(page, data = internships) {
  let requestUrl = "";

  await page.route("**/rest/v1/internships**", async (route) => {
    requestUrl = route.request().url();

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  });

  await page.goto("/?preview=internships");

  await expect(
    page.getByRole("heading", {
      name: "Internship Opportunities",
      exact: true,
    })
  ).toBeVisible();

  return () => requestUrl;
}

test.describe("SCP-13 Internship Browsing", () => {

  test("AT-77 - Published internships are displayed", async ({ page }) => {
    const getRequestUrl = await openInternshipPage(page);

    await expect(
      page.getByText("Frontend Developer Intern")
    ).toBeVisible();

    await expect(
      page.getByText("QA Engineering Intern")
    ).toBeVisible();

    await expect(
      page.getByText("UI/UX Design Intern")
    ).toBeVisible();

    expect(getRequestUrl()).toContain(
      "listing_status=eq.Published"
    );
  });

  test("AT-77 - Demo and Historical labels are displayed", async ({ page }) => {
    await openInternshipPage(page);

    await expect(
      page.getByText("Demo", { exact: true }).first()
    ).toBeVisible();

    await expect(
      page.getByText("Historical", { exact: true })
    ).toBeVisible();

    await expect(
      page.getByText(/not a genuine vacancy/i).first()
    ).toBeVisible();

    await expect(
      page.getByText(/not a confirmed current vacancy/i)
    ).toBeVisible();
  });

  test("AT-79 - Student can search internships by title", async ({ page }) => {
    await openInternshipPage(page);

    const search = page.getByRole("searchbox", {
      name: "Search internships by title or company",
    });

    await search.fill("Frontend");

    await expect(
      page.getByText("Frontend Developer Intern")
    ).toBeVisible();

    await expect(
      page.getByText("QA Engineering Intern")
    ).toHaveCount(0);

    await expect(
      page.getByText("UI/UX Design Intern")
    ).toHaveCount(0);
  });

  test("AT-79 - Student can filter by career category", async ({ page }) => {
    await openInternshipPage(page);

    await page.getByLabel("Filter by career category")
      .selectOption("QA Engineer");

    await expect(
      page.getByText("QA Engineering Intern")
    ).toBeVisible();

    await expect(
      page.getByText("Frontend Developer Intern")
    ).toHaveCount(0);

    await expect(
      page.getByText("UI/UX Design Intern")
    ).toHaveCount(0);
  });

  test("Empty state is displayed when no published internships exist", async ({ page }) => {
    await openInternshipPage(page, []);

    await expect(
      page.getByText("No published internships available")
    ).toBeVisible();
  });

  test("No matching results message is displayed for an unmatched search", async ({ page }) => {
    await openInternshipPage(page);

    await page.getByRole("searchbox").fill("Unknown Internship");

    await expect(
      page.getByText("No matching internships found")
    ).toBeVisible();

    await page.getByRole("button", {
      name: "Clear Filters",
    }).click();

    await expect(
      page.getByText("Frontend Developer Intern")
    ).toBeVisible();
  });

});
