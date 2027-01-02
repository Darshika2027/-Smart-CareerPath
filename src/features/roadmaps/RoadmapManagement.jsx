import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, BookOpen, BriefcaseBusiness, Calendar, CheckCircle, Code2, GraduationCap,
  Info, Layers, ListOrdered, LogOut, Map as MapIcon, Menu, Palette, Pencil, Plus,
  RefreshCw, Search, ShieldCheck, Target, X, CircleAlert
} from 'lucide-react';
import RoadmapForm from './RoadmapForm.jsx';
import LearningStepManagement from './LearningStepManagement.jsx';
import LearningStepForm from './LearningStepForm.jsx';
import { roadmapService } from './roadmapService.js';
import { roadmapErrorMessage } from './roadmapApi.js';
import { adjacentPosition } from './roadmapValidation.js';
import './roadmaps.css';

function CareerIcon({ name }) {
  let Icon = BookOpen, tone = 'blue';
  if (name === 'Frontend Developer') Icon = Code2;
  if (name === 'UI/UX Designer') { Icon = Palette; tone = 'purple'; }
  if (name === 'QA Engineer') { Icon = ShieldCheck; tone = 'green'; }
  return <span className={'rm-icon rm-career-icon ' + tone} aria-hidden="true"><Icon size={32} strokeWidth={2}/></span>;
}

function StatusBadge({ active }) {
  return <span className={'rm-status ' + (active ? 'active' : 'inactive')}>{active ? <CheckCircle size={14}/> : <span className="rm-status-dot"/>}{active ? 'Active' : 'Inactive'}</span>;
}

