import { useEffect, useMemo, useState } from 'react';
import { X, Save, BriefcaseBusiness, Search, Check } from 'lucide-react';

const EMPTY_FORM = {
  title: '',
  company_name: '',
  career_path_id: '',
  description: '',
  eligibility_notes: '',
  source_url: '',
  verification_details: '',
  checked_at: '',
  listing_type: 'Demo',
  listing_status: 'Draft',
  skillIds: [],
};

export default function InternshipForm({ open, onClose, onSave, internship, careerPaths, skills, saving }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [skillSearch, setSkillSearch] = useState('');
  const [error, setError] = useState('');
  const isEditing = Boolean(internship?.id);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSkillSearch('');
    setForm(internship ? {
      title: internship.title || '',
      company_name: internship.company_name || '',
      career_path_id: internship.career_path_id || '',
      description: internship.description || '',
      eligibility_notes: internship.eligibility_notes || '',
      source_url: internship.source_url || '',
      verification_details: internship.verification_details || '',
      checked_at: internship.checked_at ? internship.checked_at.slice(0, 10) : '',
      listing_type: internship.listing_type || 'Demo',
      listing_status: internship.listing_status || 'Draft',
      skillIds: internship.requiredSkillIds || [],
    } : { ...EMPTY_FORM });
  }, [open, internship]);

  const filteredSkills = useMemo(() => {
    const term = skillSearch.trim().toLowerCase();
    return (skills || []).filter((skill) =>
      !term || `${skill.name} ${skill.category || ''}`.toLowerCase().includes(term)
    );
  }, [skills, skillSearch]);

  if (!open) return null;

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const toggleSkill = (id) => setForm((current) => ({
    ...current,
    skillIds: current.skillIds.includes(id)
      ? current.skillIds.filter((skillId) => skillId !== id)
      : [...current.skillIds, id],
  }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Enter an internship title.');
    if (!form.career_path_id) return setError('Select a career category.');
    if (form.listing_status === 'Published' && form.skillIds.length === 0) {
      return setError('Select at least one required technical skill before publishing.');
    }
    if (form.listing_type === 'Real' && form.listing_status === 'Published') {
      if (!form.source_url.trim()) return setError('A source URL is required for a published Real opportunity.');
      try {
        const url = new URL(form.source_url);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      } catch { return setError('Enter a valid HTTP or HTTPS source URL.'); }
      if (!form.verification_details.trim()) return setError('Enter the source verification details for this Real opportunity.');
      if (!form.checked_at) return setError('Select the date the source was checked.');
    }
    try {
      await onSave(form);
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this internship.');
    }
  };

  return (
    <div className="scp-modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="scp-modal" role="dialog" aria-modal="true" aria-labelledby="scp-form-title">
        <header className="scp-modal-header">
          <div className="scp-modal-heading-icon"><BriefcaseBusiness size={22} /></div>
          <div>
            <h2 id="scp-form-title">{isEditing ? 'Edit Internship' : 'Create Internship'}</h2>
            <p>{isEditing ? 'Update opportunity details and required skills.' : 'Add an opportunity to the internship catalogue.'}</p>
          </div>
          <button type="button" className="scp-icon-button" onClick={onClose} disabled={saving} aria-label="Close"><X size={20} /></button>
        </header>

        <form onSubmit={submit} className="scp-form">
          {error && <div className="scp-alert scp-alert-error" role="alert">{error}</div>}
          <div className="scp-form-grid">
            <label className="scp-field scp-field-full">
              <span>Internship Title <b>*</b></span>
              <input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Software Engineering Intern" maxLength={160} required />
            </label>
            <label className="scp-field">
              <span>Organization</span>
              <input value={form.company_name} onChange={(e) => update('company_name', e.target.value)} placeholder="Organization name" maxLength={160} />
            </label>
            <label className="scp-field">
              <span>Career Category <b>*</b></span>
              <select value={form.career_path_id} onChange={(e) => update('career_path_id', e.target.value)} required>
                <option value="">Select career category</option>
                {careerPaths.map((career) => <option key={career.id} value={career.id}>{career.name}</option>)}
              </select>
            </label>
            <label className="scp-field">
              <span>Listing Type <b>*</b></span>
              <select value={form.listing_type} onChange={(e) => update('listing_type', e.target.value)}>
                <option value="Demo">Demo</option><option value="Real">Real</option><option value="Historical">Historical</option>
              </select>
            </label>
            <label className="scp-field">
              <span>Publication Status <b>*</b></span>
              <select value={form.listing_status} onChange={(e) => update('listing_status', e.target.value)}>
                <option value="Draft">Draft</option><option value="Published">Published</option><option value="Archived">Archived</option>
              </select>
            </label>
            <label className="scp-field scp-field-full">
              <span>Description</span>
              <textarea rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Describe the internship opportunity..." maxLength={5000} />
            </label>
            <label className="scp-field scp-field-full">
              <span>Eligibility Notes</span>
              <textarea rows={2} value={form.eligibility_notes} onChange={(e) => update('eligibility_notes', e.target.value)} placeholder="Add eligibility information if available..." maxLength={2000} />
            </label>
            <label className="scp-field scp-field-full">
              <span>Source URL {form.listing_type === 'Real' && form.listing_status === 'Published' && <b>*</b>}</span>
              <input type="url" value={form.source_url} onChange={(e) => update('source_url', e.target.value)} placeholder="https://organization.example/careers" />
            </label>
            <label className="scp-field scp-field-full">
              <span>Verification Details {form.listing_type === 'Real' && form.listing_status === 'Published' && <b>*</b>}</span>
              <textarea rows={3} value={form.verification_details} onChange={(e) => update('verification_details', e.target.value)} placeholder="Describe how the source was verified (e.g. official careers page checked)." maxLength={2000} />
            </label>
            <label className="scp-field">
              <span>Source Checked Date {form.listing_type === 'Real' && form.listing_status === 'Published' && <b>*</b>}</span>
              <input type="date" value={form.checked_at} onChange={(e) => update('checked_at', e.target.value)} />
            </label>
          </div>

          <div className="scp-skills-picker">
            <div className="scp-skills-title">
              <div><strong>Required Technical Skills</strong><small>Select from the existing Skills Catalogue.</small></div>
              <span className="scp-selected-count">{form.skillIds.length} selected</span>
            </div>
            <div className="scp-skill-search"><Search size={17} /><input value={skillSearch} onChange={(e) => setSkillSearch(e.target.value)} placeholder="Search available skills..." /></div>
            <div className="scp-skill-options">
              {filteredSkills.length ? filteredSkills.map((skill) => {
                const selected = form.skillIds.includes(skill.id);
                return <button type="button" key={skill.id} className={`scp-skill-option ${selected ? 'selected' : ''}`} onClick={() => toggleSkill(skill.id)}>
                  <span className="scp-check-box">{selected && <Check size={13} />}</span>
                  <span>{skill.name}{skill.category && <small>{skill.category}</small>}</span>
                </button>;
              }) : <p className="scp-muted scp-empty-skills">No matching active skills found.</p>}
            </div>
            {form.listing_status === 'Published' && form.skillIds.length === 0 && <small className="scp-field-hint">At least one required skill is needed to publish.</small>}
          </div>

          <footer className="scp-form-footer">
            <button type="button" className="scp-button scp-button-light" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="scp-button scp-button-primary" disabled={saving}><Save size={17} />{saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Internship'}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
