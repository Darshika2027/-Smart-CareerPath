import { supabase } from "../../lib/supabaseClient.js";

const TABLES = {
  internships: 'internships',
  careers: 'career_paths',
  skills: 'skills',
  internshipSkills: 'internship_skills',
};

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

