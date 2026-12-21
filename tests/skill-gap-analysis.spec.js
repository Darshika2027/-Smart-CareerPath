import { test, expect } from "@playwright/test";

const studentId = "11111111-1111-4111-8111-111111111111";
const internshipId = "test-1";

const testUser = {
  id: studentId,
  aud: "authenticated",
  role: "authenticated",
  email: "student@example.com",
  app_metadata: {
    provider: "email",
    providers: ["email"],
  },
  user_metadata: {
    display_name: "Test Student",
  },
  created_at: "2026-11-21T00:00:00.000Z",
};

const session = {
  access_token: "mock-access-token",
  refresh_token: "mock-refresh-token",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: 4102444800,
  user: testUser,
};

const internship = {
  id: internshipId,
  title: "Frontend Developer Intern",
  company_name: "Demo Company",
  listing_status: "Published",
};

const requiredSkills = [
  { skill_id: 1 },
  { skill_id: 2 },
  { skill_id: 3 },
];

const catalogueSkills = [
  { id: 1, name: "JavaScript", category: "Programming" },
  { id: 2, name: "React", category: "Frontend" },
  { id: 3, name: "CSS", category: "Frontend" },
];

async function openSkillGapPage(
  page,
  {
    requirements = requiredSkills,
    studentSkills = [{ skill_id: 1 }],
    failStudentSkills = false,
    failRequirements = false,
  } = {}
) {
  let studentSkillsRequests = 0;

  await page.addInitScript((value) => {
    localStorage.setItem(
      "sb-awpxtschajnihpotpmxw-auth-token",
      JSON.stringify(value)
    );
  }, session);

  await page.route("**/auth/v1/user**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(testUser),
    });
  });

  await page.route("**/rest/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const table = url.pathname.split("/").pop();

    if (table === "profiles") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: studentId,
          display_name: "Test Student",
          role: "Student",
        }),
      });
      return;
    }

    if (table === "internships") {
      const isDetailRequest = url.searchParams.has("id");

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          isDetailRequest ? internship : [internship]
        ),
      });
      return;
    }

    if (table === "internship_skills") {
      if (failRequirements) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            message: "Requirements could not be loaded.",
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(requirements),
      });
      return;
    }

    if (table === "skills") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(catalogueSkills),
      });
      return;
    }

    if (table === "student_skills") {
      studentSkillsRequests++;

      if (failStudentSkills) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            message: "Student skills could not be loaded.",
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(studentSkills),
      });
      return;
    }

    await route.continue();
  });

  await page.goto("/?preview=internships");

  await expect(
    page.getByRole("heading", {
      name: "Internship Opportunities",
      exact: true,
    })
  ).toBeVisible();

  await page.getByRole("button", {
    name: /Analyze Skills/i,
  }).first().click();

  await expect(
    page.locator("#skill-gap-title")
  ).toBeVisible();

  return {
    getStudentSkillsRequestCount: () => studentSkillsRequests,
  };
}

test.describe("SCP-17 Skill Gap Analysis", () => {
  test("identifies all required skills as matched", async ({ page }) => {
    await openSkillGapPage(page, {
      studentSkills: [
        { skill_id: 1 },
        { skill_id: 2 },
        { skill_id: 3 },
      ],
    });

    await expect(page.getByText("Required Skills", { exact: true })).toBeVisible();
    await expect(
      page.locator(".skill-gap-summary-card").nth(0).locator("strong")
    ).toHaveText("3");

    await expect(
      page.locator(".skill-gap-summary-card.matched strong")
    ).toHaveText("3");

    await expect(
      page.locator(".skill-gap-summary-card.missing strong")
    ).toHaveText("0");

    await expect(page.getByText("JavaScript")).toBeVisible();
    await expect(page.getByText("React")).toBeVisible();
    await expect(page.getByText("CSS")).toBeVisible();
  });

  test("identifies partially matched and missing skills", async ({ page }) => {
    await openSkillGapPage(page, {
      studentSkills: [{ skill_id: 1 }],
    });

    await expect(
      page.locator(".skill-gap-summary-card.matched strong")
    ).toHaveText("1");

    await expect(
      page.locator(".skill-gap-summary-card.missing strong")
    ).toHaveText("2");

    await expect(
      page.locator(".matched-list")
    ).toContainText("JavaScript");

    await expect(
      page.locator(".missing-list")
    ).toContainText("React");

    await expect(
      page.locator(".missing-list")
    ).toContainText("CSS");
  });

  test("identifies all required skills as missing when student has no saved skills", async ({ page }) => {
    await openSkillGapPage(page, {
      studentSkills: [],
    });

    await expect(
      page.locator(".skill-gap-summary-card.matched strong")
    ).toHaveText("0");

    await expect(
      page.locator(".skill-gap-summary-card.missing strong")
    ).toHaveText("3");

    await expect(
      page.locator(".missing-list")
    ).toContainText("JavaScript");
  });

  test("shows unavailable message when internship has no required skills", async ({ page }) => {
    await openSkillGapPage(page, {
      requirements: [],
      studentSkills: [],
    });

    await expect(
      page.getByText(/No required technical skills have been specified/i)
    ).toBeVisible();

    await expect(
      page.locator(".skill-gap-summary")
    ).toHaveCount(0);
  });

  test("removes duplicate required skill IDs from the comparison", async ({ page }) => {
    await openSkillGapPage(page, {
      requirements: [
        { skill_id: 1 },
        { skill_id: 1 },
        { skill_id: 2 },
        { skill_id: 2 },
        { skill_id: 3 },
      ],
      studentSkills: [
        { skill_id: 1 },
        { skill_id: 1 },
      ],
    });

    await expect(
      page.locator(".skill-gap-summary-card").nth(0).locator("strong")
    ).toHaveText("3");

    await expect(
      page.locator(".skill-gap-summary-card.matched strong")
    ).toHaveText("1");

    await expect(
      page.locator(".skill-gap-summary-card.missing strong")
    ).toHaveText("2");

    await expect(
      page.locator(".matched-list li")
    ).toHaveCount(1);

    await expect(
      page.locator(".missing-list li")
    ).toHaveCount(2);
  });

  test("displays an error when internship requirements cannot be loaded", async ({ page }) => {
    await openSkillGapPage(page, {
      failRequirements: true,
    });

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(
      page.getByRole("alert")
    ).toContainText(/requirements could not be loaded/i);

    await expect(
      page.locator(".skill-gap-summary")
    ).toHaveCount(0);
  });

  test("displays an error when student skills cannot be loaded", async ({ page }) => {
    await openSkillGapPage(page, {
      failStudentSkills: true,
    });

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(
      page.getByRole("alert")
    ).toContainText(/student skills could not be loaded/i);

    await expect(
      page.locator(".skill-gap-summary")
    ).toHaveCount(0);
  });

  test("refreshes the skill comparison using fresh database requests", async ({ page }) => {
    const requests = await openSkillGapPage(page, {
      studentSkills: [{ skill_id: 1 }],
    });

    await expect(
      page.locator(".skill-gap-summary-card.matched strong")
    ).toHaveText("1");

    const initialRequestCount = requests.getStudentSkillsRequestCount();

    await page.getByRole("button", {
      name: "Refresh Analysis",
    }).click();

    await expect(
      page.locator(".skill-gap-summary-card.matched strong")
    ).toHaveText("1");

    expect(
      requests.getStudentSkillsRequestCount()
    ).toBeGreaterThan(initialRequestCount);
  });
});
