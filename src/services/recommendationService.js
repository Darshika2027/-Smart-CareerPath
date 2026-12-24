
import { supabase } from "../lib/supabase";
import { getInternshipRecommendations } from "../utils/recommendationAlgorithm";

export async function getPersonalizedRecommendations() {
  // 1. Get logged-in student
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to view recommendations.");
  }

  // 2. Get student's career goal
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("preferred_career_path_id")
    .eq("id", user.id)
    .single();

  if (profileError) throw profileError;

  const careerGoalId = profile.preferred_career_path_id;

  if (!careerGoalId) {
    return {
      message: "Please select your Career Goal first.",
      recommendations: [],
    };
  }

  // 3. Get student's selected skills
  const { data: studentSkills, error: skillsError } = await supabase
    .from("student_skills")
    .select("skill_id")
    .eq("student_id", user.id);

  if (skillsError) throw skillsError;

  const studentSkillIds = studentSkills.map(
    (skill) => skill.skill_id
  );

  // 4. Get published internships for the selected career goal
  const { data: internships, error: internshipError } = await supabase
    .from("internships")
    .select(`
      id,
      title,
      company_name,
      description,
      source_url,
      listing_status,
      listing_type,
      career_path_id,
      internship_skills (
        skill_id,
        skills (
          id,
          name
        )
      )
    `)
    .eq("career_path_id", careerGoalId)
    .eq("listing_status", "Published");

  if (internshipError) throw internshipError;

  // 5. Prepare data for matching algorithm
  const preparedInternships = internships.map((internship) => ({
    ...internship,
    required_skills: internship.internship_skills.map(
      (item) => item.skill_id
    ),
  }));

  // 6. Calculate personalized recommendations
  const recommendations = getInternshipRecommendations(
    preparedInternships,
    studentSkillIds,
    careerGoalId
  );

  return {
    message: "",
    recommendations,
  };
}
