import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive, Bell, BriefcaseBusiness, CheckCircle2, ChevronDown, ChevronLeft,
  ChevronRight, ChevronsLeft, ChevronsRight, Eye, FileText, GraduationCap,
  LayoutDashboard, LogOut, Menu, Pencil, Plus, RefreshCw, Search, Settings,
  ShieldCheck, Users, X, Target, BarChart3
} from "lucide-react";
import { loadAll, saveInternship, setStatus } from "./internshipService";
import InternshipForm from "./InternshipForm";
import InternshipDetailsPage from "./InternshipDetailsPage";
import "./internships.css";

const PAGE_SIZE = 6;
const STATUS_OPTIONS = ["All statuses", "Published", "Draft", "Archived"];
const TYPE_OPTIONS = ["All types", "Demo", "Real", "Historical"];

function StatCard({ icon: Icon, label, value, tone }) {
  return <article className="scp-stat-card">
    <div className={`scp-stat-icon ${tone}`}><Icon size={25}/></div>
    <div className="scp-stat-copy"><span>{label}</span><strong>{value}</strong></div>
  </article>;
}
const StatusBadge = ({value}) => <span className={`scp-badge status-${String(value || "Draft").toLowerCase()}`}>{value || "Draft"}</span>;
const TypeBadge = ({value}) => <span className={`scp-badge type-${String(value || "Demo").toLowerCase()}`}>{value || "Demo"}</span>;

