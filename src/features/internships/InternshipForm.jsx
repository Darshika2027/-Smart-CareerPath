import { useState } from 'react';

const empty = { title: '', company_name: '', career_path_id: '', description: '', source_url: '', checked_at: '', listing_type: 'Demo', listing_status: 'Draft' };

export function validate(v, skillIds, status) {
  const errors = [];
  if (!v.title?.trim()) errors.push('Enter a title.');
  if (!v.career_path_id) errors.push('Select a career category.');
  if (v.source_url && !/^https?:\/\/\S+\.\S+/i.test(v.source_url.trim())) errors.push('Source URL must start with http:// or https://');
  if (v.checked_at && !v.source_url?.trim()) errors.push('Verification needs a source URL.');
  if (status === 'Published') {
    if (!v.company_name?.trim()) errors.push('Enter the organization.');
    if (!v.description?.trim()) errors.push('Enter a description.');
    if (!skillIds.length) errors.push('Add at least one required skill.');
  }
  return errors;
}

export default function InternshipForm({ record, careers, skills, busy, onSave, onCancel }) {
  const [v, setV] = useState(() => {
    const start = { ...empty };
    if (record) Object.keys(empty).forEach((k) => { start[k] = String(record[k] ?? ''); });
    start.checked_at = start.checked_at.slice(0, 10);
    return start;
  });
  const [ids, setIds] = useState(record?.internship_skills.map((s) => s.skill_id) ?? []);
  const [errors, setErrors] = useState([]);
  const bind = (name) => ({ value: v[name], onChange: (e) => setV({ ...v, [name]: e.target.value }) });

  function submit(status) {
    const found = validate(v, ids, status);
    setErrors(found);
    if (found.length) return;
    const values = { ...v, listing_status: status };
    Object.keys(values).forEach((k) => { values[k] = values[k].trim() || null; });
    onSave(values, ids);
  }

  return (
    <form className="sc-card sc-form" onSubmit={(e) => { e.preventDefault(); submit(v.listing_status); }}>
      <h2>{record ? 'Edit Internship' : 'Create Internship'}</h2>
      <label>Title *<input placeholder="Enter internship title" {...bind('title')} /></label>
      <label>Organization *<input placeholder="Enter organization" {...bind('company_name')} /></label>
      <label>Career category *
        <select {...bind('career_path_id')}><option value="">Select category</option>{careers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </label>
      <label>Listing type *<select {...bind('listing_type')}><option>Demo</option><option>Real</option><option>Historical</option></select></label>
      <label className="wide">Description *<textarea rows="2" placeholder="Describe the role" {...bind('description')} /></label>
      <label>Location<input disabled placeholder="Not in database yet" /></label>
      <label>Publication status<select {...bind('listing_status')}><option>Draft</option><option>Published</option><option>Archived</option></select></label>
      <label className="wide">Required technical skills * (to publish)
        <div className="sc-skills">
          {ids.map((id) => <button type="button" className="sc-chip" key={id} onClick={(e) => { e.preventDefault(); setIds(ids.filter((x) => x !== id)); }}>{skills.find((s) => s.id === id)?.name} &times;</button>)}
          <select value="" onChange={(e) => e.target.value && setIds([...ids, skills.find((s) => String(s.id) === e.target.value).id])}>
            <option value="">+ Add skill</option>
            {skills.filter((s) => s.is_active !== false && !ids.includes(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </label>
      <label>Source URL<input placeholder="https://" {...bind('source_url')} /></label>
      <label>Verification details (date)<input type="date" {...bind('checked_at')} /></label>
      {errors.length > 0 && <div className="sc-msg error wide" role="alert">{errors.join(' ')}</div>}
      <button type="submit" className="sc-btn outline" disabled={busy}>{!record && v.listing_status === 'Draft' ? 'Save as Draft' : 'Save changes'}</button>
      <button type="button" className="sc-btn green" disabled={busy} onClick={() => submit('Published')}>Publish</button>
      {record && <button type="button" className="sc-btn wide" onClick={onCancel}>Cancel</button>}
    </form>
  );
}
