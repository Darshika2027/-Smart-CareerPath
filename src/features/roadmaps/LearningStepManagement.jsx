import { ArrowDown, ArrowUp, CheckCircle, Ban, Pencil, Plus, Layers, Info, ListOrdered } from 'lucide-react';
import { adjacentPosition } from './roadmapValidation.js';

export default function LearningStepManagement({ roadmap, busy, onEditRoadmap, onAddStep, onEditStep, onMoveStep, onToggleStep, CareerIcon, StatusBadge }) {
  return (
    <>
      <section className="rm-panel rm-roadmap-summary">
        <CareerIcon name={roadmap.career?.name}/>
        <div className="rm-summary-copy">
          <div className="rm-captionrow"><h2>{roadmap.title}</h2><StatusBadge active={roadmap.is_active}/></div>
          <p>{roadmap.description || 'No description provided.'}</p>
        </div>
        <div className="rm-summary-actions">
          <button className="rm-btn secondary" type="button" disabled={busy} onClick={onEditRoadmap}><Pencil size={17}/> Edit Roadmap</button>
          <button className="rm-btn primary" type="button" disabled={busy} onClick={onAddStep}><Plus size={20}/> Add Learning Step</button>
        </div>
      </section>
      <section className="rm-panel rm-tablepanel">
        <div className="rm-sectionheading">
          <h2><ListOrdered size={22}/> Learning Steps ({roadmap.steps.length})</h2>
          <small>{roadmap.steps.filter(s => s.is_active).length} active</small>
        </div>
        {!roadmap.steps.length ? <div className="rm-empty"><Layers size={30}/><h3>No learning steps yet</h3><p>Add the first step to build this roadmap.</p><button type="button" className="rm-btn primary" disabled={busy} onClick={onAddStep}><Plus size={17}/> Add Learning Step</button></div> : (
          <div className="rm-table-scroll">
            <table className="rm-table">
              <thead><tr><th>Order</th><th>Learning Step</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{roadmap.steps.map(step => (
                <tr key={step.id}>
                  <td><span className="rm-order">{step.step_order}</span></td>
                  <td><strong>{step.title}</strong></td>
                  <td className="rm-descriptioncell">{step.description || 'Not provided'}</td>
                  <td><StatusBadge active={step.is_active}/></td>
                  <td><div className="rm-rowactions">
                    <button type="button" className="rm-iconbtn" title="Edit step" aria-label={'Edit '+step.title} disabled={busy} onClick={() => onEditStep(step)}><Pencil size={16}/></button>
                    <button type="button" className="rm-iconbtn" title="Move up" aria-label={'Move '+step.title+' up'} disabled={busy || adjacentPosition(roadmap.steps, step.id, -1) === null} onClick={() => onMoveStep(step, -1)}><ArrowUp size={17}/></button>
                    <button type="button" className="rm-iconbtn" title="Move down" aria-label={'Move '+step.title+' down'} disabled={busy || adjacentPosition(roadmap.steps, step.id, 1) === null} onClick={() => onMoveStep(step, 1)}><ArrowDown size={17}/></button>
                    <button type="button" className={'rm-btn small '+(step.is_active ? 'danger' : 'success')} disabled={busy} onClick={() => onToggleStep(step)}>{step.is_active ? <Ban size={16}/> : <CheckCircle size={16}/>} {step.is_active ? 'Deactivate' : 'Activate'}</button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <div className="rm-note"><Info size={18}/><span>Deactivating a step preserves historical student progress. Students see active steps in their configured order.</span></div>
      </section>
    </>
  );
}
