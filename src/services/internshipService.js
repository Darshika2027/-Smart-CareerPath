
import { supabase } from "../lib/supabaseClient";
export async function getInternshipDetails(internshipId) {
  const { data, error } = await supabase
    .from("internships")
    .select(`
      id,
      title,
      company_name,
      description,
      eligibility_notes,
      source_url,
      checked_at,
      listing_type,
      listing_status,
      career_path_id,
      career_paths (
        id,
        name,
        description
      ),
      internship_skills (
        skills (
          id,
          name,
          category,
          icon
        )
      )
    `)
    .eq("id", internshipId)
    .eq("listing_status", "Published")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}
