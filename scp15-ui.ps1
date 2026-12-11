$dir = "src\features\internships"
if (!(Test-Path $dir)) { Write-Host "Run this inside SmartCareerPath_Repo" -ForegroundColor Red; exit 1 }
Copy-Item $dir "$env:USERPROFILE\Desktop\internships-backup-$(Get-Date -Format HHmmss)" -Recurse

Set-Content "$dir\AdminInternshipsPage.jsx" -Encoding UTF8 -Value @'
import InternshipManagement from "./InternshipManagement";
export default function AdminInternshipsPage({ onLogout }) {
  return <InternshipManagement onLogout={onLogout} />;
}
'@

Set-Content "$dir\InternshipForm.jsx" -Encoding UTF8 -Value @'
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
    if (record) Object.keys(empty).forEach((k) => { start[k] = record[k] ?? ''; });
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
          <select value="" onChange={(e) => e.target.value && setIds([...ids, e.target.value])}>
            <option value="">+ Add skill</option>
            {skills.filter((s) => s.is_active && !ids.includes(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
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
'@

Set-Content "$dir\InternshipManagement.jsx" -Encoding UTF8 -Value @'
import { useEffect, useState } from 'react';
import { Home, User, Briefcase, FileText, Target, BookOpen, MapPin, Shield, Settings, LogOut, Search, Bell, GraduationCap, Upload, Plus, Pencil, Trash2, ArrowUp, CheckCircle2, Archive } from 'lucide-react';
import { loadAll, saveInternship, setStatus } from './internshipService';
import InternshipForm, { validate } from './InternshipForm';
import './internships.css';

const NAV = [['Dashboard', Home], ['My Profile & Skills', User], ['Career Path', Briefcase], ['Internships', FileText], ['Skill Matching', Target], ['Learning Resources', BookOpen], ['Roadmap', MapPin], ['Security & Access', Shield], ['Settings', Settings]];
const STATUSES = ['Published', 'Draft', 'Archived'];
const TYPES = ['Demo', 'Real', 'Historical'];

function Donut({ title, labels, counts, colors }) {
  const total = counts.reduce((a, b) => a + b, 0);
  let end = 0;
  const stops = counts.map((n, i) => { const from = end; end += total ? (n * 100) / total : 0; return `${colors[i]} ${from}% ${end}%`; });
  return (
    <div className="sc-card">
      <h2>{title}</h2>
      <div className="sc-donutrow">
        <div className="sc-donut" style={{ background: total ? `conic-gradient(${stops})` : '#e5e7eb' }}><span><b>{total}</b>Total</span></div>
        <div className="sc-legend">{labels.map((l, i) => <p key={l}><i style={{ background: colors[i] }} />{l}<b>{counts[i]}</b></p>)}</div>
      </div>
    </div>
  );
}

export default function InternshipManagement({ onLogout }) {
  const [data, setData] = useState({ internships: [], careers: [], skills: [] });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [formKey, setFormKey] = useState(0);

  const refresh = () => loadAll().then(setData).catch((e) => setMsg({ error: true, text: `Could not load data. ${e.message}` }));
  useEffect(() => { refresh(); }, []);
  const openForm = (r) => { setEditing(r); setFormKey((k) => k + 1); };

  async function run(action, text) {
    setBusy(true);
    setMsg(null);
    try {
      await action();
      setMsg({ text });
      openForm(null);
    } catch (e) {
      setMsg({ error: true, text: `${e.savedId ? 'Only part was saved. Check the record before retrying.' : 'Nothing was saved.'} ${e.message}` });
      if (e.savedId) openForm(null);
    }
    await refresh();
    setBusy(false);
  }

  const { internships, careers, skills } = data;
  const count = (key, value) => internships.filter((r) => r[key] === value).length;
  const nameOf = (list, id) => list.find((x) => x.id === id)?.name ?? '';
  const most = Math.max(1, ...careers.map((c) => count('career_path_id', c.id)));
  const rows = internships.filter((r) => (filter === 'All' || r.listing_status === filter) &&
    `${r.title} ${r.company_name} ${r.internship_skills.map((s) => nameOf(skills, s.skill_id)).join(' ')}`.toLowerCase().includes(query.toLowerCase()));

  function publish(r) {
    const errors = validate(r, r.internship_skills, 'Published');
    if (errors.length) return setMsg({ error: true, text: errors.join(' ') });
    run(() => setStatus(r.id, 'Published'), 'Internship published.');
  }

  function exportCsv() {
    const cell = (x) => `"${String(x ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const lines = [['Title', 'Organization', 'Category', 'Type', 'Status'], ...rows.map((r) => [r.title, r.company_name, nameOf(careers, r.career_path_id), r.listing_type, r.listing_status])];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.map((l) => l.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = 'internships.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const cards = [['Total Internships', internships.length, Briefcase, '#2563eb'], ['Published', count('listing_status', 'Published'), CheckCircle2, '#16a34a'], ['Draft', count('listing_status', 'Draft'), FileText, '#d97706'], ['Archived', count('listing_status', 'Archived'), Archive, '#7c3aed']];

  return (
    <div className="sc">
      <aside className="sc-side">
        <div className="sc-brand"><GraduationCap size={38} /><b>Smart<br />CareerPath</b></div>
        <small>Learn &bull; Improve &bull; Grow</small>
        {NAV.map(([label, Icon]) => <div key={label} className={`sc-nav ${label === 'Internships' ? 'on' : ''}`}><Icon size={18} />{label}</div>)}
        <button className="sc-nav sc-logout" onClick={onLogout}><LogOut size={18} />Logout</button>
      </aside>

      <main className="sc-main">
        <div className="sc-top">
          <div className="sc-search"><Search size={17} /><input placeholder="Search internships, skills, or resources..." value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          <div className="sc-user"><Bell size={20} /><span className="sc-avatar">AD</span><div><b>Admin User</b><br />Administrator</div></div>
        </div>

        <header className="sc-hero">
          <span className="sc-heroicon"><Briefcase /></span>
          <div className="grow"><h1>Internship Management <em>v2.4 Active</em></h1><p>Create, update, publish and archive internship opportunities for students.</p></div>
          <button className="sc-btn dark" onClick={exportCsv}><Upload size={15} />Export</button>
          <button className="sc-btn grad" onClick={() => openForm(null)}><Plus size={15} />New Internship</button>
        </header>
        {msg && <div className={`sc-msg ${msg.error ? 'error' : ''}`} role="status">{msg.text}</div>}

        <div className="sc-stats">
          {cards.map(([label, n, Icon, color]) => (
            <div className="sc-card sc-stat" key={label}>
              <span style={{ color, background: `${color}22` }}><Icon /></span>
              <div className="grow">{label}<b>{n}</b></div>
              <progress style={{ accentColor: color }} value={n} max={internships.length || 1} />
            </div>
          ))}
        </div>

        <div className="sc-charts">
          <div className="sc-card">
            <h2>Internships by career category</h2>
            <div className="sc-bars">
              {careers.map((c) => <div key={c.id}><b>{count('career_path_id', c.id)}</b><span style={{ height: (count('career_path_id', c.id) * 80) / most }} /><small>{c.name}</small></div>)}
            </div>
          </div>
          <Donut title="Publication Status" labels={STATUSES} counts={STATUSES.map((s) => count('listing_status', s))} colors={['#22c55e', '#f59e0b', '#8b5cf6']} />
          <Donut title="Listing Type" labels={TYPES} counts={TYPES.map((t) => count('listing_type', t))} colors={['#6366f1', '#0ea5e9', '#f97360']} />
        </div>

        <div className="sc-body">
          <section className="sc-card">
            <h2>Internship Records</h2>
            <div className="sc-tabs">{['All', ...STATUSES].map((f) => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
            <div className="sc-scroll">
              <table>
                <thead><tr><th>Internship</th><th>Career category</th><th>Required skills</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td><div className="sc-name"><i>{r.title[0]}</i><div><b>{r.title}</b><small>{r.listing_type === 'Real' && !(r.source_url && r.checked_at) ? 'Source not verified' : r.company_name}</small></div></div></td>
                      <td>{nameOf(careers, r.career_path_id)}</td>
                      <td>{r.internship_skills.map((s) => <span className="sc-chip" key={s.skill_id}>{nameOf(skills, s.skill_id)}</span>)}</td>
                      <td><span className={`sc-badge ${r.listing_type}`}>{r.listing_type}</span></td>
                      <td><span className={`sc-badge ${r.listing_status}`}>{r.listing_status}</span></td>
                      <td className="sc-actions">
                        <button title="Edit" disabled={busy} onClick={() => openForm(r)}><Pencil size={14} /></button>
                        {r.listing_status === 'Draft' && <button title="Publish" disabled={busy} onClick={() => publish(r)}><ArrowUp size={14} /></button>}
                        {r.listing_status !== 'Archived' && <button title="Archive" disabled={busy} onClick={() => window.confirm(`Archive "${r.title}"?`) && run(() => setStatus(r.id, 'Archived'), 'Internship archived.')}><Trash2 size={14} /></button>}
                      </td>
                    </tr>
                  ))}
                  {!rows.length && <tr><td colSpan="6">No internships found.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <InternshipForm key={formKey} record={editing} careers={careers} skills={skills} busy={busy} onCancel={() => openForm(null)}
            onSave={(values, ids) => run(() => saveInternship(editing?.id, values, ids, editing?.listing_status), 'Internship saved.')} />
        </div>
      </main>
    </div>
  );
}
'@

Set-Content "$dir\internships.css" -Encoding UTF8 -Value @'
#root { width: 100%; max-width: none; margin: 0; padding: 0; }
.sc { display: flex; width: 100%; min-height: 100vh; background: #eef2fb; color: #0f172a; font: 13px Poppins, system-ui, sans-serif; text-align: left; }
.sc * { box-sizing: border-box; }
.sc h1, .sc h2, .sc p { margin: 0; color: inherit; }
.sc h2 { font-size: 15px; margin-bottom: 10px; }
.sc button { cursor: pointer; font: inherit; }
.sc .grow { flex: 1; }
.sc-side { width: 200px; flex-shrink: 0; background: #04184a; color: #fff; padding: 24px 10px; display: flex; flex-direction: column; gap: 6px; }
.sc-brand { display: flex; gap: 10px; align-items: center; font-size: 17px; }
.sc-side small { text-align: center; margin-bottom: 18px; }
.sc-nav { display: flex; gap: 12px; align-items: center; padding: 11px 14px; border-radius: 8px; }
.sc-nav.on { background: #1d5fd1; }
.sc .sc-logout { margin-top: 30px; background: none; border: 0; color: #fff; }
.sc-main { flex: 1; min-width: 0; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
.sc-top, .sc-user, .sc-hero, .sc-stat, .sc-search, .sc-donutrow, .sc-name { display: flex; align-items: center; gap: 12px; }
.sc-top { justify-content: space-between; }
.sc-search { background: #fff; border: 1px solid #cbd5e1; border-radius: 22px; padding: 10px 18px; width: 50%; }
.sc-search input { border: 0; outline: 0; flex: 1; background: none; color: inherit; }
.sc-avatar { width: 42px; height: 42px; border-radius: 50%; background: #0b2a6b; color: #fff; display: grid; place-items: center; }
.sc-hero { background: linear-gradient(100deg, #081747, #1e3a8a); color: #fff; padding: 16px 20px; border-radius: 12px; flex-wrap: wrap; }
.sc-hero h1 { font-size: 24px; }
.sc-hero em { font-size: 11px; font-style: normal; background: #ffffff22; padding: 3px 10px; border-radius: 10px; }
.sc-heroicon { padding: 10px; border-radius: 10px; background: #4f46e5; display: flex; }
.sc-btn { display: inline-flex; justify-content: center; align-items: center; gap: 6px; padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; }
.sc-btn.dark { background: #ffffff1a; color: #fff; }
.sc-btn.grad { background: linear-gradient(90deg, #2563eb, #7c3aed); color: #fff; }
.sc-btn.outline { color: #1d4ed8; }
.sc-btn.green { background: #15803d; border-color: #15803d; color: #fff; }
.sc-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; box-shadow: 0 2px 8px #0f172a0d; }
.sc-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.sc-stat > span { padding: 10px; border-radius: 10px; display: flex; }
.sc-stat b { display: block; font-size: 22px; }
.sc-stat progress { width: 60px; height: 8px; }
.sc-charts { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 12px; }
.sc-bars { display: flex; align-items: flex-end; text-align: center; gap: 8px; min-height: 120px; }
.sc-bars div { flex: 1; }
.sc-bars span { display: block; width: 24px; margin: 4px auto; border-radius: 5px 5px 0 0; background: linear-gradient(#38bdf8, #8b5cf6); }
.sc-bars small { display: block; }
.sc-donut { width: 104px; height: 104px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; }
.sc-donut span { width: 78px; height: 78px; border-radius: 50%; background: #fff; display: flex; flex-direction: column; justify-content: center; align-items: center; }
.sc-donut b { font-size: 22px; }
.sc-legend { flex: 1; }
.sc-legend p { display: flex; align-items: center; gap: 7px; margin: 6px 0; }
.sc-legend i { width: 9px; height: 9px; border-radius: 50%; }
.sc-legend b { margin-left: auto; }
.sc-body { display: grid; grid-template-columns: minmax(0, 2.1fr) minmax(290px, 1fr); gap: 12px; align-items: start; }
.sc-tabs button { border: 0; background: #f1f5f9; color: #0f172a; padding: 7px 16px; }
.sc-tabs button.on { background: #fff; color: #1d4ed8; font-weight: 700; box-shadow: 0 1px 5px #0003; border-radius: 8px; }
.sc-scroll { overflow-x: auto; }
.sc table { width: 100%; border-collapse: collapse; }
.sc th, .sc td { padding: 9px 6px; border-bottom: 1px solid #e2e8f0; text-align: left; }
.sc-name i { width: 28px; height: 28px; border-radius: 7px; background: #ede9fe; display: grid; place-items: center; font-style: normal; font-weight: 700; }
.sc-name small { display: block; color: #64748b; }
.sc .sc-chip, .sc-badge { display: inline-block; margin: 2px; padding: 3px 9px; border: 0; border-radius: 7px; background: #dbeafe; color: #1e3a8a; font-size: 11px; }
.sc-badge.Demo { background: #ede9fe; color: #6d28d9; }
.sc-badge.Published { background: #dcfce7; color: #166534; }
.sc-badge.Draft { background: #fef3c7; color: #92400e; }
.sc-badge.Historical { background: #ffedd5; color: #9a3412; }
.sc-badge.Archived { background: #e5e7eb; color: #374151; }
.sc-actions { white-space: nowrap; }
.sc-actions button { padding: 5px 7px; margin-right: 4px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; color: #0f172a; }
.sc-form { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
.sc-form h2, .sc-form .wide { grid-column: 1 / -1; }
.sc-form label { font-weight: 600; min-width: 0; }
.sc-form input, .sc-form select, .sc-form textarea { display: block; width: 100%; margin-top: 4px; padding: 7px; border: 1px solid #cbd5e1; border-radius: 7px; background: #fff; color: #0f172a; font: inherit; font-weight: 400; }
.sc-skills { display: flex; flex-wrap: wrap; align-items: center; }
.sc-skills select { width: auto; margin: 2px; }
.sc-msg { padding: 9px 12px; border-radius: 8px; background: #dcfce7; color: #166534; }
.sc-msg.error { background: #fee2e2; color: #991b1b; }
@media (max-width: 1100px) { .sc-side { display: none; } .sc-charts, .sc-body { grid-template-columns: minmax(0, 1fr); } .sc-stats { grid-template-columns: 1fr 1fr; } }
'@
Write-Host "UI updated." -ForegroundColor Green