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