function formatDate(value) {
  const date = value ? new Date(value) : null;
  return !date || Number.isNaN(date.getTime()) ? 'Not available'
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function Hero({ title, description, icon: Icon = MapIcon }) {
  return (
    <header className="rm-hero">
      <span className="rm-icon solid"><Icon size={36}/></span>
      <div className="rm-herocopy"><h1>{title}</h1><p>{description}</p></div>
      <div className="rm-hero-art" aria-hidden="true"><MapIcon size={100} strokeWidth={1.15}/></div>
    </header>
  );
}

function RoadmapDashboard({ roadmaps, busy, onCreate, onEdit, onManage, onRefresh }) {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const visible = roadmaps.filter(r => [r.title, r.career?.name, r.description].some(v => String(v || '').toLowerCase().includes(q)));
  return (
    <>
      <Hero title="Career Roadmap Management" description="Create and manage structured learning paths for supported career goals."/>
      <div className="rm-dashboard-head">
        <h2><Layers size={25}/> Available Career Roadmaps</h2>
        <button className="rm-btn primary" type="button" disabled={busy} onClick={onCreate}><Plus size={21}/> Create Roadmap</button>
      </div>
      <div className="rm-dashboard-tools">
        <label className="rm-search"><Search size={18}/><input aria-label="Search roadmaps" placeholder="Search roadmaps..." value={search} onChange={e => setSearch(e.target.value)}/></label>
        <span className="rm-muted">{visible.length} of {roadmaps.length} roadmaps</span>
        <button className="rm-btn secondary small" type="button" disabled={busy} onClick={onRefresh}><RefreshCw size={16}/> Refresh</button>
      </div>
      {!visible.length ? <div className="rm-panel rm-empty"><MapIcon size={34}/><h3>{q ? 'No matching roadmaps' : 'No roadmaps configured'}</h3><p>{q ? 'Try another search term.' : 'Create a roadmap for a supported career path.'}</p>
        <button type="button" className="rm-btn secondary" onClick={q ? () => setSearch('') : onCreate}>{q ? 'Clear search' : 'Create Roadmap'}</button></div> : (
        <div className="rm-cards">
          {visible.map(r => (
            <article key={r.id} className="rm-panel rm-roadmap-card">
              <div className="rm-cardheading"><CareerIcon name={r.career?.name}/>
                <div><h3>{r.title}</h3>{r.career?.name && r.title !== r.career.name && <p className="rm-cardcareer">{r.career.name}</p>}<StatusBadge active={r.is_active}/></div>
              </div>
              <p className="rm-card-description">{r.description || 'No description provided.'}</p>
              <div className="rm-cardmeta">
                <div><Layers size={18}/><strong>{r.steps.length} Learning {r.steps.length === 1 ? 'Step' : 'Steps'}</strong><small>{r.steps.filter(s => s.is_active).length} active</small></div>
                <div><Calendar size={18}/><span>Last Updated: {formatDate(r.updated_at)}</span></div>
              </div>
              <div className="rm-cardactions">
                <button type="button" className="rm-btn secondary" disabled={busy} onClick={() => onEdit(r.id)}><Pencil size={17}/> Edit Roadmap</button>
                <button type="button" className="rm-btn primary" disabled={busy} onClick={() => onManage(r.id)}><ListOrdered size={18}/> Manage Steps</button>
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="rm-note"><Info size={20}/><span><strong>Note:</strong> Only one active roadmap is allowed for each supported career path (Frontend Developer, UI/UX Designer, QA Engineer).</span></div>
    </>
  );
}

const listView = () => ({ page: 'list' });

export default function RoadmapManagement({ onLogout, onOpenSkills, onOpenInternships }) {
  const [careers, setCareers] = useState([]);
  const [roadmaps, setRoadmaps] = useState([]);
  const [view, setView] = useState(listView);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [notice, setNotice] = useState('');
  const [mobile, setMobile] = useState(false);
  const mutationLock = useRef(false);
  const requestId = useRef(0);
  const mounted = useRef(false);

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setLoadError('');
    try {
      const data = await roadmapService.loadAll();
      if (!mounted.current || requestId.current !== id) return;
      setCareers(data.careers);
      setRoadmaps(data.roadmaps);
    } catch (error) {
      if (!mounted.current || requestId.current !== id) return;
      setCareers([]);
      setRoadmaps([]);
      setLoadError(roadmapErrorMessage(error));
    } finally {
      if (mounted.current && requestId.current === id) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    reload();
    return () => { mounted.current = false; requestId.current += 1; };
  }, [reload]);

  const selected = roadmaps.find(r => r.id === view.roadmapId);
  const selectedStep = selected?.steps.find(s => s.id === view.stepId);
  const go = (next) => {
    if (mutationLock.current) return;
    setSaveError('');
    setNotice('');
    setView(next);
    setMobile(false);
  };
  const openList = () => go(listView());
  const openSteps = id => go({ page: 'steps', roadmapId: id });
  const openRoadmapForm = (id = null, from = 'list') => go({ page: 'roadmapForm', roadmapId: id, from });
  const openStepForm = step => go({ page: 'stepForm', roadmapId: selected.id, stepId: step?.id || null });

  async function mutate(action, message, nextView = null) {
    if (mutationLock.current || loading) return;
    mutationLock.current = true;
    setBusy(true);
    setSaveError('');
    setNotice('');
    try {
      const result = await action();
      if (!mounted.current) return;
      if (nextView) setView(typeof nextView === 'function' ? nextView(result) : nextView);
      setNotice(message);
      // The write has been confirmed; if this separate read fails, block stale views
      // and offer a retry without asking the user to repeat the successful write.
      await reload();
    } catch (error) {
      if (mounted.current) setSaveError(roadmapErrorMessage(error));
    } finally {
      mutationLock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  const saveRoadmap = values => mutate(
    () => roadmapService.saveRoadmap(values, selected?.id || null),
    selected ? 'Roadmap updated successfully.' : 'Roadmap created successfully.',
    result => view.from === 'steps' ? { page: 'steps', roadmapId: result.id } : listView()
  );
  const saveStep = values => mutate(
    () => roadmapService.saveStep(selected.id, values, selectedStep?.id || null),
    selectedStep ? 'Learning step updated successfully.' : 'Learning step added successfully.',
    { page: 'steps', roadmapId: selected.id }
  );
  const moveStep = (step, direction) => {
    const position = adjacentPosition(selected.steps, step.id, direction);
    if (position === null) return;
    mutate(() => roadmapService.saveStep(selected.id, { ...step, step_order: position }, step.id), 'Learning step order updated.');
  };
  const toggleStep = step => {
    if (!window.confirm(step.is_active
      ? 'Deactivate "' + step.title + '"? Existing completion records will be retained.'
      : 'Activate "' + step.title + '"? It will be included in the active roadmap again.')) return;
    mutate(() => roadmapService.saveStep(selected.id, { ...step, is_active: !step.is_active }, step.id),
      step.is_active ? 'Learning step deactivated.' : 'Learning step activated.');
  };

  const locked = busy || loading;
  return (
    <div className="rm-shell">
      {mobile && <button type="button" className="rm-overlay" aria-label="Close navigation" onClick={() => setMobile(false)}/>}
      <aside className={'rm-sidebar' + (mobile ? ' open' : '')}>
        <div className="rm-brand"><span><GraduationCap size={35}/></span><div><b>Smart<br/><em>CareerPath</em></b><small>LEARN / IMPROVE / GROW</small></div></div>
        <nav className="rm-nav" aria-label="Administrator navigation">
          <p>MANAGEMENT</p>
          <button type="button" disabled={busy} onClick={onOpenSkills}><Target size={20}/> Technical Skills</button>
          <button type="button" disabled={busy} onClick={onOpenInternships}><BriefcaseBusiness size={20}/> Internship Management</button>
          <button type="button" className="current" aria-current="page" disabled={busy} onClick={openList}><MapIcon size={20}/> Career Roadmaps</button>
        </nav>
        <div className="rm-sidebottom">
          <div className="rm-sideprofile"><span className="rm-avatar">A</span><span><strong>Administrator</strong><small>Smart CareerPath</small></span></div>
          <button type="button" disabled={busy} onClick={onLogout}><LogOut size={19}/> Logout</button>
        </div>
      </aside>
      <div className="rm-workspace">
        <header className="rm-topbar">
          <button type="button" className="rm-menubtn" aria-label="Open navigation" onClick={() => setMobile(v => !v)}><Menu size={24}/></button>
          <div className="rm-breadcrumb"><span>Admin</span><span>/</span><button type="button" onClick={openList} disabled={busy}>Career Roadmaps</button>
            {view.page !== 'list' && <><span>/</span><span>{view.page === 'roadmapForm' ? (view.roadmapId ? 'Edit Roadmap' : 'Create Roadmap') : selected?.career?.name || 'Learning Steps'}</span></>}
          </div>
          <div className="rm-topprofile"><span className="rm-avatar">A</span><div><strong>Administrator</strong><small>Smart CareerPath</small></div></div>
        </header>
        <main className="rm-content" aria-busy={locked}>
          {notice && <div className="rm-alert success" role="status"><CheckCircle size={20}/><span>{notice}</span><button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}><X size={18}/></button></div>}
          {saveError && <div className="rm-alert error" role="alert"><CircleAlert size={20}/><span>{saveError}</span><button type="button" aria-label="Dismiss error" onClick={() => setSaveError('')}><X size={18}/></button></div>}
          {loading ? <section className="rm-panel rm-empty" role="status"><RefreshCw className="rm-spin" size={28}/><h2>Loading career roadmaps...</h2></section>
            : loadError ? <section className="rm-panel rm-empty" role="alert"><CircleAlert size={34}/><h2>Unable to load career roadmaps</h2><p>{loadError}</p><button type="button" className="rm-btn primary" disabled={busy} onClick={reload}><RefreshCw size={18}/> Retry</button></section>
            : view.page !== 'list' && view.roadmapId && !selected ? <section className="rm-panel rm-empty"><h2>Roadmap no longer available</h2><button className="rm-btn secondary" type="button" onClick={openList}>Back to roadmaps</button></section>
            : view.page === 'list' ? <RoadmapDashboard roadmaps={roadmaps} busy={busy} onCreate={() => openRoadmapForm()} onEdit={id => openRoadmapForm(id)} onManage={openSteps} onRefresh={reload}/>
            : view.page === 'roadmapForm' ? <>
                <button type="button" className="rm-back" disabled={busy} onClick={() => view.from === 'steps' && selected ? openSteps(selected.id) : openList()}><ArrowLeft size={18}/> Back</button>
                <Hero title={selected ? 'Edit Career Roadmap' : 'Create Career Roadmap'} description="Set up a structured learning path for a supported career goal."/>
                <RoadmapForm key={selected?.id || 'new'} record={selected} careers={careers} roadmaps={roadmaps}
                  busy={busy} onSave={saveRoadmap} onCancel={() => view.from === 'steps' && selected ? openSteps(selected.id) : openList()} CareerIcon={CareerIcon} StatusBadge={StatusBadge}/>
              </>
            : view.page === 'steps' ? <>
                <button type="button" className="rm-back" disabled={busy} onClick={openList}><ArrowLeft size={18}/> All career roadmaps</button>
                <Hero title="Manage Learning Steps" description={'Configure the ordered learning path for ' + (selected.career?.name || selected.title) + '.'} icon={Layers}/>
                <LearningStepManagement roadmap={selected} busy={busy} onEditRoadmap={() => openRoadmapForm(selected.id, 'steps')} onAddStep={() => openStepForm(null)}
                  onEditStep={openStepForm} onMoveStep={moveStep} onToggleStep={toggleStep} CareerIcon={CareerIcon} StatusBadge={StatusBadge}/>
              </>
            : view.page === 'stepForm' && view.stepId && !selectedStep ? <section className="rm-panel rm-empty"><h2>Learning step no longer available</h2><button type="button" className="rm-btn secondary" onClick={() => openSteps(selected.id)}>Back to learning steps</button></section>
            : view.page === 'stepForm' ? <>
                <button type="button" className="rm-back" disabled={busy} onClick={() => openSteps(selected.id)}><ArrowLeft size={18}/> Manage learning steps</button>
                <LearningStepForm key={selectedStep?.id || 'new-step'} roadmap={selected} record={selectedStep} busy={busy} onSave={saveStep}
                  onCancel={() => openSteps(selected.id)} CareerIcon={CareerIcon}/>
              </> : null}
        </main>
      </div>
    </div>
  );
}
