import { supabase } from "../../lib/supabaseClient.js";

const TABLES = {
  internships: 'internships',
  careers: 'career_paths',
  skills: 'skills',
  internshipSkills: 'internship_skills',
};

// Development-only preview data. This branch is never enabled in production.
const PREVIEW_CAREERS = [
  { id: 'career-software', name: 'Software Engineering', is_active: true },
  { id: 'career-uiux', name: 'UI/UX Design', is_active: true },
  { id: 'career-qa', name: 'Quality Assurance', is_active: true },
  { id: 'career-data', name: 'Data Science', is_active: true },
  { id: 'career-web', name: 'Web Development', is_active: true },
];

const PREVIEW_SKILLS = [
  { id: 'skill-react', name: 'React', category: 'Frontend', is_active: true },
  { id: 'skill-java', name: 'Java', category: 'Programming', is_active: true },
  { id: 'skill-sql', name: 'SQL', category: 'Database', is_active: true },
  { id: 'skill-figma', name: 'Figma', category: 'Design', is_active: true },
  { id: 'skill-testing', name: 'Software Testing', category: 'QA', is_active: true },
  { id: 'skill-selenium', name: 'Selenium', category: 'Automation', is_active: true },
  { id: 'skill-jira', name: 'Jira', category: 'Tools', is_active: true },
  { id: 'skill-python', name: 'Python', category: 'Programming', is_active: true },
  { id: 'skill-html', name: 'HTML', category: 'Frontend', is_active: true },
  { id: 'skill-css', name: 'CSS', category: 'Frontend', is_active: true },
];

let previewInternships = [
  { id: 'preview-1', title: 'Frontend Developer Intern', company_name: 'DemoCorp', career_path_id: 'career-web', description: 'Build and maintain responsive web interfaces.', eligibility_notes: 'Undergraduate in IT or related field.', source_url: null, checked_at: null, listing_type: 'Demo', listing_status: 'Published', career: PREVIEW_CAREERS[4], requiredSkills: [PREVIEW_SKILLS[0], PREVIEW_SKILLS[8], PREVIEW_SKILLS[9]], requiredSkillIds: ['skill-react', 'skill-html', 'skill-css'] },
  { id: 'preview-2', title: 'QA Engineer Intern', company_name: 'Quality Labs', career_path_id: 'career-qa', description: 'Support manual and automated software testing.', eligibility_notes: 'Basic software testing knowledge.', source_url: null, checked_at: null, listing_type: 'Demo', listing_status: 'Published', career: PREVIEW_CAREERS[2], requiredSkills: [PREVIEW_SKILLS[4], PREVIEW_SKILLS[5], PREVIEW_SKILLS[6]], requiredSkillIds: ['skill-testing', 'skill-selenium', 'skill-jira'] },
  { id: 'preview-3', title: 'UI/UX Design Intern', company_name: 'Creative Studio', career_path_id: 'career-uiux', description: 'Assist with user research and interface design.', eligibility_notes: 'Portfolio is an advantage.', source_url: null, checked_at: null, listing_type: 'Demo', listing_status: 'Draft', career: PREVIEW_CAREERS[1], requiredSkills: [PREVIEW_SKILLS[3]], requiredSkillIds: ['skill-figma'] },
  { id: 'preview-4', title: 'Data Science Intern', company_name: 'DataWorks', career_path_id: 'career-data', description: 'Assist with data preparation and analysis.', eligibility_notes: 'Basic statistics knowledge.', source_url: null, checked_at: null, listing_type: 'Historical', listing_status: 'Archived', career: PREVIEW_CAREERS[3], requiredSkills: [PREVIEW_SKILLS[7], PREVIEW_SKILLS[2]], requiredSkillIds: ['skill-python', 'skill-sql'] },
];

function isAdminPreview() {
  return import.meta.env.DEV && typeof window !== 'undefined' && window.location.hash === '#admin-preview';
}

/** Verify the current Supabase user is an Administrator before management reads/writes. */
export async function requireAdministrator() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  const user = authData?.user;
  if (!user) throw new Error('Please sign in to continue.');

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role, display_name')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile || !['admin', 'administrator'].includes(String(profile.role).toLowerCase())) {
    throw new Error('Administrator access is required to manage internships.');
  }
  return { user, profile };
}

export async function loadAll() {
  if (isAdminPreview()) {
    return {
      internships: previewInternships.map((record) => ({ ...record, career: { ...record.career }, requiredSkills: [...record.requiredSkills], requiredSkillIds: [...record.requiredSkillIds] })),
      careerPaths: PREVIEW_CAREERS.map((career) => ({ ...career })),
      skills: PREVIEW_SKILLS.map((skill) => ({ ...skill })),
    };
  }
  await requireAdministrator();

  const [internshipResult, careerResult, skillResult] = await Promise.all([
    supabase
      .from(TABLES.internships)
      .select(`
        id, title, company_name, career_path_id, description,
        eligibility_notes, source_url, checked_at, listing_type,
        listing_status,
        career_paths ( id, name ),
        internship_skills ( skill_id, skills ( id, name, category ) )
      `),
    supabase
      .from(TABLES.careers)
      .select('id, name, is_active')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from(TABLES.skills)
      .select('id, name, category, is_active')
      .eq('is_active', true)
      .order('name'),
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
    requiredSkillIds: (item.internship_skills || []).map((relation) => relation.skill_id),
  }));

  return {
    internships: internships.sort((a, b) => (a.title || '').localeCompare(b.title || '')),
    careerPaths: careerResult.data || [],
    skills: skillResult.data || [],
  };
}

