import { supabase } from '../../lib/supabaseClient';

const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export async function loadAll() {
  const [internships, careers, skills] = await Promise.all([
    supabase.from('internships').select('*, internship_skills(skill_id)').order('title').then(check),
    supabase.from('career_paths').select('*').order('name').then(check).then((rows) => rows.filter((r) => r.is_active !== false)),
    supabase.from('skills').select('*').order('name').then(check),
  ]);
  return { internships, careers, skills };
}

const updateRow = (id, values) =>
  supabase.from('internships').update(values).eq('id', id).select().single().then(check);

// Order matters: new rows start as Draft, and status changes only after skills are saved.
export async function saveInternship(id, values, skillIds, oldStatus) {
  const { listing_status, ...fields } = values;
  const row = id
    ? await updateRow(id, fields)
    : await supabase.from('internships').insert({ ...fields, listing_status: 'Draft' }).select().single().then(check);

  try {
    if (skillIds.length) {
      check(await supabase.from('internship_skills').upsert(
        skillIds.map((skill_id) => ({ internship_id: row.id, skill_id })),
        { onConflict: 'internship_id,skill_id', ignoreDuplicates: true }
      ));
    }
    let removal = supabase.from('internship_skills').delete().eq('internship_id', row.id);
    if (skillIds.length) removal = removal.not('skill_id', 'in', `(${skillIds.join(',')})`);
    check(await removal);
    if (listing_status !== (oldStatus || 'Draft')) await updateRow(row.id, { listing_status });
  } catch (e) {
    e.savedId = row.id;
    throw e;
  }
}

export const setStatus = (id, listing_status) => updateRow(id, { listing_status });
