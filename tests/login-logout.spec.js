import { test, expect } from "@playwright/test";

const testUser = {
  id: "11111111-1111-4111-8111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: "student@example.com",
  email_confirmed_at: "2026-11-21T00:00:00.000Z",
  phone: "",
  app_metadata: {
    provider: "email",
    providers: ["email"],
  },
  user_metadata: {
    display_name: "Test Student",
  },
  created_at: "2026-11-21T00:00:00.000Z",
  updated_at: "2026-11-21T00:00:00.000Z",
};

async function mockSupabase(page, options = {}) {
  const role = options.role ?? "student";

  await page.route("**/auth/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    const method = route.request().method();

    if (pathname.endsWith("/token")) {
      if (options.networkError) {
        await route.abort("failed");
        return;
      }

      if (options.invalidCredentials) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            code: "invalid_credentials",
            message: "Invalid login credentials",
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          access_token: "test-access-token",
          refresh_token: "test-refresh-token",
          expires_in: 3600,
          token_type: "bearer",
          user: testUser,
        }),
      });
      return;
    }

    if (pathname.endsWith("/user") && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(testUser),
      });
      return;
    }

    if (pathname.endsWith("/logout")) {
      await route.fulfill({
        status: 204,
        body: "",
      });
      return;
    }

    await route.continue();
  });

  await page.route("**/rest/v1/profiles**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        role,
        display_name: "Test Student",
        academic_year: "Year 1",
        student_id: "TEST001",
        avatar_path: null,
      }),
    });
  });
}

async function login(page) {
  await page.getByLabel("Email Address").fill("student@example.com");
  await page.getByRole("textbox", { name: "Password" }).fill("CareerPath123");
  await page.getByRole("button", { name: "Login" }).click();
}

test("01 - Login page loads successfully", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByLabel("Email Address")
  ).toBeVisible();

  await expect(
    page.getByRole("textbox", { name: "Password" })
  ).toBeVisible();

  await expect(
    page.getByRole("button", { name: "Login" })
  ).toBeVisible();
});

test("02 - Required fields and invalid email validation work", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Login" }).click();

  await expect(
    page.getByText("Please enter your email address and password.")
  ).toBeVisible();

  await page.getByLabel("Email Address").fill("invalid-email");
  await page.getByRole("textbox", { name: "Password" }).fill("CareerPath123");

  await page.getByRole("button", { name: "Login" }).click();

  await expect(
    page.getByText("Please enter a valid email address.")
  ).toBeVisible();
});

test("03 - Invalid login credentials are rejected", async ({ page }) => {
  await mockSupabase(page, { invalidCredentials: true });

  await page.goto("/");
  await login(page);

  await expect(
    page.getByText("Invalid login credentials")
  ).toBeVisible();
});

test("04 - Authentication network errors are displayed", async ({ page }) => {
  await mockSupabase(page, { networkError: true });

  await page.goto("/");
  await login(page);

  await expect(
    page.getByRole("status")
  ).toBeVisible();

  await expect(
    page.getByText("Login successful! Loading your profile...")
  ).not.toBeVisible();
});

test("05 - Successful Student login verifies role and opens profile", async ({ page }) => {
  await mockSupabase(page);

  await page.goto("/");
  await login(page);

  await expect(
    page.getByRole("button", { name: "Logout" })
  ).toBeVisible({ timeout: 15000 });
});

test("06 - Admin role opens Administrator Workspace", async ({ page }) => {
  await mockSupabase(page, { role: "admin" });

  await page.goto("/");
  await login(page);

  await expect(
    page.getByRole("heading", { name: "Internship Opportunities Management" })
  ).toBeVisible({ timeout: 15000 });

  await expect(
    page.getByRole("button", { name: "Logout" })
  ).toBeVisible();
});

test("07 - Logout clears access and refresh returns to login", async ({ page }) => {
  await mockSupabase(page);

  await page.goto("/");
  await login(page);

  await expect(
    page.getByRole("button", { name: "Logout" })
  ).toBeVisible({ timeout: 15000 });

  await page.getByRole("button", { name: "Logout" }).click();

  await expect(
    page.getByText("You have been logged out successfully.")
  ).toBeVisible();

  await expect(
    page.getByRole("button", { name: "Login" })
  ).toBeVisible();

  await page.reload();

  await expect(
    page.getByLabel("Email Address")
  ).toBeVisible();

  await expect(
    page.getByRole("button", { name: "Login" })
  ).toBeVisible();
});
