import { supabase } from "../../lib/supabaseClient.js";

const TABLES = {
  internships: "internships",
  careers: "career_paths",
  skills: "skills",
};

// Development-only preview data. Never used outside Vite development mode.
const PREVIEW_CAREERS = [
  { id: "career-software", name: "Software Engineering", is_active: true },
  { id: "career-uiux", name: "UI/UX Design", is_active: true },
  { id: "career-qa", name: "Quality Assurance", is_active: true },
  { id: "career-data", name: "Data Science", is_active: true },
  { id: "career-web", name: "Web Development", is_active: true },
];

const PREVIEW_SKILLS = [
  { id: "skill-react", name: "React", category: "Frontend", is_active: true },
  { id: "skill-java", name: "Java", category: "Programming", is_active: true },
  { id: "skill-sql", name: "SQL", category: "Database", is_active: true },
  { id: "skill-figma", name: "Figma", category: "Design", is_active: true },
  { id: "skill-testing", name: "Software Testing", category: "QA", is_active: true },
  { id: "skill-selenium", name: "Selenium", category: "Automation", is_active: true },
  { id: "skill-jira", name: "Jira", category: "Tools", is_active: true },
  { id: "skill-python", name: "Python", category: "Programming", is_active: true },
  { id: "skill-html", name: "HTML", category: "Frontend", is_active: true },
  { id: "skill-css", name: "CSS", category: "Frontend", is_active: true },
];

let previewInternships = [
  {
    id: "preview-1", title: "Frontend Developer Intern", company_name: "DemoCorp",
    career_path_id: "career-web", description: "Build and maintain responsive web interfaces.",
    eligibility_notes: "Undergraduate in IT or related field.", source_url: null,
    verification_details: null, checked_at: null, listing_type: "Demo",
    listing_status: "Published", career: PREVIEW_CAREERS[4],
    requiredSkills: [PREVIEW_SKILLS[0], PREVIEW_SKILLS[8], PREVIEW_SKILLS[9]],
    requiredSkillIds: ["skill-react", "skill-html", "skill-css"],
  },
  {
    id: "preview-2", title: "QA Engineer Intern", company_name: "Quality Labs",
    career_path_id: "career-qa", description: "Support manual and automated software testing.",
    eligibility_notes: "Basic software testing knowledge.", source_url: null,
    verification_details: null, checked_at: null, listing_type: "Demo",
    listing_status: "Published", career: PREVIEW_CAREERS[2],
    requiredSkills: [PREVIEW_SKILLS[4], PREVIEW_SKILLS[5], PREVIEW_SKILLS[6]],
    requiredSkillIds: ["skill-testing", "skill-selenium", "skill-jira"],
  },
  {
    id: "preview-3", title: "UI/UX Design Intern", company_name: "Creative Studio",
    career_path_id: "career-uiux", description: "Assist with user research and interface design.",
    eligibility_notes: "Portfolio is an advantage.", source_url: null,
    verification_details: null, checked_at: null, listing_type: "Demo",
    listing_status: "Draft", career: PREVIEW_CAREERS[1],
    requiredSkills: [PREVIEW_SKILLS[3]], requiredSkillIds: ["skill-figma"],
  },
  {
    id: "preview-4", title: "Data Science Intern", company_name: "DataWorks",
    career_path_id: "career-data", description: "Assist with data preparation and analysis.",
    eligibility_notes: "Basic statistics knowledge.", source_url: null,
    verification_details: null, checked_at: null, listing_type: "Historical",
    listing_status: "Archived", career: PREVIEW_CAREERS[3],
    requiredSkills: [PREVIEW_SKILLS[7], PREVIEW_SKILLS[2]],
    requiredSkillIds: ["skill-python", "skill-sql"],
  },
];

function isAdminPreview() {
  return import.meta.env.DEV &&
    typeof window !== "undefined" &&
    window.location.hash === "#admin-preview";
}

/** Client-side navigation guard only; PostgreSQL RPC/RLS remains authoritative. */
export async function requireAdministrator() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;

  const user = authData?.user;
  if (!user) throw new Error("Please sign in to continue.");

  // Do not select optional display/profile columns. Only id and role are
  // required by the inspected authorization schema.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  const role = String(profile?.role || "").trim().toLowerCase();
  if (!profile || !["admin", "administrator"].includes(role)) {
    throw new Error("Administrator access is required to manage internships.");
  }

  return { user, profile };
}

export async function loadAll() {
  if (isAdminPreview()) {
    return {
      internships: previewInternships.map((record) => ({
        ...record,
        career: { ...record.career },
        requiredSkills: [...record.requiredSkills],
        requiredSkillIds: [...record.requiredSkillIds],
      })),
      careerPaths: PREVIEW_CAREERS.map((career) => ({ ...career })),
      skills: PREVIEW_SKILLS.map((skill) => ({ ...skill })),
    };
  }

  await requireAdministrator();

  const [internshipResult, careerResult, skillResult] = await Promise.all([
    supabase.from(TABLES.internships).select(`
      id, title, company_name, career_path_id, description,
      eligibility_notes, source_url, verification_details, checked_at,
      listing_type, listing_status,
      career_paths ( id, name ),
      internship_skills ( skill_id, skills ( id, name, category ) )
    `),
    supabase.from(TABLES.careers)
      .select("id, name, is_active")
      .eq("is_active", true)
      .order("name"),
    supabase.from(TABLES.skills)
      .select("id, name, category, is_active")
      .eq("is_active", true)
      .order("name"),
  ]);

  if (internshipResult.error) throw internshipResult.error;
  if (careerResult.error) throw careerResult.error;
  if (skillResult.error) throw skillResult.error;

  const internships = (internshipResult.data || []).map((item) => ({
    ...item,
    career: item.career_paths || null,
    requiredSkills: (item.internship_skills || [])
      .map((relation) => relation.skills)
      .filter(Boolean),
    requiredSkillIds: (item.internship_skills || [])
      .map((relation) => relation.skill_id),
  }));

  return {
    internships: internships.sort((a, b) =>
      (a.title || "").localeCompare(b.title || "")
    ),
    careerPaths: careerResult.data || [],
    skills: skillResult.data || [],
  };
}

