import { supabase } from '../../lib/supabaseClient';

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

function isAdminPreview() {
  return import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    window.location.hash === '#admin-preview';
}

function getPreviewData() {
  const careerPaths = [
    { id: 'career-1', name: 'Software Engineering', is_active: true },
    { id: 'career-2', name: 'Quality Assurance', is_active: true },
    { id: 'career-3', name: 'UI/UX Design', is_active: true },
  ];

  const skills = [
    { id: 'skill-1', name: 'JavaScript', category: 'Programming', is_active: true },
    { id: 'skill-2', name: 'React', category: 'Frontend', is_active: true },
    { id: 'skill-3', name: 'SQL', category: 'Database', is_active: true },
    { id: 'skill-4', name: 'Manual Testing', category: 'QA', is_active: true },
    { id: 'skill-5', name: 'Figma', category: 'UI/UX', is_active: true },
  ];

  const internships = [
    {
      id: 'preview-1',
      title: 'Frontend Developer Intern',
      company_name: 'ABC Technologies',
      career_path_id: 'career-1',
      career: careerPaths[0],
      description: 'Work with React and modern frontend technologies.',
      eligibility_notes: 'Basic JavaScript knowledge required.',
      source_url: 'https://example.com',
      checked_at: '2026-12-01',
      listing_type: 'Demo',
      listing_status: 'Published',
      requiredSkills: [skills[0], skills[1]],
      requiredSkillIds: ['skill-1', 'skill-2'],
    },
    {
      id: 'preview-2',
      title: 'QA Engineer Intern',
      company_name: 'Tech Solutions',
      career_path_id: 'career-2',
      career: careerPaths[1],
      description: 'Assist with manual testing and software quality assurance.',
      eligibility_notes: 'Basic software testing knowledge.',
      source_url: null,
      checked_at: null,
      listing_type: 'Demo',
      listing_status: 'Draft',
      requiredSkills: [skills[3], skills[2]],
      requiredSkillIds: ['skill-4', 'skill-3'],
    },
    {
      id: 'preview-3',
      title: 'UI/UX Design Intern',
      company_name: 'Creative Labs',
      career_path_id: 'career-3',
      career: careerPaths[2],
      description: 'Create user-friendly interfaces and prototypes.',
      eligibility_notes: 'Portfolio is an advantage.',
      source_url: null,
      checked_at: null,
      listing_type: 'Historical',
      listing_status: 'Archived',
      requiredSkills: [skills[4]],
      requiredSkillIds: ['skill-5'],
    },
    {
      id: 'preview-4',
      title: 'Junior React Developer',
      company_name: 'Innovate Lanka',
      career_path_id: 'career-1',
      career: careerPaths[0],
      description: 'Develop responsive web applications using React.',
      eligibility_notes: 'Knowledge of HTML, CSS and JavaScript.',
      source_url: 'https://example.com',
      checked_at: '2026-12-05',
      listing_type: 'Real',
      listing_status: 'Published',
      requiredSkills: [skills[0], skills[1], skills[2]],
      requiredSkillIds: ['skill-1', 'skill-2', 'skill-3'],
    },
  ];

  return { internships, careerPaths, skills };
}

export async function loadAll() {
  if (isAdminPreview()) {
    return getPreviewData();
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
  if (isAdminPreview()) throw new Error('Preview mode is read-only.');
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
  if (isAdminPreview()) throw new Error('Preview mode is read-only.');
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


