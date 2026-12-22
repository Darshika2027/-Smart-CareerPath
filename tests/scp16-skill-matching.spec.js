import { test, expect } from "@playwright/test";

const STUDENT_ID = "11111111-1111-4111-8111-111111111111";
const CAREER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER_CAREER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const user = {
  id: STUDENT_ID,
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

const career = {
  id: CAREER_ID,
  name: "Frontend Developer",
};

function makeInternship(
  id = "internship-1",
  required = [1, 2, 3, 4, 5, 6],
  status = "Published",
  careerId = CAREER_ID
) {
  return {
    id,
    title: `Frontend Intern ${id}`,
    company_name: "Demo Company A",
    career_path_id: careerId,
    listing_status: status,
    listing_type: "Demo",
    internship_skills: required.map(skillId => ({
      skill_id: skillId,
      skills: {
        id: skillId,
        name: `Skill ${skillId}`,
        category: "Technical",
      },
    })),
  };
}

async function setupStudent(page, options = {}) {
  const state = {
    goal: CAREER_ID,
    studentSkills: [1, 2, 3, 4],
    internships: [makeInternship()],
    databaseError: false,
    internshipQueries: [],
    studentQueries: [],
    ...options,
  };

  const session = {
    access_token: "mock-access-token",
    refresh_token: "mock-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: 4102444800,
    user,
  };

  await page.addInitScript(value => {
    localStorage.setItem(
      "sb-awpxtschajnihpotpmxw-auth-token",
      JSON.stringify(value)
    );
  }, session);

  // Block unexpected Supabase API calls.
  await page.route("**/rest/v1/**", async route => {
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Unexpected database request in test",
      }),
    });
  });

  await page.route("**/auth/v1/**", route => route.abort());

  await page.route("**/auth/v1/user**", async route => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(user),
    });
  });

  await page.route("**/rest/v1/profiles**", async route => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: STUDENT_ID,
        display_name: "Test Student",
        email: user.email,
        role: "Student",
        preferred_career_path_id: state.goal,
      }),
    });
  });

  await page.route("**/rest/v1/career_paths**", async route => {
    const accept = route.request().headers()["accept"] || "";

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        accept.includes("vnd.pgrst.object")
          ? career
          : [career]
      ),
    });
  });

  await page.route("**/rest/v1/student_skills**", async route => {
    state.studentQueries.push(route.request().url());

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        state.studentSkills.map(id => ({
          student_id: STUDENT_ID,
          skill_id: id,
        }))
      ),
    });
  });

  await page.route("**/rest/v1/internships**", async route => {
    const url = new URL(route.request().url());

    state.internshipQueries.push(url.toString());

    if (state.databaseError) {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Internship database unavailable",
        }),
      });
      return;
    }

    let records = [...state.internships];

    const statusFilter = url.searchParams.get("listing_status");
    const careerFilter = url.searchParams.get("career_path_id");

    if (statusFilter?.startsWith("eq.")) {
      records = records.filter(
        item => item.listing_status === statusFilter.slice(3)
      );
    }

    if (careerFilter?.startsWith("eq.")) {
      records = records.filter(
        item => item.career_path_id === careerFilter.slice(3)
      );
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(records),
    });
  });

  await page.goto("/");

  await page.getByText("Skill Matching", {
    exact: true,
  }).first().click();

  await expect(
    page.getByRole("heading", {
      name: "Internship Skill Matching",
      exact: true,
    })
  ).toBeVisible();

  return state;
}

function score(page) {
  return page.locator(".scp16-ring-inner strong");
}