function validateInternship(values) {
  if (!values.title?.trim()) {
    throw new Error("Internship title is required.");
  }
  if (!values.career_path_id) {
    throw new Error("Please select a career category.");
  }
  if (!["Demo", "Real", "Historical"].includes(values.listing_type)) {
    throw new Error("Select a valid listing type.");
  }
  if (!["Draft", "Published", "Archived"].includes(values.listing_status)) {
    throw new Error("Select a valid publication status.");
  }
  if (
    values.listing_status === "Published" &&
    (!Array.isArray(values.skillIds) || values.skillIds.length === 0)
  ) {
    throw new Error("Add at least one required technical skill before publishing.");
  }

  if (values.listing_type === "Real" && values.listing_status === "Published") {
    if (!values.source_url?.trim()) {
      throw new Error("A source URL is required to publish a Real opportunity.");
    }

    let parsed;
    try {
      parsed = new URL(values.source_url);
    } catch {
      throw new Error("Enter a valid source URL.");
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Source URL must use HTTP or HTTPS.");
    }
    if (!values.verification_details?.trim()) {
      throw new Error("Add verification details before publishing a Real opportunity.");
    }
    if (!values.checked_at) {
      throw new Error("Add the source verification/check date before publishing a Real opportunity.");
    }
  }
}

function normalizeSkillIds(skillIds = []) {
  if (!Array.isArray(skillIds)) {
    throw new Error("Selected technical skills are invalid.");
  }

  const ids = [...new Set(skillIds.map((value) => Number(value)))];
  if (ids.some((id) => !Number.isSafeInteger(id) || id <= 0)) {
    throw new Error("One or more selected skill IDs are invalid. Refresh the skill list and try again.");
  }
  return ids;
}

/** Atomic save: internship row and skill relationships are handled by one RPC. */
export async function saveInternship(values, existingId = null) {
  validateInternship(values);

  if (isAdminPreview()) {
    const career = PREVIEW_CAREERS.find(
      (item) => item.id === values.career_path_id
    ) || null;
    const selectedSkills = PREVIEW_SKILLS.filter(
      (item) => (values.skillIds || []).includes(item.id)
    );

    const record = {
      id: existingId || `preview-${Date.now()}`,
      title: values.title.trim(),
      company_name: values.company_name?.trim() || null,
      career_path_id: values.career_path_id,
      description: values.description?.trim() || null,
      eligibility_notes: values.eligibility_notes?.trim() || null,
      source_url: values.source_url?.trim() || null,
      verification_details: values.verification_details?.trim() || null,
      checked_at: values.checked_at || null,
      listing_type: values.listing_type,
      listing_status: values.listing_status,
      career,
      requiredSkills: selectedSkills,
      requiredSkillIds: selectedSkills.map((skill) => skill.id),
    };

    const index = previewInternships.findIndex(
      (item) => item.id === existingId
    );
    if (index >= 0) previewInternships[index] = record;
    else previewInternships.unshift(record);

    return record;
  }

  await requireAdministrator();
  const skillIds = normalizeSkillIds(values.skillIds || []);

  const payload = {
    title: values.title.trim(),
    company_name: values.company_name?.trim() || null,
    career_path_id: values.career_path_id,
    description: values.description?.trim() || null,
    eligibility_notes: values.eligibility_notes?.trim() || null,
    source_url: values.source_url?.trim() || null,
    verification_details: values.verification_details?.trim() || null,
    checked_at: values.checked_at || null,
    listing_type: values.listing_type,
    listing_status: values.listing_status,
  };

  if (existingId) payload.id = existingId;

  const { data, error } = await supabase.rpc("scp15_save_internship", {
    p_internship: payload,
    p_skill_ids: skillIds,
  });

  if (error) throw error;
  if (!data) throw new Error("The database did not return the saved internship ID.");

  return { id: data };
}

export async function setStatus(internshipId, listingStatus) {
  if (!["Draft", "Published", "Archived"].includes(listingStatus)) {
    throw new Error("Invalid publication status.");
  }

  if (isAdminPreview()) {
    const record = previewInternships.find(
      (item) => item.id === internshipId
    );
    if (!record) throw new Error("Internship record not found.");

    if (listingStatus === "Published" && !record.requiredSkills.length) {
      throw new Error("This internship needs at least one required technical skill before publishing.");
    }

    if (
      listingStatus === "Published" &&
      record.listing_type === "Real" &&
      (!record.source_url || !record.verification_details || !record.checked_at)
    ) {
      throw new Error("A source URL, verification details, and source check date are required before publishing a Real opportunity.");
    }

    record.listing_status = listingStatus;
    return { id: record.id, listing_status: listingStatus };
  }

  await requireAdministrator();

  const { data, error } = await supabase.rpc("scp15_set_internship_status", {
    p_internship_id: internshipId,
    p_listing_status: listingStatus,
  });

  if (error) throw error;
  return { id: data || internshipId, listing_status: listingStatus };
}
