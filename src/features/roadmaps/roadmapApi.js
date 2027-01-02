import { SUPPORTED_CAREERS, orderSteps } from './roadmapValidation.js';

const ROADMAP_FIELDS = 'id,career_path_id,title,description,is_active,created_at,updated_at';
const STEP_FIELDS = 'id,roadmap_id,title,description,step_order,is_active,created_at,updated_at';

export function roadmapErrorMessage(error) {
  if (error?.code === '23505' && String(error.message).includes('scp21_one_active_roadmap')) {
    return 'Only one active roadmap is allowed for each career path. Deactivate the existing roadmap or save this one as inactive.';
  }
  if (error?.code === '42501' || error?.code === 'PGRST301') {
    return 'Administrator access is required. Sign in with an authorized account.';
  }
  return error?.message || 'Unable to complete the database operation. Please try again.';
}

function checked(result) {
  if (result.error) throw result.error;
  return result.data;
}

// The same trusted authorization helper used by the existing database policies.
// The database remains the final authority on access; no preview bypass is used.
export function createRoadmapService(client) {
  async function requireAdministrator() {
    const auth = checked(await client.auth.getUser());
    if (!auth?.user) throw new Error('Please sign in as an administrator.');
    const permitted = checked(await client.rpc('is_scp_admin'));
    if (permitted !== true) {
      const error = new Error('Administrator access is required.');
      error.code = '42501';
      throw error;
    }
  }

  async function readAll(table, fields, decorate = query => query) {
    const records = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const data = checked(await decorate(client.from(table).select(fields))
        .order('id', { ascending: true })
        .range(offset, offset + pageSize - 1)) || [];
      records.push(...data);
      if (data.length < pageSize) break;
    }
    return records;
  }

  async function loadAll() {
    await requireAdministrator();
    const [careers, roadmaps, steps] = await Promise.all([
      readAll('career_paths', 'id,name,is_active', q => q.in('name', SUPPORTED_CAREERS)),
      readAll('roadmaps', ROADMAP_FIELDS),
      readAll('roadmap_steps', STEP_FIELDS),
    ]);
    const careerMap = new Map(careers.map(c => [c.id, c]));
    const stepMap = new Map();
    for (const step of steps) {
      if (!stepMap.has(step.roadmap_id)) stepMap.set(step.roadmap_id, []);
      stepMap.get(step.roadmap_id).push(step);
    }
    return {
      careers: careers.sort((a, b) => SUPPORTED_CAREERS.indexOf(a.name) - SUPPORTED_CAREERS.indexOf(b.name)),
      roadmaps: roadmaps.map(r => ({
        ...r, career: careerMap.get(r.career_path_id) || null,
        steps: orderSteps(stepMap.get(r.id) || []),
      })).sort((a, b) => {
        const ai = SUPPORTED_CAREERS.indexOf(a.career?.name);
        const bi = SUPPORTED_CAREERS.indexOf(b.career?.name);
        return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || Number(b.is_active) - Number(a.is_active) || a.title.localeCompare(b.title);
      }),
    };
  }

  async function saveRoadmap(values, existingId = null) {
    await requireAdministrator();
    const title = values.title?.trim();
    if (!title) throw new Error('Roadmap title is required.');
    if (typeof values.is_active !== 'boolean') throw new Error('Choose a valid roadmap status.');
    const payload = {
      title,
      description: values.description?.trim() || null,
      is_active: values.is_active,
    };
    // Career assignment is immutable after creation so saved progress cannot migrate
    // to another career inadvertently. The database also restricts this column.
    const operation = existingId
      ? client.from('roadmaps').update(payload).eq('id', existingId)
      : client.from('roadmaps').insert({ ...payload, career_path_id: values.career_path_id });
    const record = checked(await operation.select(ROADMAP_FIELDS).single());
    if (!record?.id) throw new Error('The database did not confirm the roadmap save.');
    return record;
  }

  async function saveStep(roadmapId, values, existingId = null) {
    await requireAdministrator();
    if (!roadmapId || !values.title?.trim()) throw new Error('Roadmap and step title are required.');
    const position = Number(values.step_order);
    if (!Number.isSafeInteger(position) || position < 1) throw new Error('Invalid learning step position.');
    if (typeof values.is_active !== 'boolean') throw new Error('Choose a valid learning step status.');
    const id = checked(await client.rpc('scp21_save_step', {
      p_roadmap_id: roadmapId,
      p_step_id: existingId,
      p_title: values.title.trim(),
      p_description: values.description?.trim() || null,
      p_position: position,
      p_is_active: values.is_active,
    }));
    if (typeof id !== 'string' || !id) throw new Error('The database did not confirm the learning step save.');
    return id;
  }

  return { loadAll, saveRoadmap, saveStep };
}
