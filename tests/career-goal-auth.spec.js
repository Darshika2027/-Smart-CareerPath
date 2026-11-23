
import { test, expect } from "@playwright/test";

const studentId = "11111111-1111-4111-8111-111111111111";

const careerPaths = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    name: "Frontend Developer",
    description: "Build modern websites",
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    name: "UI/UX Designer",
    description: "Design user experiences",
  },
  {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    name: "QA Engineer",
    description: "Ensure software quality",
  },
];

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

async function setupAuthenticatedStudent(
  page,
  initialGoal = null,
  updateStatus = 200
) {
  const session = {
    access_token: "mock-access-token",
    refresh_token: "mock-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: 4102444800,
    user: testUser,
  };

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

  await page.route("**/rest/v1/career_paths**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(careerPaths),
    });
  });

  await page.route("**/rest/v1/profiles**", async (route) => {
    const request = route.request();

    if (request.method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: studentId,
          display_name: "Test Student",
          role: "Student",
          preferred_career_path_id: initialGoal,
        }),
      });

      return;
    }

    if (request.method() === "PATCH") {
      if (updateStatus !== 200) {
        await route.fulfill({
          status: updateStatus,
          contentType: "application/json",
          body: JSON.stringify({
            message: "Database update failed",
          }),
        });

        return;
      }

      const payload = request.postDataJSON();

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          preferred_career_path_id:
            payload.preferred_career_path_id,
        }),
      });

      return;
    }

    await route.continue();
  });
}

test.describe("Authenticated Career Goal Feature", () => {
  test("AT-35 - Logged-in student can load all career paths", async ({
    page,
  }) => {
    await setupAuthenticatedStudent(page);
    await page.goto("/career-goal");

    await expect(page.locator(".career-card")).toHaveCount(3);

    await expect(page.getByText("Frontend Developer")).toBeVisible();
    await expect(page.getByText("UI/UX Designer")).toBeVisible();
    await expect(page.getByText("QA Engineer")).toBeVisible();

    await expect(
      page.getByRole("button", { name: /Save my career goal/ })
    ).toBeDisabled();

    await expect(
      page.getByText("Preview mode: Log in to save your career goal.")
    ).not.toBeVisible();
  });

  test("AT-36 - Previously saved career goal is displayed", async ({
    page,
  }) => {
    await setupAuthenticatedStudent(
      page,
      careerPaths[0].id
    );

    await page.goto("/career-goal");

    await expect(
      page.getByText("Current goal: Frontend Developer")
    ).toBeVisible();

    await expect(
      page.locator(".career-card")
        .filter({ hasText: "Frontend Developer" })
        .getByRole("button", { name: /Selected/ })
    ).toBeVisible();
  });

  test("AT-37 - Student can save a new career goal", async ({
    page,
  }) => {
    await setupAuthenticatedStudent(page);
    await page.goto("/career-goal");

    const uiuxCard = page.locator(".career-card").filter({
      hasText: "UI/UX Designer",
    });

    await uiuxCard.getByRole("button", {
      name: /Choose this path/,
    }).click();

    await page.getByRole("button", {
      name: /Save my career goal/,
    }).click();

    await expect(
      page.getByRole("status").getByText(
        "Your career goal has been saved successfully!"
      )
    ).toBeVisible();

    await expect(
      page.getByText("Current goal: UI/UX Designer")
    ).toBeVisible();
  });

  test("AT-38 - Student can update an existing career goal", async ({
    page,
  }) => {
    await setupAuthenticatedStudent(
      page,
      careerPaths[0].id
    );

    await page.goto("/career-goal");

    await expect(
      page.getByText("Current goal: Frontend Developer")
    ).toBeVisible();

    const uiuxCard = page.locator(".career-card").filter({
      hasText: "UI/UX Designer",
    });

    await uiuxCard.getByRole("button", {
      name: /Choose this path/,
    }).click();

    await page.getByRole("button", {
      name: /Save my career goal/,
    }).click();

    await expect(
      page.getByRole("status").getByText(
        "Your career goal has been saved successfully!"
      )
    ).toBeVisible();

    await expect(
      page.getByText("Current goal: UI/UX Designer")
    ).toBeVisible();
  });

  test("AT-39 - Database error is displayed when saving fails", async ({
    page,
  }) => {
    await setupAuthenticatedStudent(
      page,
      null,
      500
    );

    await page.goto("/career-goal");

    const qaCard = page.locator(".career-card").filter({
      hasText: "QA Engineer",
    });

    await qaCard.getByRole("button", {
      name: /Choose this path/,
    }).click();

    await page.getByRole("button", {
      name: /Save my career goal/,
    }).click();

    await expect(
      page.getByRole("alert").getByText(
        "Database update failed"
      ).first()
    ).toBeVisible();
  });
});
