import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleAlert,
  ClipboardList,
  Edit3,
  Eye,
  FileText,
  Filter,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Map as MapIcon,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Target,
  Users,
  X,
  ChartColumn,
  ChartPie,
  Activity
} from 'lucide-react';
import InternshipForm from './InternshipForm';
import { loadAll, saveInternship, setStatus } from './internshipService';
import './internships.css';

const PAGE_SIZE = 6;
const CURRENT_YEAR = new Date().getFullYear();
const STATUS_OPTIONS = ['All Status', 'Published', 'Draft', 'Archived'];
const TYPE_OPTIONS = ['All Listing Types', 'Real', 'Demo', 'Historical'];

function formatDate(value) {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function StatCard({ icon: Icon, label, value, tone, note }) {
  return <article className="scp-stat-card">
    <div className={`scp-stat-icon ${tone}`}><Icon size={25} /></div>
    <div className="scp-stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
    <div className={`scp-stat-track ${tone}`}><i /></div>
  </article>;
}

function StatusBadge({ value }) {
  return <span className={`scp-badge status-${String(value || 'draft').toLowerCase()}`}>{value || 'Draft'}</span>;
}

function TypeBadge({ value }) {
  return <span className={`scp-badge type-${String(value || 'demo').toLowerCase()}`}>{value || 'Demo'}</span>;
}

export default function InternshipManagement({ onLogout, onOpenSkills, onOpenRoadmaps }) {
  const [records, setRecords] = useState([]);
  const [careerPaths, setCareerPaths] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [typeFilter, setTypeFilter] = useState('All Listing Types');
  const [careerFilter, setCareerFilter] = useState('All Career Categories');
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState('records');
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [viewRecord, setViewRecord] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [busyRecordId, setBusyRecordId] = useState(null);

  const refresh = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setPageError('');
    try {
      const result = await loadAll();
      setRecords(result.internships);
      setCareerPaths(result.careerPaths);
      setSkills(result.skills);
    } catch (error) {
      setPageError(error.message || 'Unable to load internship records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { Promise.resolve().then(() => refresh()); }, [refresh]);

  const stats = useMemo(() => ({
    total: records.length,
    published: records.filter((item) => item.listing_status === 'Published').length,
    draft: records.filter((item) => item.listing_status === 'Draft').length,
    archived: records.filter((item) => item.listing_status === 'Archived').length,
  }), [records]);

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter((item) => {
      const matchesSearch = !term || [item.title, item.company_name, item.description, item.career?.name,
        ...(item.requiredSkills || []).map((skill) => skill.name)]
        .filter(Boolean).join(' ').toLowerCase().includes(term);
      const matchesStatus = statusFilter === 'All Status' || item.listing_status === statusFilter;
      const matchesType = typeFilter === 'All Listing Types' || item.listing_type === typeFilter;
      const matchesCareer = careerFilter === 'All Career Categories' || String(item.career_path_id) === String(careerFilter);
      return matchesSearch && matchesStatus && matchesType && matchesCareer;
    });
  }, [records, search, statusFilter, typeFilter, careerFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRecords = filteredRecords.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);



  const resetFilters = () => {
    setSearch(''); setStatusFilter('All Status'); setTypeFilter('All Listing Types');
    setCareerFilter('All Career Categories'); setPage(1);
  };

  const openCreate = () => { setEditingRecord(null); setFormOpen(true); };
  const openEdit = (record) => { setEditingRecord(record); setFormOpen(true); };

  const handleSave = async (values) => {
    setSaving(true);
    setNotice('');
    setPageError('');

    try {
      await saveInternship(values, editingRecord?.id || null);

      const successMessage = editingRecord
        ? 'Internship updated successfully.'
        : 'Internship created successfully.';

      setFormOpen(false);
      setEditingRecord(null);
      setNotice(successMessage);

      await refresh(false);
    } catch (error) {
      console.error('[SCP-15] Internship save failed:', error);
      setPageError(error?.message || 'Unable to save internship.');
      throw error;
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (record, nextStatus) => {
    if (nextStatus === 'Archived' && !window.confirm(`Archive ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ${record.title}ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â? The record and its skill associations will be retained, but it will be hidden from student listings.`)) return;
    if (nextStatus === 'Published' && !window.confirm(`Publish ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ${record.title}ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â? It will become available to permitted student-facing pages.`)) return;
    setBusyRecordId(record.id); setNotice(''); setPageError('');
    try {
      await setStatus(record.id, nextStatus);
      setNotice(`Internship ${nextStatus.toLowerCase()} successfully.`);
      await refresh(false);
      if (viewRecord?.id === record.id) setViewRecord({ ...record, listing_status: nextStatus });
    } catch (error) { setPageError(error.message || 'Unable to update internship status.'); }
    finally { setBusyRecordId(null); }
  };

  const handleLogout = () => {
    if (onLogout) onLogout();
  };

  return (
    <div className="scp-admin-shell">
      <aside className={`scp-sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="scp-brand">
          <div className="scp-brand-mark"><GraduationCap size={38} strokeWidth={2.2} /></div>
          <div><strong>Smart<br />CareerPath</strong><small>LEARN • IMPROVE • GROW</small></div>
        </div>
        <div className="scp-sidebar-label">ADMIN WORKSPACE</div>
        <nav className="scp-side-nav" aria-label="Administrator navigation">
          <button type="button"><LayoutDashboard size={19} />Dashboard</button>
          <button type="button"><Users size={19} />Student Management</button>
          <button type="button" className="active"><BriefcaseBusiness size={19} />Internship Management</button>
          <button type="button"><GraduationCap size={19} />Career Categories</button>
          <button type="button" onClick={onOpenSkills}><Target size={19} />Skills Management</button>
          <button type="button" onClick={onOpenRoadmaps}><MapIcon size={19} />Career Roadmaps</button>
          <button type="button"><BarChart3 size={19} />Reports &amp; Analytics</button>
          <button type="button"><Settings size={19} />Settings</button>
        </nav>
        <div className="scp-sidebar-bottom">
          <div className="scp-sidebar-help"><ShieldCheck size={18} /><span><b>Secure workspace</b><small>Administrator access</small></span></div>
          <button type="button" className="scp-logout" onClick={handleLogout}><LogOut size={19} />Logout</button>
        </div>
      </aside>
      {mobileNavOpen && <button type="button" className="scp-mobile-scrim" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation" />}

      <main className="scp-main">
        <header className="scp-topbar">
          <button type="button" className="scp-mobile-menu" onClick={() => setMobileNavOpen((v) => !v)} aria-label="Toggle navigation"><Menu size={22} /></button>
          <div className="scp-global-search"><Search size={19} /><input aria-label="Search internships" placeholder="Search internships, organizations, or skills..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
          <button type="button" className="scp-notification" aria-label="Notifications"><Bell size={22} /><i /></button>
          <div className="scp-user-profile"><div className="scp-avatar">A</div><span><b>Administrator</b><small>Smart CareerPath</small></span><ChevronDown size={17} /></div>
        </header>

        <section className="scp-hero">
          <div className="scp-hero-copy">
            <div className="scp-hero-icon"><BriefcaseBusiness size={29} /></div>
            <div><span className="scp-eyebrow">ADMINISTRATION / CONTENT MANAGEMENT</span><h1>Internship Opportunities Management</h1><p>Create, view, update, publish and archive internship opportunities.<br className="scp-desktop-break" /> Associate internships with career categories and required technical skills.</p></div>
          </div>
          <div className="scp-hero-art" aria-hidden="true"><div className="scp-art-circle"><BriefcaseBusiness size={54} /></div><div className="scp-art-checks"><CheckCircle2 /><CheckCircle2 /><CheckCircle2 /></div></div>
        </section>

        {pageError && <div className="scp-alert scp-alert-error scp-page-alert"><CircleAlert size={18} />{pageError}<button type="button" onClick={() => refresh()}><RefreshCw size={15} /> Retry</button></div>}
        {notice && <div className="scp-alert scp-alert-success scp-page-alert"><CheckCircle2 size={18} />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button></div>}

        <section className="scp-stats-grid" aria-label="Internship statistics">
          <StatCard icon={BriefcaseBusiness} label="Total Internships" value={loading ? '–Â' : stats.total} tone="blue" note="All managed records" />
          <StatCard icon={CheckCircle2} label="Published" value={loading ? '–Â' : stats.published} tone="green" note="Visible to students" />
          <StatCard icon={FileText} label="Draft" value={loading ? '–Â' : stats.draft} tone="purple" note="Not yet published" />
          <StatCard icon={Archive} label="Archived" value={loading ? '–Â' : stats.archived} tone="orange" note="Retained records" />
        </section>

        <section className="scp-records-panel">
          <div className="scp-panel-tabs">
            <div className="scp-tab-list" role="tablist" aria-label="Internship management views">
              <button type="button" role="tab" aria-selected={activeTab === 'records'} className={activeTab === 'records' ? 'active' : ''} onClick={() => setActiveTab('records')}><ClipboardList size={19} />Internship Records</button>
              <button type="button" role="tab" aria-selected={activeTab === 'analytics'} className={activeTab === 'analytics' ? 'active' : ''} onClick={() => setActiveTab('analytics')}><Activity size={19} />Analytics</button>
            </div>
            <button type="button" className="scp-button scp-button-primary scp-create-button" onClick={openCreate}><Plus size={19} />Create Internship</button>
          </div>

          {activeTab === 'records' ? <>
            <div className="scp-filter-bar">
              <label className="scp-table-search"><Search size={18} /><input placeholder="Search by title, organization, or keyword..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></label>
              <label className="scp-select-wrap"><span className="sr-only">Filter by status</span><select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>{STATUS_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={16} /></label>
              <label className="scp-select-wrap"><span className="sr-only">Filter by listing type</span><select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>{TYPE_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={16} /></label>
              <label className="scp-select-wrap scp-career-select"><span className="sr-only">Filter by career category</span><select value={careerFilter} onChange={(e) => { setCareerFilter(e.target.value); setPage(1); }}><option value="All Career Categories">All Career Categories</option>{careerPaths.map((career) => <option key={career.id} value={career.id}>{career.name}</option>)}</select><ChevronDown size={16} /></label>
              <button type="button" className="scp-reset-button" onClick={resetFilters}><RefreshCw size={16} />Reset</button>
            </div>

            <div className="scp-table-wrap">
              <table className="scp-table">
                <thead><tr><th className="scp-number-col">#</th><th>Internship Title</th><th>Organization</th><th>Career Category</th><th>Required Skills</th><th>Listing Type</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan="8"><div className="scp-table-state"><span className="scp-spinner" />Loading internship records...</div></td></tr>
                    : pageRecords.length === 0 ? <tr><td colSpan="8"><div className="scp-table-state"><div className="scp-empty-icon"><Filter size={23} /></div><b>No internships found</b><span>Try changing your search or filters, or create a new internship.</span></div></td></tr>
                    : pageRecords.map((record, index) => <tr key={record.id}>
                      <td className="scp-number-col">{(currentPage - 1) * PAGE_SIZE + index + 1}</td>
                      <td><div className="scp-title-cell"><b>{record.title}</b>{record.listing_type === 'Demo' && <span className="scp-mini-tag demo">Demo</span>}{record.listing_type === 'Historical' && <span className="scp-mini-tag historical">Historical</span>}</div></td>
                      <td><span className="scp-company">{record.company_name || '–Â'}</span></td>
                      <td><span className="scp-career-pill">{record.career?.name || 'Unavailable'}</span></td>
                      <td><div className="scp-skill-chips">{(record.requiredSkills || []).slice(0, 3).map((skill) => <span key={skill.id}>{skill.name}</span>)}{(record.requiredSkills || []).length > 3 && <span>+{record.requiredSkills.length - 3}</span>}{!record.requiredSkills?.length && <small>None selected</small>}</div></td>
                      <td><TypeBadge value={record.listing_type} /></td>
                      <td><StatusBadge value={record.listing_status} /></td>
                      <td><div className="scp-row-actions">
                        <button type="button" title="View details" aria-label={`View ${record.title}`} onClick={() => setViewRecord(record)}><Eye size={17} /></button>
                        <button type="button" title="Edit internship" aria-label={`Edit ${record.title}`} onClick={() => openEdit(record)}><Edit3 size={17} /></button>
                        {record.listing_status !== 'Archived'
                          ? <button type="button" title="Archive internship" aria-label={`Archive ${record.title}`} disabled={busyRecordId === record.id} onClick={() => handleStatusChange(record, 'Archived')}><Archive size={17} /></button>
                          : <button type="button" title="Restore as draft" aria-label={`Restore ${record.title} as draft`} disabled={busyRecordId === record.id} onClick={() => handleStatusChange(record, 'Draft')}><RefreshCw size={17} /></button>}
                        <div className="scp-more-wrap"><button type="button" title="More actions" aria-label={`More actions for ${record.title}`} onClick={(e) => { const menu = e.currentTarget.nextElementSibling; menu.hidden = !menu.hidden; }}><span>...</span></button><div className="scp-more-menu" hidden>
                          {record.listing_status !== 'Published' && record.listing_status !== 'Archived' && <button type="button" onClick={(e) => { e.currentTarget.parentElement.hidden = true; handleStatusChange(record, 'Published'); }}>Publish</button>}
                          {record.listing_status === 'Published' && <button type="button" onClick={(e) => { e.currentTarget.parentElement.hidden = true; handleStatusChange(record, 'Draft'); }}>Move to Draft</button>}
                          {record.listing_status === 'Archived' && <button type="button" onClick={(e) => { e.currentTarget.parentElement.hidden = true; handleStatusChange(record, 'Draft'); }}>Restore as Draft</button>}
                        </div></div>
                      </div></td>
                    </tr>)}
                </tbody>
              </table>
            </div>

            <div className="scp-table-footer">
              <span>Showing <b>{filteredRecords.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(currentPage * PAGE_SIZE, filteredRecords.length)}</b> of <b>{filteredRecords.length}</b> internships</span>
              <div className="scp-pagination">
                <button type="button" aria-label="First page" disabled={currentPage === 1} onClick={() => setPage(1)}><ChevronsLeft size={17} /></button>
                <button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}><ChevronLeft size={17} /></button>
                <span>Page {currentPage} of {totalPages}</span>
                <button type="button" aria-label="Next page" disabled={currentPage === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}><ChevronRight size={17} /></button>
                <button type="button" aria-label="Last page" disabled={currentPage === totalPages} onClick={() => setPage(totalPages)}><ChevronsRight size={17} /></button>
              </div>
            </div>
          </> : <div className="scp-analytics-view">
  <div className="scp-analytics-heading">
    <div>
      <span className="scp-chart-eyebrow">PERFORMANCE INSIGHTS</span>
      <h2>Analytics Overview</h2>
      <p>Explore internship distribution and publication status.</p>
    </div>
    <span className="scp-live-label"><i />Live database totals</span>
  </div>

  <div className="scp-analytics-summary">
    <article className="scp-analytics-summary-card total">
      <span className="scp-summary-icon"><BriefcaseBusiness size={27} strokeWidth={2} aria-hidden="true" /></span>
      <div><small>Total Internships</small><strong>{loading ? '–Â' : stats.total}</strong><span>All internship records</span></div>
    </article>
    <article className="scp-analytics-summary-card published">
      <span className="scp-summary-icon"><CheckCircle2 size={27} strokeWidth={2} aria-hidden="true" /></span>
      <div><small>Published</small><strong>{loading ? '–Â' : stats.published}</strong><span>{stats.total ? Math.round(stats.published / stats.total * 100) : 0}% of total records</span></div>
    </article>
    <article className="scp-analytics-summary-card draft">
      <span className="scp-summary-icon"><FileText size={27} strokeWidth={2} aria-hidden="true" /></span>
      <div><small>Draft</small><strong>{loading ? '–Â' : stats.draft}</strong><span>{stats.total ? Math.round(stats.draft / stats.total * 100) : 0}% of total records</span></div>
    </article>
    <article className="scp-analytics-summary-card archived">
      <span className="scp-summary-icon"><Archive size={27} strokeWidth={2} aria-hidden="true" /></span>
      <div><small>Archived</small><strong>{loading ? '–Â' : stats.archived}</strong><span>{stats.total ? Math.round(stats.archived / stats.total * 100) : 0}% of total records</span></div>
    </article>
  </div>

  <div className="scp-chart-grid">
    <article className="scp-chart-card scp-bar-card">
      <div className="scp-chart-card-heading">
        <div><span className="scp-chart-eyebrow">CATEGORY BREAKDOWN</span><h3>Internships by Career Path</h3><p>Number of opportunities in each career category</p></div>
        <span className="scp-chart-heading-icon"><ChartColumn size={23} strokeWidth={2} aria-hidden="true" /></span>
      </div>
      <div className="scp-modern-bar-chart">
  {careerPaths.length ? (
    <div className="scp-modern-bar-plot">
      {careerPaths.map((career) => {
        const count = records.filter(
          (record) => record.career_path_id === career.id
        ).length;

        const maxCount = Math.max(
          1,
          ...careerPaths.map((item) =>
            records.filter((record) => record.career_path_id === item.id).length
          )
        );

        const height = count === 0 ? 0 : Math.max(8, (count / maxCount) * 100);

        return (
          <div className="scp-modern-bar-column" key={career.id}>
            <strong className="scp-modern-bar-value">{count}</strong>
            <div className="scp-modern-bar-track">
              <div
                className="scp-modern-bar-fill"
                style={{ height: `${height}%` }}
              />
            </div>
            <span className="scp-modern-bar-label" title={career.name}>
              {career.name}
            </span>
          </div>
        );
      })}
    </div>
  ) : (
    <div className="scp-modern-chart-empty">No career path data available.</div>
  )}
</div>
<div className="scp-chart-footnote">
  <span className="scp-chart-dot blue" />
  Internship records per career path
</div>
</article>

    <article className="scp-chart-card scp-donut-card">
      <div className="scp-chart-card-heading">
        <div><span className="scp-chart-eyebrow">STATUS DISTRIBUTION</span><h3>Internship Status</h3><p>Current publication breakdown</p></div>
        <span className="scp-chart-heading-icon"><ChartPie size={23} strokeWidth={2} aria-hidden="true" /></span>
      </div>
      <div className="scp-modern-donut-area">
  <div
    className="scp-modern-donut"
    style={{
      background: `conic-gradient(
        #16a36a 0% ${stats.total ? stats.published / stats.total * 100 : 0}%,
        #8b5cf6 ${stats.total ? stats.published / stats.total * 100 : 0}% ${stats.total ? (stats.published + stats.draft) / stats.total * 100 : 0}%,
        #f59e0b ${stats.total ? (stats.published + stats.draft) / stats.total * 100 : 0}% 100%
      )`
    }}
  >
    <div className="scp-modern-donut-center">
      <strong>{loading ? '–Â' : stats.total}</strong>
      <span>Total Records</span>
    </div>
  </div>
</div>

<div className="scp-modern-donut-legend">
  {[
    { label: 'Published', value: stats.published, tone: 'published' },
    { label: 'Draft', value: stats.draft, tone: 'draft' },
    { label: 'Archived', value: stats.archived, tone: 'archived' }
  ].map((item) => (
    <div className="scp-modern-legend-item" key={item.label}>
      <span className={`scp-modern-legend-dot ${item.tone}`} />
      <span className="scp-modern-legend-label">{item.label}</span>
      <strong>{item.value}</strong>
      <small>
        {stats.total ? Math.round(item.value / stats.total * 100) : 0}%
      </small>
    </div>
  ))}
</div>
    </article>
  </div>

  <div className="scp-analytics-note">
    <ShieldCheck size={20} />
    <span><b>Data integrity reminder</b><small>Only Published opportunities are intended for student-facing browsing. Draft and Archived records remain available in this administrator view.</small></span>
  </div>
</div>}        </section>
        <footer className="scp-page-footer">Â© {CURRENT_YEAR} Smart CareerPath <span>Administrator Internship Management</span></footer>
      </main>

      {formOpen && <InternshipForm open={true} onClose={() => { if (!saving) setFormOpen(false); }} onSave={handleSave} internship={editingRecord} careerPaths={careerPaths} skills={skills} saving={saving} />}

      {viewRecord && <div className="scp-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewRecord(null); }}>
        <section className="scp-modal scp-detail-modal" role="dialog" aria-modal="true" aria-labelledby="scp-detail-title">
          <header className="scp-modal-header"><div className="scp-modal-heading-icon"><Eye size={22} /></div><div><h2 id="scp-detail-title">Internship Details</h2><p>Saved information from the internship catalogue.</p></div><button type="button" className="scp-icon-button" onClick={() => setViewRecord(null)} aria-label="Close"><X size={20} /></button></header>
          <div className="scp-detail-content"><div className="scp-detail-title"><h3>{viewRecord.title}</h3><div><TypeBadge value={viewRecord.listing_type} /><StatusBadge value={viewRecord.listing_status} /></div></div>
            <dl className="scp-detail-grid"><div><dt>Organization</dt><dd>{viewRecord.company_name || 'Not provided'}</dd></div><div><dt>Career Category</dt><dd>{viewRecord.career?.name || 'Unavailable'}</dd></div><div><dt>Source checked</dt><dd>{formatDate(viewRecord.checked_at)}</dd></div><div><dt>Source URL</dt><dd>{viewRecord.source_url ? <a href={viewRecord.source_url} target="_blank" rel="noreferrer">Open source</a> : 'Not provided'}</dd></div></dl>
            <div className="scp-detail-section"><b>Description</b><p>{viewRecord.description || 'No description provided.'}</p></div><div className="scp-detail-section"><b>Eligibility Notes</b><p>{viewRecord.eligibility_notes || 'No eligibility notes provided.'}</p></div>
            <div className="scp-detail-section"><b>Required Technical Skills</b><div className="scp-detail-skills">{viewRecord.requiredSkills?.length ? viewRecord.requiredSkills.map((skill) => <span key={skill.id}>{skill.name}</span>) : <p>No required skills associated.</p>}</div></div>
          </div><footer className="scp-form-footer"><button type="button" className="scp-button scp-button-light" onClick={() => setViewRecord(null)}>Close</button><button type="button" className="scp-button scp-button-primary" onClick={() => { setViewRecord(null); openEdit(viewRecord); }}><Edit3 size={16} />Edit Internship</button></footer>
        </section>
      </div>}
    </div>
  );
}

