import { supabase } from "../lib/supabaseClient";
import { calculateMatchingScore } from "../utils/matchingAlgorithm";

export async function getStudentMatchingResults() {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  const user = authData?.user;

  if (!user) {
    throw new Error("Please log in to view skill matching.");
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("id, role, preferred_career_path_id")
      .eq("id", user.id)
      .single();

  if (profileError) throw profileError;

  if (String(profile.role).toLowerCase() !== "student") {
    throw new Error("Student access is required.");
  }

  if (!profile.preferred_career_path_id) {
    return {
      status: "NO_CAREER_GOAL",
      careerGoal: null,
      studentSkillCount: 0,
      results: []
    };
  }

  const [careerResult, skillsResult, internshipResult] =
    await Promise.all([
      supabase
        .from("career_paths")
        .select("id, name")
        .eq("id", profile.preferred_career_path_id)
        .single(),

      supabase
        .from("student_skills")
        .select("skill_id")
        .eq("student_id", user.id),

      supabase
        .from("internships")
        .select(`
          id,
          title,
          company_name,
          career_path_id,
          listing_status,
          listing_type,
          internship_skills (
            skill_id,
            skills (
              id,
              name,
              category
            )
          )
        `)
        .eq("listing_status", "Published")
        .eq("career_path_id", profile.preferred_career_path_id)
    ]);

  if (careerResult.error) throw careerResult.error;
  if (skillsResult.error) throw skillsResult.error;
  if (internshipResult.error) throw internshipResult.error;

  const studentSkillIds = [
    ...new Set(
      (skillsResult.data || []).map(item => item.skill_id)
    )
  ];

  const results = (internshipResult.data || []).map(internship => {
    const requiredSkills = internship.internship_skills || [];

    const requiredSkillIds = requiredSkills.map(
      item => item.skill_id
    );

    const matching = calculateMatchingScore(
      studentSkillIds,
      requiredSkillIds
    );

    return {
      id: internship.id,
      title: internship.title,
      companyName: internship.company_name,
      listingType: internship.listing_type,
      careerName: careerResult.data.name,
      ...matching
    };
  });

  results.sort((a, b) =>
    (b.score ?? -1) - (a.score ?? -1) ||
    a.title.localeCompare(b.title)
  );

  return {
    status: "SUCCESS",
    careerGoal: careerResult.data.name,
    studentSkillCount: studentSkillIds.length,
    results
  };
}
