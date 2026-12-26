
import { supabase } from "../lib/supabase";
import { getInternshipRecommendations } from "../utils/recommendationAlgorithm";

// Personalized recommendations for the student's career goal
export async function getPersonalizedRecommendations() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to view recommendations.");
  }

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

  const { data: studentSkills, error: skillsError } = await supabase
    .from("student_skills")
    .select("skill_id")
    .eq("student_id", user.id);

  if (skillsError) throw skillsError;

  const studentSkillIds = (studentSkills || []).map(
    (skill) => skill.skill_id
  );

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

  const preparedInternships = (internships || []).map((internship) => ({
    ...internship,
    internship_skills: internship.internship_skills || [],
    required_skills: (internship.internship_skills || []).map(
      (item) => item.skill_id
    ),
  }));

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


// Search across ALL published internships
export async function searchPublishedInternships(searchTerm) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to search internships.");
  }

  const { data: internships, error } = await supabase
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
    .eq("listing_status", "Published");

  if (error) throw error;

  const preparedInternships = (internships || []).map((internship) => ({
    ...internship,
    internship_skills: internship.internship_skills || [],
    required_skills: (internship.internship_skills || []).map(
      (item) => item.skill_id
    ),
  }));

  const term = searchTerm.trim().toLowerCase();

  if (!term) return [];

  return preparedInternships.filter((internship) => {
    const title = internship.title?.toLowerCase() || "";
    const company = internship.company_name?.toLowerCase() || "";

    const skills = internship.internship_skills
      .map((item) => item.skills?.name?.toLowerCase() || "")
      .join(" ");

    return (
      title.includes(term) ||
      company.includes(term) ||
      skills.includes(term)
    );
  });
}
