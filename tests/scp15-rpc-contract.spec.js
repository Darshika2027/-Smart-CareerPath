import 'dotenv/config';
import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

test.describe.configure({ mode: "serial" });

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const adminEmail = process.env.SCP15_TEST_ADMIN_EMAIL || process.env.SCP15_ADMIN_EMAIL;
const adminPassword = process.env.SCP15_TEST_ADMIN_PASSWORD || process.env.SCP15_ADMIN_PASSWORD;

let adminClient;
let anonClient;
let careerPathId;
let skillId;
let internshipId;
const unique = Date.now();
const testTitle = `SCP15 RPC QA ${unique}`;

test.describe("SCP-15 live backend RPC contract", () => {
  test.skip(
    !supabaseUrl || !anonKey || !adminEmail || !adminPassword,
    "Live backend test skipped: configure the dedicated SCP-15 test admin environment variables."
  );

  test.beforeAll(async () => {
    adminClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    anonClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: auth, error: authError } = await adminClient.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword,
    });
    if (authError) throw authError;

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("id, role")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    expect(String(profile?.role || "").trim().toLowerCase()).toMatch(/^(admin|administrator)$/);

    const { data: careers, error: careerError } = await adminClient
      .from("career_paths")
      .select("id")
      .eq("is_active", true)
      .limit(1);
    if (careerError) throw careerError;
    expect(careers?.length).toBeGreaterThan(0);
    careerPathId = careers[0].id;

    const { data: skills, error: skillError } = await adminClient
      .from("skills")
      .select("id")
      .eq("is_active", true)
      .limit(1);
    if (skillError) throw skillError;
    expect(skills?.length).toBeGreaterThan(0);
    skillId = Number(skills[0].id);
  });

  test("BE-RPC-01 save RPC creates a Draft and skill association", async () => {
    const { data, error } = await adminClient.rpc("scp15_save_internship", {
      p_internship: {
        title: testTitle,
        company_name: "SCP15 Automated QA",
        career_path_id: careerPathId,
        description: "Temporary SCP-15 RPC integration test record.",
        eligibility_notes: "QA test data; retained as Archived after testing.",
        source_url: null,
        verification_details: null,
        checked_at: null,
        listing_type: "Demo",
        listing_status: "Draft",
      },
      p_skill_ids: [skillId],
    });

    expect(error, error?.message).toBeNull();
    expect(data).toBeTruthy();
    internshipId = data;

    const { data: saved, error: readError } = await adminClient
      .from("internships")
      .select("id, title, listing_type, listing_status")
      .eq("id", internshipId)
      .single();

    expect(readError, readError?.message).toBeNull();
    expect(saved.title).toBe(testTitle);
    expect(saved.listing_type).toBe("Demo");
    expect(saved.listing_status).toBe("Draft");

    const { data: links, error: linksError } = await adminClient
      .from("internship_skills")
      .select("skill_id")
      .eq("internship_id", internshipId);

    expect(linksError, linksError?.message).toBeNull();
    expect(links.map((row) => Number(row.skill_id))).toContain(skillId);
  });

  test("BE-RPC-02 save RPC updates the existing record", async () => {
    test.skip(!internshipId, "Create RPC test did not produce an ID.");

    const updatedTitle = `${testTitle} UPDATED`;
    const { data, error } = await adminClient.rpc("scp15_save_internship", {
      p_internship: {
        id: internshipId,
        title: updatedTitle,
        company_name: "SCP15 Automated QA Updated",
        career_path_id: careerPathId,
        description: "Updated temporary RPC integration test record.",
        eligibility_notes: "Retained as Archived after testing.",
        source_url: null,
        verification_details: null,
        checked_at: null,
        listing_type: "Demo",
        listing_status: "Draft",
      },
      p_skill_ids: [skillId],
    });

    expect(error, error?.message).toBeNull();
    expect(data).toBe(internshipId);

    const { data: row, error: rowError } = await adminClient
      .from("internships")
      .select("title")
      .eq("id", internshipId)
      .single();

    expect(rowError, rowError?.message).toBeNull();
    expect(row.title).toBe(updatedTitle);
  });

  test("BE-RPC-03 status RPC publishes and archives", async () => {
    test.skip(!internshipId, "Create RPC test did not produce an ID.");

    const { data: published, error: publishError } = await adminClient.rpc(
      "scp15_set_internship_status",
      { p_internship_id: internshipId, p_listing_status: "Published" }
    );
    expect(publishError, publishError?.message).toBeNull();
    expect(published).toBe(internshipId);

    const { data: archived, error: archiveError } = await adminClient.rpc(
      "scp15_set_internship_status",
      { p_internship_id: internshipId, p_listing_status: "Archived" }
    );
    expect(archiveError, archiveError?.message).toBeNull();
    expect(archived).toBe(internshipId);

    const { data: row, error: rowError } = await adminClient
      .from("internships")
      .select("listing_status")
      .eq("id", internshipId)
      .single();
    expect(rowError, rowError?.message).toBeNull();
    expect(row.listing_status).toBe("Archived");
  });

  test("BE-RPC-04 status RPC rejects unsupported status", async () => {
    test.skip(!internshipId, "Create RPC test did not produce an ID.");

    const { error } = await adminClient.rpc("scp15_set_internship_status", {
      p_internship_id: internshipId,
      p_listing_status: "NotAStatus",
    });
    expect(error).toBeTruthy();
  });

  test("BE-RPC-05 anonymous caller cannot save an internship", async () => {
    const { data, error } = await anonClient.rpc("scp15_save_internship", {
      p_internship: {
        title: `UNAUTHORIZED SCP15 ${Date.now()}`,
        career_path_id: careerPathId,
        listing_type: "Demo",
        listing_status: "Draft",
      },
      p_skill_ids: [],
    });
    expect(error).toBeTruthy();
    expect(data).toBeNull();
  });

  test.afterAll(async () => {
    // No DELETE is attempted. The one QA row is deliberately retained as Archived.
    if (adminClient && internshipId) {
      await adminClient.rpc("scp15_set_internship_status", {
        p_internship_id: internshipId,
        p_listing_status: "Archived",
      });
    }
    if (adminClient) await adminClient.auth.signOut();
  });
});

