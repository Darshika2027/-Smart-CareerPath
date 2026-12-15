import { supabase } from "../../lib/supabaseClient";

async function requireAdmin() {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;
  if (!authData?.user) throw new Error("Please log in.");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (error) throw error;

  if (String(profile?.role).toLowerCase() !== "admin") {
    throw new Error("Administrator access required.");
  }

  return authData.user;
}

export async function loadAll() {
  await requireAdmin();

  const [internshipResult, careerResult, skillResult] =
    await Promise.all([
      supabase
        .from("internships")
        .select(`
          *,
          career_paths (
            id,
            name
          ),
          internship_skills (
            skill_id,
            skills (
              id,
              name
            )
          )
        `)
        .order("created_at", { ascending: false }),

      supabase
        .from("career_paths")
        .select("*")
        .order("name"),

      supabase
        .from("skills")
        .select("*")
        .order("name")
    ]);

  if (internshipResult.error) throw internshipResult.error;
  if (careerResult.error) throw careerResult.error;
  if (skillResult.error) throw skillResult.error;

  const records = (internshipResult.data || []).map((item) => ({
    ...item,
    career: item.career_paths,
    required_skills: (item.internship_skills || [])
      .map((row) => row.skills)
      .filter(Boolean)
  }));

  return {
    records,
    internships: records,
    careerPaths: careerResult.data || [],
    skills: skillResult.data || []
  };
}

export async function saveInternship(formData) {
  await requireAdmin();

  const skillIds = formData.required_skill_ids ||
    formData.skill_ids ||
    formData.requiredSkillIds ||
    [];

  const payload = {
    ...formData,
    title: String(formData.title || "").trim(),
    company_name: String(
      formData.company_name || formData.organization || ""
    ).trim(),
    career_path_id:
      formData.career_path_id || formData.career_category_id,
    description: String(formData.description || "").trim(),
    eligibility_notes:
      formData.eligibility_notes || formData.verification_details || null,
    source_url: formData.source_url || null,
    checked_at: formData.checked_at || null,
    listing_type: formData.listing_type || "Demo",
    listing_status:
      formData.listing_status || formData.publication_status || "Draft"
  };

  if (!payload.title) throw new Error("Internship title is required.");
  if (!payload.company_name) throw new Error("Organization is required.");
  if (!payload.career_path_id) throw new Error("Career path is required.");
  if (!payload.description) throw new Error("Description is required.");

  const { data, error } = await supabase.rpc(
    "scp15_save_internship",
    {
      p_internship: payload,
      p_skill_ids: skillIds
    }
  );

  if (error) throw error;

  return data;
}

export async function setStatus(id, status) {
  await requireAdmin();

  const { error } = await supabase.rpc(
    "scp15_set_internship_status",
    {
      p_id: id,
      p_status: status
    }
  );

  if (error) throw error;
  return true;
}
