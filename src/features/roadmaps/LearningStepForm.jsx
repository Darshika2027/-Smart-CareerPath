import { useState } from 'react';
import { BookOpen, Layers, Plus, Save, Info } from 'lucide-react';
import { validateStep } from './roadmapValidation.js';

export default function LearningStepForm({ roadmap, record, busy, onSave, onCancel, CareerIcon }) {
  const [values, setValues] = useState(() => record ? {
    title: record.title, description: record.description || '', step_order: record.step_order, is_active: record.is_active,
  } : { title: '', description: '', step_order: roadmap.steps.length + 1, is_active: true });
  const [errors, setErrors] = useState({});
  const change = (name, value) => {
    setValues(v => ({ ...v, [name]: value }));
    setErrors(e => ({ ...e, [name]: undefined }));
  };
  function submit(event) {
    event.preventDefault();
    const result = validateStep(values, roadmap.steps.length, !!record);
    setErrors(result);
    if (!Object.keys(result).length) {
      if (record?.is_active && !values.is_active && !window.confirm('Deactivate this step? Previous student completion records will be retained.')) return;
      onSave({ ...values, step_order: Number(values.step_order) });
    }
  }
  return (
    <form className="rm-formlayout rm-stepformlayout" onSubmit={submit} noValidate>
      <section className="rm-panel rm-formpanel">
        <div className="rm-preview-heading"><span className="rm-icon solid"><Layers size={32}/></span><div>
          <h1>{record ? 'Edit Learning Step' : 'Add Learning Step'}</h1>
          <p className="rm-muted">{record ? 'Update this step in' : 'Add a new step to'} the {roadmap.career?.name || roadmap.title} roadmap.</p>
        </div></div>
        <label className="rm-field">
          <span>Step Title <b>*</b></span>
          <input placeholder="Enter learning step title (e.g., Learn HTML & CSS)" value={values.title} disabled={busy}
            aria-invalid={!!errors.title} onChange={e => change('title', e.target.value)} />
          {errors.title && <small className="rm-field-error" role="alert">{errors.title}</small>}
        </label>
        <label className="rm-field">
          <span>Description</span>
          <textarea rows={5} placeholder="Describe what the student will learn in this step..." disabled={busy}
            value={values.description} onChange={e => change('description', e.target.value)}/>
        </label>
        <div className="rm-stepfields">
          <label className="rm-field">
            <span>Position <b>*</b></span>
            <input type="number" min="1" max={record ? roadmap.steps.length : roadmap.steps.length + 1} step="1"
              value={values.step_order} disabled={busy} aria-invalid={!!errors.step_order}
              onChange={e => change('step_order', e.target.value)}/>
            {errors.step_order && <small className="rm-field-error" role="alert">{errors.step_order}</small>}
          </label>
          <div>
            <label className="rm-switchrow">
              <input type="checkbox" role="switch" checked={values.is_active} disabled={busy} onChange={e => change('is_active', e.target.checked)}/>
              <span>Active step</span>
            </label>
            <p className="rm-muted rm-switchhelp">Inactive steps are excluded from current progress calculations, but historical progress is preserved.</p>
            {errors.is_active && <small className="rm-field-error">{errors.is_active}</small>}
          </div>
        </div>
        <div className="rm-formactions rm-formfooter">
          <button type="button" className="rm-btn secondary" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="submit" className="rm-btn primary" disabled={busy}>{record ? <Save size={18}/> : <Plus size={18}/>}
            {busy ? 'Saving...' : 'Save Learning Step'}
          </button>
        </div>
      </section>
      <aside className="rm-panel rm-step-preview">
        <CareerIcon name={roadmap.career?.name}/>
        <div><h2>{roadmap.title}</h2><span className="rm-career-label"><BookOpen size={16}/> Current steps: {roadmap.steps.length}</span>
          <p className="rm-help"><Info size={16}/> {roadmap.steps.filter(s => s.is_active).length} active steps</p>
        </div>
      </aside>
    </form>
  );
}
