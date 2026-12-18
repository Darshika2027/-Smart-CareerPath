import 'dotenv/config';
import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

test.setTimeout(60000);

test("SCP-15 REAL STUDENT LIVE AUTH PROFILE AND RLS TEST", async () => {

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const email = process.env.SCP15_STUDENT_EMAIL;
  const password = process.env.SCP15_STUDENT_PASSWORD;

  expect(supabaseUrl).toBeTruthy();
  expect(supabaseKey).toBeTruthy();
  expect(email).toBeTruthy();
  expect(password).toBeTruthy();

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });

  // ----------------------------------------------------------
  // TEST 01 - REAL STUDENT LOGIN
  // ----------------------------------------------------------

  console.log("\n[TEST 01] Student authentication");

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email,
      password
    });

  expect(authError, authError?.message).toBeNull();
  expect(authData.user).toBeTruthy();

  const user = authData.user;

  console.log("[PASS] Student authenticated.");
  console.log("Student ID:", user.id);

  // ----------------------------------------------------------
  // TEST 02 - STUDENT PROFILE AND ROLE
  // ----------------------------------------------------------

  console.log("\n[TEST 02] Student profile verification");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "id, role, display_name, academic_year, student_id, avatar_path"
    )
    .eq("id", user.id)
    .single();

  expect(profileError, profileError?.message).toBeNull();
  expect(profile).toBeTruthy();
  expect(profile.id).toBe(user.id);

  const actualRole = String(profile.role || "").toLowerCase();

  expect(
    ["student", "undergraduate"].includes(actualRole),
    `Expected Student role, received: ${profile.role}`
  ).toBeTruthy();

  console.log("[PASS] Student role verified.");
  console.log("Display name:", profile.display_name || "Not added");
  console.log("Academic year:", profile.academic_year ?? "Not added");
  console.log("Student ID:", profile.student_id || "Not added");

  // ----------------------------------------------------------
  // TEST 03 - STUDENT INTERNSHIP VISIBILITY THROUGH RLS
  // ----------------------------------------------------------

  console.log("\n[TEST 03] Internship visibility / RLS");

  const { data: internships, error: internshipError } = await supabase
    .from("internships")
    .select(`
      id,
      title,
      company_name,
      career_path_id,
      description,
      eligibility_notes,
      source_url,
      checked_at,
      listing_type,
      listing_status,
      career_paths (
        id,
        name
      ),
      internship_skills (
        skill_id,
        skills (
          id,
          name,
          category
        )
      )
    `)
    .order("title");

  expect(internshipError, internshipError?.message).toBeNull();
  expect(Array.isArray(internships)).toBeTruthy();

  // Student query must not expose Draft or Archived records.
  const nonPublished = internships.filter(
    item => item.listing_status !== "Published"
  );

  expect(
    nonPublished,
    "Student can see Draft or Archived internship records."
  ).toHaveLength(0);

  console.log("[PASS] No Draft or Archived records exposed.");
  console.log("Published internships visible:", internships.length);

  // ----------------------------------------------------------
  // TEST 04 - INTERNSHIP DATA VALIDATION
  // ----------------------------------------------------------

  console.log("\n[TEST 04] Internship data validation");

  for (const internship of internships) {

    expect(internship.id).toBeTruthy();
    expect(internship.title).toBeTruthy();
    expect(internship.listing_status).toBe("Published");

    console.log(
      "[PASS] Internship:",
      internship.title
    );
  }

  // ----------------------------------------------------------
  // TEST 05 - CAREER CATEGORY RELATIONSHIP
  // ----------------------------------------------------------

  console.log("\n[TEST 05] Career category relationship");

  for (const internship of internships) {
    if (internship.career_path_id) {
      expect(internship.career_paths).toBeTruthy();
    }
  }

  console.log("[PASS] Career category relationship checked.");

  // ----------------------------------------------------------
  // TEST 06 - REQUIRED SKILLS RELATIONSHIP
  // ----------------------------------------------------------

  console.log("\n[TEST 06] Required technical skills");

  let skillAssociationCount = 0;

  for (const internship of internships) {

    const relations = internship.internship_skills || [];

    for (const relation of relations) {
      if (relation.skills) {
        expect(relation.skills.id).toBeTruthy();
        expect(relation.skills.name).toBeTruthy();
        skillAssociationCount++;
      }
    }
  }

  console.log(
    "[PASS] Skill relationships checked:",
    skillAssociationCount
  );

  // ----------------------------------------------------------
  // TEST 07 - PROFILE PHOTO READ ACCESS
  // ----------------------------------------------------------

  console.log("\n[TEST 07] Profile photo read access");

  if (profile.avatar_path) {

    const { data: photoData, error: photoError } =
      await supabase.storage
        .from("profile-photos")
        .createSignedUrl(profile.avatar_path, 300);

    expect(photoError, photoError?.message).toBeNull();
    expect(photoData.signedUrl).toBeTruthy();

    console.log("[PASS] Profile photo signed URL generated.");

  } else {
    console.log("[INFO] No profile photo saved. Test skipped.");
  }

  // ----------------------------------------------------------
  // FINAL RESULT
  // ----------------------------------------------------------

  console.log("\n======================================");
  console.log(" STUDENT LIVE TEST SUMMARY");
  console.log("======================================");
  console.log("Authentication       : PASS");
  console.log("Student role         : PASS");
  console.log("Student profile      : PASS");
  console.log("Internship RLS        : PASS");
  console.log("Internship data       : PASS");
  console.log("Career relationships  : PASS");
  console.log("Skill relationships   : PASS");
  console.log("Profile photo read    : CHECKED");
  console.log("Database writes       : NONE");
  console.log("Database deletes      : NONE");
  console.log("======================================");

  await supabase.auth.signOut();
});