test.describe("SCP-16 Internship Skill Matching", () => {

  test("TC15 - Skill Matching page loads", async ({ page }) => {
    await setupStudent(page);

    await expect(
      page.getByRole("heading", {
        name: "Skill Matching Analysis",
      })
    ).toBeVisible();

    await expect(
      page.getByLabel("Select Internship Opportunity")
    ).toBeVisible();
  });

  test("TC16 - Saved career goal is retrieved", async ({ page }) => {
    const state = await setupStudent(page);

    await expect(
      page.getByText("Career goal: Frontend Developer", {
        exact: true,
      })
    ).toBeVisible();

    expect(
      state.studentQueries.some(url =>
        new URL(url).searchParams.get("student_id")
          === `eq.${STUDENT_ID}`
      )
    ).toBeTruthy();
  });

  test("TC17 - Partial matching returns 67%", async ({ page }) => {
    await setupStudent(page);

    await expect(score(page)).toHaveText("67%");

    await expect(
      page.getByText("(4 / 6) x 100 = 67%", {
        exact: true,
      })
    ).toBeVisible();
  });

  test("TC18 - Full matching returns 100%", async ({ page }) => {
    await setupStudent(page, {
      studentSkills: [1, 2, 3, 4, 5, 6],
    });

    await expect(score(page)).toHaveText("100%");
  });

  test("TC19 - No matching skills returns 0%", async ({ page }) => {
    await setupStudent(page, {
      studentSkills: [7, 8, 9],
    });

    await expect(score(page)).toHaveText("0%");
  });

  test("TC20 - No required skills returns N/A", async ({ page }) => {
    await setupStudent(page, {
      internships: [makeInternship("no-requirements", [])],
    });

    await expect(score(page)).toHaveText("N/A");

    await expect(
      page.getByText("N/A - No required skills defined", {
        exact: true,
      })
    ).toBeVisible();
  });

  test("TC21 - No selected career goal", async ({ page }) => {
    await setupStudent(page, {
      goal: null,
    });

    await expect(
      page.getByRole("heading", {
        name: "No career goal selected",
      })
    ).toBeVisible();

    await expect(score(page)).toHaveCount(0);
  });

  test("TC22 - No relevant internships", async ({ page }) => {
    await setupStudent(page, {
      internships: [],
    });

    await expect(
      page.getByRole("heading", {
        name: "No relevant internships available",
      })
    ).toBeVisible();

    await expect(score(page)).toHaveCount(0);
  });

  test("TC23 - Draft and Archived internships are excluded", async ({ page }) => {
    const state = await setupStudent(page, {
      internships: [
        makeInternship("published"),
        makeInternship("draft", [1, 2], "Draft"),
        makeInternship("archived", [1, 2], "Archived"),
      ],
    });

    const dropdown = page.getByLabel(
      "Select Internship Opportunity"
    );

    await expect(dropdown.locator("option")).toHaveCount(1);

    await expect(dropdown).toHaveValue("published");

    expect(
      state.internshipQueries.some(url =>
        new URL(url).searchParams.get("listing_status")
          === "eq.Published"
      )
    ).toBeTruthy();
  });

  test("TC24 - Other career categories are excluded", async ({ page }) => {
    const state = await setupStudent(page, {
      internships: [
        makeInternship("correct-career"),
        makeInternship(
          "wrong-career",
          [1, 2],
          "Published",
          OTHER_CAREER
        ),
      ],
    });

    const dropdown = page.getByLabel(
      "Select Internship Opportunity"
    );

    await expect(dropdown.locator("option")).toHaveCount(1);

    await expect(dropdown).toHaveValue("correct-career");

    expect(
      state.internshipQueries.some(url =>
        new URL(url).searchParams.get("career_path_id")
          === `eq.${CAREER_ID}`
      )
    ).toBeTruthy();
  });

  test("TC25 - Recalculate after skill and requirement changes", async ({ page }) => {
    const state = await setupStudent(page);

    await expect(score(page)).toHaveText("67%");

    state.studentSkills = [1, 2, 3];

    await page.getByRole("button", {
      name: "Recalculate Score",
    }).click();

    await expect(score(page)).toHaveText("50%");

    state.internships = [
      makeInternship("internship-1", [1, 2, 3]),
    ];

    await page.getByRole("button", {
      name: "Recalculate Score",
    }).click();

    await expect(score(page)).toHaveText("100%");
  });

  test("TC26 - Database error does not display fabricated scores", async ({ page }) => {
    const state = await setupStudent(page);

    await expect(score(page)).toHaveText("67%");

    state.databaseError = true;

    await page.getByRole("button", {
      name: "Recalculate Score",
    }).click();

    await expect(
      page.getByRole("alert")
    ).toContainText("Unable to calculate matching score");

    await expect(
      page.getByRole("alert")
    ).toContainText("Internship database unavailable");

    await expect(score(page)).toHaveCount(0);
  });

  test("TC27 - Matching score disclaimer is displayed", async ({ page }) => {
    await setupStudent(page);

    await expect(
      page.locator(".scp16-disclaimer")
    ).toContainText("technical skill coverage");

    await expect(
      page.locator(".scp16-disclaimer")
    ).toContainText("does not represent the probability");

    await expect(
      page.getByText("This is not a genuine vacancy.", {
        exact: false,
      })
    ).toBeVisible();
  });

  test("TC28 - Unauthenticated student cannot access matching dashboard", async ({ page }) => {
    await page.route("**/auth/v1/**", route => route.abort());
    await page.route("**/rest/v1/**", route => route.abort());

    await page.goto("/");

    await expect(
      page.getByRole("button", {
        name: "Login",
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "Internship Skill Matching",
      })
    ).toHaveCount(0);

    await expect(score(page)).toHaveCount(0);
  });

});
test("TC29 - Switch between skill coverage and skill gap analysis", async ({ page }) => {
  await setupStudent(page);

  const coverageButton = page.getByRole("button", {
    name: "Skill Coverage",
    exact: true,
  });

  const gapButton = page.getByRole("button", {
    name: "Matched & Missing Skills",
    exact: true,
  });

  await expect(coverageButton).toBeVisible();
  await expect(gapButton).toBeVisible();

  await expect(coverageButton).toHaveAttribute("aria-pressed", "true");
  await expect(score(page)).toHaveText("67%");

  await gapButton.click();

  await expect(gapButton).toHaveAttribute("aria-pressed", "true");
  await expect(coverageButton).toHaveAttribute("aria-pressed", "false");

  await expect(
    page.getByRole("heading", {
      name: "Compare Your Technical Skills",
      exact: true,
    })
  ).toBeVisible();

  await expect(score(page)).toHaveCount(0);

  await coverageButton.click();

  await expect(coverageButton).toHaveAttribute("aria-pressed", "true");
  await expect(gapButton).toHaveAttribute("aria-pressed", "false");
  await expect(score(page)).toHaveText("67%");
});
