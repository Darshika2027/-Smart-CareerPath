import { useState } from 'react';
import { Eye, Save, Info } from 'lucide-react';
import { validateRoadmap } from './roadmapValidation.js';

export default function RoadmapForm({ record, careers, roadmaps, onSave, onCancel, busy, CareerIcon, StatusBadge }) {
  const [values, setValues] = useState(() => record ? {
    career_path_id: record.career_path_id, title: record.title, description: record.description || '', is_active: record.is_active,
  } : { career_path_id: '', title: '', description: '', is_active: true });
  const [errors, setErrors] = useState({});
  const career = careers.find(c => c.id === values.career_path_id) || record?.career;
  const duplicate = values.is_active && roadmaps.some(r => r.career_path_id === values.career_path_id && r.is_active && r.id !== record?.id);
  const change = (name, value) => {
    setValues(v => ({ ...v, [name]: value }));
    setErrors(e => ({ ...e, [name]: undefined, ...(name === 'career_path_id' ? { is_active: undefined } : {}) }));
  };
  function submit(event) {
    event.preventDefault();
    const result = validateRoadmap(values, careers, roadmaps, record?.id);
    setErrors(result);
    if (!Object.keys(result).length) {
      if (record?.is_active && !values.is_active && !window.confirm('Deactivate this roadmap? It will no longer be shown to students. Existing learning steps and saved progress are retained.')) return;
      onSave(values);
    }
  }
  return (
    <form className="rm-formlayout" onSubmit={submit} noValidate>
      <section className="rm-panel rm-formpanel">
        <h2>Roadmap Details</h2>
        <p className="rm-muted">Provide the main information for the career roadmap.</p>
        <label className="rm-field">
          <span>Career Path <b>*</b></span>
          <select value={values.career_path_id} disabled={!!record || busy}
            aria-invalid={!!errors.career_path_id} onChange={e => change('career_path_id', e.target.value)}>
            <option value="">Select a career path</option>
            {careers.filter(c => c.is_active || c.id === record?.career_path_id).map(c => <option key={c.id} value={c.id}>{c.name}{c.is_active ? '' : ' (Inactive)'}</option>)}
          </select>
          {errors.career_path_id && <small className="rm-field-error">{errors.career_path_id}</small>}
          {record && <small className="rm-muted">Career path is fixed after creation to preserve step and progress links.</small>}
        </label>
        <label className="rm-field">
          <span>Roadmap Title <b>*</b></span>
          <input placeholder="Enter roadmap title" value={values.title} disabled={busy}
            aria-invalid={!!errors.title} onChange={e => change('title', e.target.value)} />
          {errors.title && <small className="rm-field-error">{errors.title}</small>}
        </label>
        <label className="rm-field">
          <span>Description</span>
          <textarea rows={5} placeholder="Enter a short description of this career roadmap..." disabled={busy}
            value={values.description} onChange={e => change('description', e.target.value)} />
        </label>
        <label className="rm-switchrow">
          <span>Active roadmap</span>
          <input type="checkbox" role="switch" checked={values.is_active} disabled={busy}
            onChange={e => change('is_active', e.target.checked)} />
        </label>
        <p className="rm-help"><Info size={17}/> Only one active roadmap is allowed for each career path.</p>
        {(errors.is_active || duplicate) && <p className="rm-field-error" role="alert">{errors.is_active || 'An active roadmap already exists for this career. Turn off Active roadmap to create an inactive roadmap.'}</p>}
      </section>
      <div className="rm-previewcol">
        <section className="rm-panel rm-previewpanel">
          <div className="rm-preview-heading"><span className="rm-icon blue"><Eye size={25}/></span><div><h2>Roadmap Preview</h2><p className="rm-muted">A preview of how the roadmap information will appear to students.</p></div></div>
          <div className="rm-previewcard">
            <CareerIcon name={career?.name}/>
            <div className="rm-preview-copy">
              <span className="rm-career-label">{career?.name || 'Career path'}</span>
              <h3>{values.title.trim() || 'Roadmap Title'}</h3>
              <p>{values.description.trim() || 'Roadmap description will appear here.'}</p>
              <StatusBadge active={values.is_active}/>
            </div>
          </div>
        </section>
        <div className="rm-formactions">
          <button type="button" className="rm-btn secondary" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="submit" className="rm-btn primary" disabled={busy}><Save size={18}/>{busy ? 'Saving...' : 'Save Roadmap'}</button>
        </div>
      </div>
    </form>
  );
}
