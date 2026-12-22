import { supabase } from "../../lib/supabaseClient.js";
import { calculateMatchingScore } from "../../utils/matchingAlgorithm.js";

/**
 * Read-only comparison of the authenticated student's saved skills
 * against the required skills of one currently published internship.
 *
 * No student or internship records are modified.
 */
export async function getSkillGapForInternship(internshipId) {
  if (!internshipId) {
    throw new Error("Please select a valid internship.");
  }

  // Identify the currently authenticated student.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to view your skill gap analysis.");
  }

  // Re-check that the selected internship is still published.
  const { data: internship, error: internshipError } = await supabase
    .from("internships")
    .select("id, title, company_name, listing_status")
    .eq("id", internshipId)
    .eq("listing_status", "Published")
    .maybeSingle();

  if (internshipError) throw internshipError;

  if (!internship) {
    throw new Error(
      "This internship is no longer available as a published opportunity."
    );
  }

  // Retrieve the required skill associations for this internship.
  const { data: requirementRows, error: requirementsError } =
    await supabase
      .from("internship_skills")
      .select("skill_id")
      .eq("internship_id", internshipId);

  if (requirementsError) throw requirementsError;

  // Compare IDs as strings to avoid bigint precision loss.
  const requiredIds = [
    ...new Set(
      (requirementRows ?? [])
        .map((row) => String(row.skill_id))
        .filter((id) => id && id !== "null" && id !== "undefined")
    ),
  ];

  // No required skills is not a 100% match.
  if (requiredIds.length === 0) {
    return {
      internship,
      studentId: user.id,
      status: "no-requirements",
      requiredCount: 0,
      matched: [],
      missing: [],
    };
  }

  // Fetch only the required catalogue entries and this student's own
  // saved skill associations. RLS also protects student_skills ownership.
  const [skillsResult, studentSkillsResult] = await Promise.all([
    supabase
      .from("skills")
      .select("id, name, category")
      .in("id", requiredIds),

    supabase
      .from("student_skills")
      .select("skill_id")
      .eq("student_id", user.id),
  ]);

  if (skillsResult.error) throw skillsResult.error;
  if (studentSkillsResult.error) throw studentSkillsResult.error;

  const skillById = new Map(
    (skillsResult.data ?? []).map((skill) => [
      String(skill.id),
      {
        id: String(skill.id),
        name: skill.name,
        category: skill.category || "",
      },
    ])
  );

  const unavailableSkillIds = requiredIds.filter(
    (id) => !skillById.has(id)
  );

  if (unavailableSkillIds.length > 0) {
    throw new Error(
      "Some required skills are missing from the technical skill catalogue. Please contact the administrator."
    );
  }
  const studentSkillIds = new Set(
    (studentSkillsResult.data ?? []).map((row) => String(row.skill_id))
  );

  // Reuse the verified SCP-16 matching algorithm.
  const comparison = calculateMatchingScore(
    [...studentSkillIds],
    requiredIds
  );

  const matched = comparison.matchedSkillIds.map(
    (id) => skillById.get(id)
  );

  const missing = comparison.missingSkillIds.map(
    (id) => skillById.get(id)
  );

  return {
    internship,
    studentId: user.id,
    status: "success",
    requiredCount: requiredIds.length,
    matched,
    missing,
  };
}
