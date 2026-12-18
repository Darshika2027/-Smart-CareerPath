import 'dotenv/config';
import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const url = (process.env.VITE_SUPABASE_URL || "").replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");
const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const email = process.env.SCP15_TEST_ADMIN_EMAIL || process.env.SCP15_ADMIN_EMAIL;
const password = process.env.SCP15_TEST_ADMIN_PASSWORD || process.env.SCP15_ADMIN_PASSWORD;

let adminClient;

let session;
let createdId;
let finalTitle;

test.describe("SCP-15 Live Administrator Workflow", () => {
  test.setTimeout(120000);

  test.beforeAll(async () => {
    if (!url || !anonKey || !email || !password) {
      throw new Error("Live test environment variables are missing.");
    }

    adminClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    const { data, error } = await adminClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw new Error(`Admin authentication failed: ${error.message}`);
    if (!data.session) throw new Error("No authenticated session returned.");

    session = data.session;

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("id, role")
      .eq("id", session.user.id)
      .single();

    if (profileError) throw profileError;

    if (!["admin", "administrator"].includes(
      String(profile.role).toLowerCase()
    )) {
      throw new Error("Authenticated account is not an Administrator.");
    }

    console.log("PASS: Real Administrator authentication.");
  });

  test("Create, edit, assign skill, publish, archive and verify DB", async ({ page }) => {
    const projectRef = new URL(url).hostname.split(".")[0];
    const storageKey = `sb-${projectRef}-auth-token`;

    await page.addInitScript(({ key, authSession }) => {
      localStorage.setItem(key, JSON.stringify(authSession));
    }, { key: storageKey, authSession: session });

    page.on("dialog", async dialog => {
      await dialog.accept();
    });

    await page.goto("/");
    await expect(page.getByRole("button", { name: "Create Internship" })).toBeVisible();

    await page.screenshot({
      path: "artifacts/scp15-live/01-admin-dashboard.png",
      fullPage: true
    });

    // Select existing active career and skill from database
    const { data: careers, error: careerError } = await adminClient
      .from("career_paths")
      .select("id, name")
      .eq("is_active", true)
      .order("name");

    if (careerError) throw careerError;
    if (!careers?.length) throw new Error("No active career categories available.");

    const { data: skills, error: skillError } = await adminClient
      .from("skills")
      .select("id, name")
      .eq("is_active", true)
      .order("name");

    if (skillError) throw skillError;
    if (!skills?.length) throw new Error("No active technical skills available.");

    const selectedCareer = careers[0];
    const selectedSkill = skills[0];

    const unique = Date.now();
    const initialTitle = `SCP15 E2E Test ${unique}`;
    finalTitle = `${initialTitle} Edited`;

    // CREATE DRAFT
    await page.getByRole("button", { name: "Create Internship" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.locator("input").nth(0).fill(initialTitle);
    await dialog.locator("input").nth(1).fill("SCP15 Automated QA Test");

    const selects = dialog.locator("select");
    await selects.nth(0).selectOption(String(selectedCareer.id));
    await selects.nth(1).selectOption("Demo");
    await selects.nth(2).selectOption("Draft");

    await dialog.locator("textarea").nth(0)
      .fill("Automated live Administrator workflow verification.");
    await dialog.locator("textarea").nth(1)
      .fill("Automated test record. Retained as Archived after testing.");

    await dialog.locator(".scp-skill-search input")
      .fill(selectedSkill.name);

    const skillButton = dialog.locator(".scp-skill-option")
      .filter({ hasText: selectedSkill.name }).first();

    await expect(skillButton).toBeVisible();
    await skillButton.click();

    await expect(dialog.locator(".scp-selected-count")).toContainText("1");

    await page.screenshot({
      path: "artifacts/scp15-live/02-create-form.png",
      fullPage: true
    });

    await dialog.getByRole("button", { name: "Create Internship" }).click();
    await expect(dialog).toBeHidden();

    const createdRow = page.locator("tr").filter({ hasText: initialTitle });
    await expect(createdRow).toBeVisible();
    await expect(createdRow).toContainText("Draft");

    const { data: created, error: createVerifyError } = await adminClient
      .from("internships")
      .select("id, title, listing_status")
      .eq("title", initialTitle)
      .single();

    if (createVerifyError) throw createVerifyError;
    createdId = created.id;

    console.log("PASS: Draft created and verified in database.");

    await page.screenshot({
      path: "artifacts/scp15-live/03-created-draft.png",
      fullPage: true
    });

    // EDIT
    await createdRow.getByRole("button", { name: `Edit ${initialTitle}` }).click();

    const editDialog = page.getByRole("dialog");
    await expect(editDialog).toBeVisible();
    await editDialog.locator("input").nth(0).fill(finalTitle);
    await editDialog.getByRole("button", { name: "Save Changes" }).click();
    await expect(editDialog).toBeHidden();

    const editedRow = page.locator("tr").filter({ hasText: finalTitle });
    await expect(editedRow).toBeVisible();

    console.log("PASS: Internship edited.");

    await page.screenshot({
      path: "artifacts/scp15-live/04-edited-record.png",
      fullPage: true
    });

    // VERIFY SKILL RELATION
    const { data: skillRelation, error: relationError } = await adminClient
      .from("internship_skills")
      .select("skill_id")
      .eq("internship_id", createdId);

    if (relationError) throw relationError;
    expect(skillRelation.map(x => Number(x.skill_id))).toContain(Number(selectedSkill.id));

    console.log("PASS: Required technical skill assigned and verified.");

    // PUBLISH
    await editedRow.getByRole("button", {
      name: `More actions for ${finalTitle}`
    }).click();

    await editedRow.getByRole("button", { name: "Publish" }).click();

    await expect(editedRow).toContainText("Published");

    const { data: published, error: publishError } = await adminClient
      .from("internships")
      .select("listing_status")
      .eq("id", createdId)
      .single();

    if (publishError) throw publishError;
    expect(published.listing_status).toBe("Published");

    console.log("PASS: Published status verified in database.");

    await page.screenshot({
      path: "artifacts/scp15-live/05-published.png",
      fullPage: true
    });

    // ARCHIVE - retained, never deleted
    await editedRow.getByRole("button", {
      name: `Archive ${finalTitle}`
    }).click();

    await expect(editedRow).toContainText("Archived");

    const { data: archived, error: archiveError } = await adminClient
      .from("internships")
      .select("id, title, listing_status")
      .eq("id", createdId)
      .single();

    if (archiveError) throw archiveError;
    expect(archived.listing_status).toBe("Archived");
    expect(archived.title).toBe(finalTitle);

    const { data: finalSkills, error: finalSkillError } = await adminClient
      .from("internship_skills")
      .select("skill_id")
      .eq("internship_id", createdId);

    if (finalSkillError) throw finalSkillError;
    expect(finalSkills.map(x => Number(x.skill_id))).toContain(Number(selectedSkill.id));

    console.log("PASS: Archived record and skill relation verified in database.");

    await page.screenshot({
      path: "artifacts/scp15-live/06-archived-final.png",
      fullPage: true
    });

    console.log(`FINAL RECORD ID: ${createdId}`);
    console.log(`FINAL TITLE: ${finalTitle}`);
    console.log("FINAL STATUS: Archived");
    console.log("DELETE OPERATIONS: NONE");
  });

  test.afterAll(async () => {
    if (adminClient) await adminClient.auth.signOut();
  });
});