function validateInternship(values) {
  if (!values.title?.trim()) throw new Error('Internship title is required.');
  if (!values.career_path_id) throw new Error('Please select a career category.');
  if (!['Demo', 'Real', 'Historical'].includes(values.listing_type)) {
    throw new Error('Select a valid listing type.');
  }
  if (!['Draft', 'Published', 'Archived'].includes(values.listing_status)) {
    throw new Error('Select a valid publication status.');
  }
  if (values.listing_status === 'Published' && (!values.skillIds || values.skillIds.length === 0)) {
    throw new Error('Add at least one required technical skill before publishing.');
  }
  if (values.listing_type === 'Real' && values.listing_status === 'Published') {
    if (!values.source_url?.trim()) throw new Error('A source URL is required to publish a Real opportunity.');
    let parsed;
    try { parsed = new URL(values.source_url); } catch { throw new Error('Enter a valid source URL.'); }
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Source URL must use HTTP or HTTPS.');
    if (!values.checked_at) throw new Error('Add the source verification/check date before publishing a Real opportunity.');
  }
}

/** Save the internship and synchronize its many-to-many required-skill links. */
export async function saveInternship(values, existingId = null) {
  if (isAdminPreview()) {
    validateInternship(values);
    const career = PREVIEW_CAREERS.find((item) => item.id === values.career_path_id) || null;
    const selectedSkills = PREVIEW_SKILLS.filter((item) => (values.skillIds || []).includes(item.id));
    const record = {
      id: existingId || `preview-${Date.now()}`,
      title: values.title.trim(), company_name: values.company_name?.trim() || null,
      career_path_id: values.career_path_id, description: values.description?.trim() || null,
      eligibility_notes: values.eligibility_notes?.trim() || null, source_url: values.source_url?.trim() || null,
      checked_at: values.checked_at || null, listing_type: values.listing_type, listing_status: values.listing_status,
      career, requiredSkills: selectedSkills, requiredSkillIds: selectedSkills.map((skill) => skill.id),
    };
    const index = previewInternships.findIndex((item) => item.id === existingId);
    if (index >= 0) previewInternships[index] = record; else previewInternships.unshift(record);
    return record;
  }
  await requireAdministrator();
  validateInternship(values);

  const record = {
    title: values.title.trim(),
    company_name: values.company_name?.trim() || null,
    career_path_id: values.career_path_id,
    description: values.description?.trim() || null,
    eligibility_notes: values.eligibility_notes?.trim() || null,
    source_url: values.source_url?.trim() || null,
    checked_at: values.checked_at || null,
    listing_type: values.listing_type,
    listing_status: values.listing_status,
  };

  let saved;
  if (existingId) {
    const { data, error } = await supabase
      .from(TABLES.internships)
      .update(record)
      .eq('id', existingId)
      .select('id')
      .single();
    if (error) throw error;
    saved = data;
  } else {
    const { data, error } = await supabase
      .from(TABLES.internships)
      .insert(record)
      .select('id')
      .single();
    if (error) throw error;
    saved = data;
  }

  const internshipId = saved.id;
  const skillIds = [...new Set(values.skillIds || [])];

  // Upsert selected associations first, then remove associations no longer selected.
  if (skillIds.length) {
    const rows = skillIds.map((skillId) => ({ internship_id: internshipId, skill_id: skillId }));
    const { error: linkError } = await supabase
      .from(TABLES.internshipSkills)
      .upsert(rows, { onConflict: 'internship_id,skill_id', ignoreDuplicates: true });
    if (linkError) throw linkError;
  }

  let deleteQuery = supabase
    .from(TABLES.internshipSkills)
    .delete()
    .eq('internship_id', internshipId);
  if (skillIds.length) deleteQuery = deleteQuery.not('skill_id', 'in', `(${skillIds.join(',')})`);
  const { error: cleanupError } = await deleteQuery;
  if (cleanupError) throw cleanupError;

  return saved;
}

export async function setStatus(internshipId, listingStatus) {
  if (isAdminPreview()) {
    if (!['Draft', 'Published', 'Archived'].includes(listingStatus)) throw new Error('Invalid publication status.');
    const record = previewInternships.find((item) => item.id === internshipId);
    if (!record) throw new Error('Internship record not found.');
    if (listingStatus === 'Published' && !record.requiredSkills.length) throw new Error('This internship needs at least one required technical skill before publishing.');
    record.listing_status = listingStatus;
    return { id: record.id, listing_status: listingStatus };
  }
  await requireAdministrator();
  if (!['Draft', 'Published', 'Archived'].includes(listingStatus)) {
    throw new Error('Invalid publication status.');
  }

  const { data: current, error: readError } = await supabase
    .from(TABLES.internships)
    .select('id, listing_type, source_url, checked_at, internship_skills(skill_id)')
    .eq('id', internshipId)
    .single();
  if (readError) throw readError;

  if (listingStatus === 'Published') {
    if (!current.internship_skills?.length) {
      throw new Error('This internship needs at least one required technical skill before publishing.');
    }
    if (current.listing_type === 'Real') {
      if (!current.source_url) throw new Error('A source URL is required before publishing a Real opportunity.');
      if (!current.checked_at) throw new Error('A source check date is required before publishing a Real opportunity.');
    }
  }

  const { data, error } = await supabase
    .from(TABLES.internships)
    .update({ listing_status: listingStatus })
    .eq('id', internshipId)
    .select('id, listing_status')
    .single();
  if (error) throw error;
  return data;
}