export default function InternshipManagement({ onLogout }) {
  const [records, setRecords] = useState([]);
  const [careerPaths, setCareerPaths] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatusFilter] = useState("All statuses");
  const [type, setTypeFilter] = useState("All types");
  const [career, setCareerFilter] = useState("All career categories");
  const [page, setPage] = useState(1);
  const [screen, setScreen] = useState("list");
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await loadAll();
      setRecords(data.internships || []);
      setCareerPaths(data.careerPaths || []);
      setSkills(data.skills || []);
    } catch (e) { setError(e.message || "Unable to load internship records."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const stats = useMemo(() => ({
    total: records.length,
    published: records.filter(r => r.listing_status === "Published").length,
    draft: records.filter(r => r.listing_status === "Draft").length,
    archived: records.filter(r => r.listing_status === "Archived").length,
  }), [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter(r => {
      const haystack = [r.title, r.company_name, r.description, r.career?.name, ...(r.requiredSkills || []).map(s => s.name)].filter(Boolean).join(" ").toLowerCase();
      return (!q || haystack.includes(q))
        && (status === "All statuses" || r.listing_status === status)
        && (type === "All types" || r.listing_type === type)
        && (career === "All career categories" || r.career_path_id === career);
    });
  }, [records, search, status, type, career]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRecords = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [search, status, type, career]);

  async function save(values) {
    setSaving(true); setError(""); setNotice("");
    try {
      await saveInternship(values, editing?.id || null);
      setNotice(editing ? "Internship updated successfully." : "Internship created successfully.");
      setScreen("list"); setEditing(null); await refresh();
    } finally { setSaving(false); }
  }

  async function changeStatus(record, next) {
    if (next === "Published" && !window.confirm(`Publish "${record.title}"? It will become available to permitted student-facing pages.`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await setStatus(record.id, next);
      setNotice(`Internship ${next.toLowerCase()} successfully.`);
      setArchiveTarget(null); setViewing(null); await refresh();
    } catch (e) { setError(e.message || "Unable to update internship status."); }
    finally { setBusy(false); }
  }

  function openEdit(record) { setEditing(record); setScreen("form"); setViewing(null); }
  function openCreate() { setEditing(null); setScreen("form"); }
  function backToList() { setScreen("list"); setEditing(null); setViewing(null); }

  return <div className="scp-admin-shell">
    <aside className={`scp-sidebar ${mobileNav ? "open" : ""}`}>
      <div className="scp-brand"><div className="scp-brand-mark"><GraduationCap size={36}/></div><div><strong>SmartCareerPath</strong><small>LEARN · IMPROVE · GROW</small></div></div>
      <div className="scp-sidebar-label">ADMINISTRATOR PORTAL</div>
      <nav className="scp-side-nav">
        <button type="button"><LayoutDashboard/>Dashboard</button>
        <button type="button" className="active"><BriefcaseBusiness/>Internship Management</button>
        <button type="button"><Target/>Skill Catalogue</button>
        <button type="button"><ShieldCheck/>Security &amp; Access</button>
        <button type="button"><Settings/>Settings</button>
      </nav>
      <div className="scp-sidebar-bottom"><button type="button" className="scp-logout" onClick={onLogout}><LogOut/>Logout</button></div>
    </aside>
    {mobileNav && <button className="scp-mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation"/>}

    <main className="scp-main">
      <header className="scp-topbar">
        <button className="scp-mobile-menu" onClick={() => setMobileNav(v => !v)} aria-label="Toggle menu"><Menu/></button>
        <span className="scp-portal-title">Administrator Portal</span>
        <div className="scp-topbar-spacer"/>
        <button className="scp-notification" aria-label="Notifications"><Bell/><i/></button>
        <div className="scp-user-profile"><div className="scp-avatar">A</div><span><b>Administrator</b><small>Admin account</small></span><ChevronDown size={17}/></div>
      </header>

      {screen === "form" ? <InternshipForm internship={editing} careerPaths={careerPaths} skills={skills} saving={saving} onSave={save} onCancel={backToList}/> :
       screen === "details" && viewing ? <InternshipDetailsPage record={viewing} onBack={backToList} onEdit={() => openEdit(viewing)} onArchive={() => setArchiveTarget(viewing)}/> :
      <>
        <section className="scp-hero">
          <div className="scp-hero-copy"><div className="scp-hero-icon"><BriefcaseBusiness size={30}/></div><div><span className="scp-eyebrow">ADMINISTRATOR PORTAL</span><h1>Internship Management</h1><p>Manage internship opportunities.</p></div></div>
          <div className="scp-hero-art"><BriefcaseBusiness size={68}/><CheckCircle2 size={30}/></div>
        </section>
        {error && <div className="scp-alert scp-alert-error scp-page-alert">{error}<button onClick={() => setError("")}><X size={16}/></button></div>}
        {notice && <div className="scp-alert scp-alert-success scp-page-alert">{notice}<button onClick={() => setNotice("")}><X size={16}/></button></div>}
        <section className="scp-stats-grid">
          <StatCard icon={BriefcaseBusiness} label="Total Internships" value={loading ? "—" : stats.total} tone="blue"/>
          <StatCard icon={CheckCircle2} label="Published" value={loading ? "—" : stats.published} tone="green"/>
          <StatCard icon={FileText} label="Draft" value={loading ? "—" : stats.draft} tone="purple"/>
          <StatCard icon={Archive} label="Archived" value={loading ? "—" : stats.archived} tone="orange"/>
        </section>
        <section className="scp-records-panel">
          <div className="scp-panel-heading"><div><h2><BriefcaseBusiness size={22}/> Internship Opportunities</h2><p>Manage all internship records.</p></div><button className="scp-button scp-button-primary" onClick={openCreate}><Plus size={18}/> Add Internship</button></div>
          <div className="scp-filter-bar">
            <label className="scp-table-search"><Search size={18}/><input placeholder="Search internships..." value={search} onChange={e => setSearch(e.target.value)}/></label>
            <label className="scp-select-wrap"><span className="sr-only">Publication status</span><select value={status} onChange={e => setStatusFilter(e.target.value)}>{STATUS_OPTIONS.map(x => <option key={x}>{x}</option>)}</select></label>
            <label className="scp-select-wrap"><span className="sr-only">Listing type</span><select value={type} onChange={e => setTypeFilter(e.target.value)}>{TYPE_OPTIONS.map(x => <option key={x}>{x}</option>)}</select></label>
            <label className="scp-select-wrap"><span className="sr-only">Career category</span><select value={career} onChange={e => setCareerFilter(e.target.value)}><option>All career categories</option>{careerPaths.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          </div>
          <div className="scp-table-wrap"><table className="scp-table">
            <thead><tr><th>#</th><th>Internship Title</th><th>Organization</th><th>Career Category</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7"><div className="scp-table-state">Loading internship records...</div></td></tr> :
              pageRecords.length === 0 ? <tr><td colSpan="7"><div className="scp-table-state">No internships found.</div></td></tr> :
              pageRecords.map((r, i) => <tr key={r.id}>
                <td>{(currentPage - 1) * PAGE_SIZE + i + 1}</td>
                <td><div className="scp-title-cell"><b>{r.title}</b></div></td>
                <td>{r.company_name || "—"}</td><td>{r.career?.name || "Unavailable"}</td>
                <td><TypeBadge value={r.listing_type}/></td><td><StatusBadge value={r.listing_status}/></td>
                <td><div className="scp-row-actions">
                  <button title="View details" onClick={() => {setViewing(r);setScreen("details");}}><Eye size={17}/></button>
                  <button title="Edit" onClick={() => openEdit(r)}><Pencil size={17}/></button>
                  {r.listing_status !== "Archived" ? <button title="Archive" onClick={() => setArchiveTarget(r)}><Archive size={17}/></button> : <button title="Restore as Draft" onClick={() => changeStatus(r,"Draft")}><RefreshCw size={17}/></button>}
                </div></td>
              </tr>)}
            </tbody>
          </table></div>
          <div className="scp-table-footer"><span>Showing <b>{filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(currentPage * PAGE_SIZE, filtered.length)}</b> of <b>{filtered.length}</b> internships</span>
            <div className="scp-pagination">
              <button disabled={currentPage === 1} onClick={() => setPage(1)}><ChevronsLeft size={16}/></button>
              <button disabled={currentPage === 1} onClick={() => setPage(p => Math.max(1,p-1))}><ChevronLeft size={16}/></button>
              <span>Page {currentPage} of {totalPages}</span>
              <button disabled={currentPage === totalPages} onClick={() => setPage(p => Math.min(totalPages,p+1))}><ChevronRight size={16}/></button>
              <button disabled={currentPage === totalPages} onClick={() => setPage(totalPages)}><ChevronsRight size={16}/></button>
            </div>
          </div>
        </section>
      </>}
      <footer className="scp-page-footer">© {new Date().getFullYear()} SmartCareerPath <span>Administrator Portal</span></footer>
    </main>

    {archiveTarget && <div className="scp-modal-backdrop" role="presentation" onMouseDown={e => {if(e.target===e.currentTarget&&!busy)setArchiveTarget(null);}}>
      <section className="scp-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="scp-archive-title">
        <div className="scp-confirm-icon"><Archive size={28}/></div>
        <h2 id="scp-archive-title">Confirm Archive</h2>
        <p><b>{archiveTarget.title}</b> will be hidden from students while its information and skill associations are retained.</p>
        <div className="scp-confirm-actions"><button className="scp-button scp-button-light" onClick={() => setArchiveTarget(null)} disabled={busy}>Cancel</button><button className="scp-button scp-button-danger" onClick={() => changeStatus(archiveTarget,"Archived")} disabled={busy}><Archive size={16}/>{busy ? "Archiving..." : "Confirm Archive"}</button></div>
      </section>
    </div>}
  </div>;
}
