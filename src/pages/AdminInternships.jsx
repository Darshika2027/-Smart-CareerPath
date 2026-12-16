import React, { useMemo, useState } from "react";
import {
  LayoutDashboard, Search, Download, Plus, Bell, BriefcaseBusiness,
  Users, FileText, Archive, CheckCircle2, Clock, X, Trash2,
  Upload, LogOut, MapPin, Code2
} from "lucide-react";
import "./AdminInternships.css";

const INITIAL_INTERNSHIPS = [
  { id: 1, title: "Frontend Developer Intern", organization: "Demo Company A", category: "Software Development", skills: ["React", "JavaScript"], type: "Demo", status: "Published", location: "Remote" },
  { id: 2, title: "QA Engineer Intern", organization: "Demo Company B", category: "Quality Assurance", skills: ["Testing", "SQL"], type: "Demo", status: "Published", location: "Colombo" },
  { id: 3, title: "Data Analyst Intern", organization: "Demo Company C", category: "Data Science", skills: ["SQL", "Python"], type: "Demo", status: "Published", location: "Hybrid" },
  { id: 4, title: "Backend Developer Intern", organization: "Demo Company D", category: "Software Development", skills: ["Node.js", "SQL"], type: "Demo", status: "Draft", location: "Remote" },
  { id: 5, title: "UI/UX Design Intern", organization: "Source not verified", category: "UI/UX Design", skills: ["Figma"], type: "Real", status: "Draft", location: "Kandy" },
  { id: 6, title: "Network Support Intern", organization: "Demo Company E", category: "Networking", skills: ["Networking"], type: "Historical", status: "Archived", location: "Matara" }
];

const EMPTY_FORM = {
  title: "",
  organization: "",
  category: "Software Development",
  type: "Demo",
  description: "",
  location: "",
  skillInput: "",
  skills: ["React", "JavaScript"],
  sourceUrl: "",
  verification: ""
};

const NAV_ITEMS = [
  "Dashboard",
  "My Profile & Skills",
  "Career Path",
  "Internships",
  "Skill Matching",
  "Learning Resources",
  "Roadmap",
  "Security & Access",
  "Settings"
];

function exportInternshipsCsv(records) {
  const headers = ["ID", "Title", "Organization", "Category", "Skills", "Type", "Status", "Location"];
  const rows = records.map((r) => [
    r.id,
    r.title,
    r.organization,
    r.category,
    r.skills.join("; "),
    r.type,
    r.status,
    r.location
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "smart-careerpath-internships.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminInternships({ onLogout }) {
  const [records, setRecords] = useState(INITIAL_INTERNSHIPS);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("All");
  const [activeNav, setActiveNav] = useState("Internships");
  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");

  const metrics = useMemo(() => ({
    total: records.length,
    published: records.filter(r => r.status === "Published").length,
    draft: records.filter(r => r.status === "Draft").length,
    archived: records.filter(r => r.status === "Archived").length
  }), [records]);

  const categoryCounts = useMemo(() => {
    const categories = ["Software Development", "Quality Assurance", "Data Science", "UI/UX Design", "Networking"];
    return categories.map(category => ({
      category,
      count: records.filter(r => r.category === category).length
    }));
  }, [records]);

  const typeCounts = useMemo(() => ["Demo", "Real", "Historical"].map(type => ({
    type,
    count: records.filter(r => r.type === type).length
  })), [records]);

  const visibleRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return records.filter(item => {
      const statusMatch = activeTab === "All" || item.status === activeTab;
      const searchMatch = !q ||
        item.title.toLowerCase().includes(q) ||
        item.organization.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.skills.some(skill => skill.toLowerCase().includes(q));

      return statusMatch && searchMatch;
    });
  }, [records, activeTab, searchQuery]);

  const publishedDeg = metrics.total ? metrics.published / metrics.total * 360 : 0;
  const draftDeg = metrics.total ? metrics.draft / metrics.total * 360 : 0;
  const statusGradient = `conic-gradient(#10b981 0deg ${publishedDeg}deg, #f59e0b ${publishedDeg}deg ${publishedDeg + draftDeg}deg, #8b5cf6 ${publishedDeg + draftDeg}deg 360deg)`;

  const demoCount = typeCounts.find(t => t.type === "Demo")?.count || 0;
  const realCount = typeCounts.find(t => t.type === "Real")?.count || 0;
  const demoDeg = metrics.total ? demoCount / metrics.total * 360 : 0;
  const realDeg = metrics.total ? realCount / metrics.total * 360 : 0;
  const typeGradient = `conic-gradient(#6366f1 0deg ${demoDeg}deg, #06b6d4 ${demoDeg}deg ${demoDeg + realDeg}deg, #f97316 ${demoDeg + realDeg}deg 360deg)`;

  function notify(message, type = "success") {
    setNotice(message);
    setNoticeType(type);
    window.setTimeout(() => setNotice(""), 3500);
  }

  function openCreateForm() {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(item) {
    setForm({
      title: item.title,
      organization: item.organization,
      category: item.category,
      type: item.type,
      description: item.description || "",
      location: item.location || "",
      skillInput: "",
      skills: [...item.skills],
      sourceUrl: item.sourceUrl || "",
      verification: item.verification || ""
    });
    setEditingId(item.id);
    setShowForm(true);
  }

  function updateForm(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function addSkill() {
    const skill = form.skillInput.trim();
    if (!skill) return;
    if (form.skills.some(s => s.toLowerCase() === skill.toLowerCase())) {
      notify("This skill is already added.", "error");
      return;
    }
    setForm(prev => ({
      ...prev,
      skills: [...prev.skills, skill],
      skillInput: ""
    }));
  }

  function removeSkill(skill) {
    setForm(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill)
    }));
  }

  function saveInternship(status) {
    if (!form.title.trim() || !form.organization.trim()) {
      notify("Please enter the internship title and organization.", "error");
      return;
    }

    if (!form.category || !form.skills.length) {
      notify("Please select a career category and at least one required skill.", "error");
      return;
    }

    if (status === "Published" && form.type === "Real" && (!form.sourceUrl.trim() || !form.verification.trim())) {
      notify("Real listings require a source URL and verification details.", "error");
      return;
    }

    const item = {
      id: editingId || Date.now(),
      title: form.title.trim(),
      organization: form.organization.trim(),
      category: form.category,
      type: form.type,
      status,
      location: form.location.trim() || "Not specified",
      skills: [...form.skills],
      description: form.description,
      sourceUrl: form.sourceUrl,
      verification: form.verification
    };

    if (editingId) {
      setRecords(prev => prev.map(r => r.id === editingId ? { ...r, ...item } : r));
      notify("Internship updated successfully.");
    } else {
      setRecords(prev => [item, ...prev]);
      notify(status === "Published" ? "Internship published." : "Internship saved as draft.");
    }

    setShowForm(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
  }

  function changeStatus(id, status) {
    setRecords(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    notify(`Internship status changed to ${status}.`);
  }

  function deleteRecord(id) {
    if (!window.confirm("Are you sure you want to delete this demo record?")) return;
    setRecords(prev => prev.filter(r => r.id !== id));
    notify("Demo record deleted.");
  }

  return (
    <div className="scp-dashboard">
      <aside className="scp-sidebar">
        <div>
          <div className="scp-brand">
            <div className="scp-brand-icon">SC</div>
            <div>
              <div className="scp-brand-title">Smart CareerPath</div>
              <div className="scp-brand-sub">LEARN • IMPROVE • GROW</div>
            </div>
          </div>

          <div className="scp-nav-label">MAIN MENU</div>
          <nav className="scp-nav">
            {NAV_ITEMS.map(item => (
              <button
                key={item}
                className={`scp-nav-item ${activeNav === item ? "active" : ""}`}
                onClick={() => setActiveNav(item)}
                type="button"
              >
                {item === "Dashboard" ? <LayoutDashboard size={17} /> : <BriefcaseBusiness size={17} />}
                <span>{item}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="scp-sidebar-bottom">
          <div className="scp-admin-profile">
            <div className="scp-avatar">AD</div>
            <div>
              <strong>Admin User</strong>
              <small>Administrator</small>
            </div>
          </div>
          <button className="scp-logout" type="button" onClick={onLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <main className="scp-main">
        <header className="scp-topbar">
          <div className="scp-mobile-brand">Smart CareerPath</div>
          <div className="scp-search-wrap">
            <Search size={17} />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search internships, skills or organizations..."
            />
          </div>
          <div className="scp-user">
            <button className="scp-notification" type="button" aria-label="Notifications"><Bell size={19} /></button>
            <div className="scp-avatar">AD</div>
            <div className="scp-user-info"><strong>Admin User</strong><small>Administrator</small></div>
          </div>
        </header>

        {notice && (
          <div className={`scp-notice ${noticeType}`}>
            {noticeType === "success" ? <CheckCircle2 size={17} /> : <X size={17} />}
            {notice}
            <button type="button" onClick={() => setNotice("")}><X size={15} /></button>
          </div>
        )}

        <section className="scp-hero">
          <div>
            <div className="scp-eyebrow">ADMINISTRATOR WORKSPACE</div>
            <h1><BriefcaseBusiness size={25} /> Internship Management <span>v2.4 Active</span></h1>
            <p>Create, update, publish and archive internship opportunities for students.</p>
          </div>
          <div className="scp-hero-actions">
            <button className="scp-btn-outline" type="button" onClick={() => exportInternshipsCsv(records)}>
              <Download size={16} /> Export
            </button>
            <button className="scp-btn-white" type="button" onClick={openCreateForm}>
              <Plus size={17} /> New Internship
            </button>
          </div>
        </section>

        <section className="scp-stats">
          <article className="scp-stat blue">
            <div className="scp-stat-top"><span>Total Internships</span><BriefcaseBusiness size={19} /></div>
            <strong>{metrics.total}</strong>
            <small>All tracked opportunities</small>
          </article>
          <article className="scp-stat green">
            <div className="scp-stat-top"><span>Published</span><CheckCircle2 size={19} /></div>
            <strong>{metrics.published}</strong>
            <small>Active opportunities</small>
          </article>
          <article className="scp-stat amber">
            <div className="scp-stat-top"><span>Draft</span><Clock size={19} /></div>
            <strong>{metrics.draft}</strong>
            <small>Pending preparation</small>
          </article>
          <article className="scp-stat purple">
            <div className="scp-stat-top"><span>Archived</span><Archive size={19} /></div>
            <strong>{metrics.archived}</strong>
            <small>Archived records</small>
          </article>
        </section>

        <section className="scp-charts">
          <article className="scp-card">
            <div className="scp-card-heading"><div><h3>Internships by career category</h3><p>Opportunity distribution</p></div></div>
            <div className="scp-bar-chart">
              {categoryCounts.map(item => (
                <div className="scp-bar-column" key={item.category}>
                  <strong>{item.count}</strong>
                  <div className="scp-bar-track">
                    <div className="scp-bar" style={{ height: `${Math.max(item.count * 35, 5)}px` }} />
                  </div>
                  <span>{item.category.replace(" Development", "").replace(" Assurance", "")}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="scp-card">
            <h3>Publication Status</h3>
            <p className="scp-card-subtitle">Current record status</p>
            <div className="scp-donut-layout">
              <div className="scp-donut" style={{ background: statusGradient }}>
                <div><strong>{metrics.total}</strong><span>Total</span></div>
              </div>
              <div className="scp-legend">
                <div><i className="green-dot" />Published <strong>{metrics.published}</strong></div>
                <div><i className="amber-dot" />Draft <strong>{metrics.draft}</strong></div>
                <div><i className="purple-dot" />Archived <strong>{metrics.archived}</strong></div>
              </div>
            </div>
          </article>

          <article className="scp-card">
            <h3>Listing Type</h3>
            <p className="scp-card-subtitle">Opportunity source types</p>
            <div className="scp-donut-layout">
              <div className="scp-donut" style={{ background: typeGradient }}>
                <div><strong>{metrics.total}</strong><span>Total</span></div>
              </div>
              <div className="scp-legend">
                {typeCounts.map((entry, i) => (
                  <div key={entry.type}><i className={`type-dot dot-${i}`} />{entry.type}<strong>{entry.count}</strong></div>
                ))}
              </div>
            </div>
          </article>
        </section>

        <section className="scp-bottom-grid">
          <article className="scp-card scp-records">
            <div className="scp-section-heading">
              <div><h3>Internship Records</h3><p>Manage all internship opportunities</p></div>
              <span className="scp-record-count">{visibleRecords.length} records</span>
            </div>

            <div className="scp-tabs">
              {["All", "Published", "Draft", "Archived"].map(tab => (
                <button key={tab} className={activeTab === tab ? "selected" : ""} type="button" onClick={() => setActiveTab(tab)}>{tab}</button>
              ))}
            </div>

            <div className="scp-table-wrap">
              <table className="scp-table">
                <thead>
                  <tr><th>INTERNSHIP</th><th>CATEGORY</th><th>REQUIRED SKILLS</th><th>TYPE</th><th>STATUS</th><th>ACTIONS</th></tr>
                </thead>
                <tbody>
                  {visibleRecords.map(item => (
                    <tr key={item.id}>
                      <td><strong>{item.title}</strong><small>{item.organization}</small><small><MapPin size={11} /> {item.location}</small></td>
                      <td>{item.category}</td>
                      <td><div className="scp-skills">{item.skills.map(skill => <span key={skill}>{skill}</span>)}</div></td>
                      <td><span className={`scp-badge type-${item.type.toLowerCase()}`}>{item.type}</span></td>
                      <td><span className={`scp-badge status-${item.status.toLowerCase()}`}>{item.status}</span></td>
                      <td>
                        <div className="scp-actions">
                          <button type="button" title="Edit" onClick={() => openEditForm(item)}>Edit</button>
                          {item.status === "Draft" && <button type="button" title="Publish" onClick={() => changeStatus(item.id, "Published")}>Publish</button>}
                          {item.status === "Published" && <button type="button" title="Archive" onClick={() => changeStatus(item.id, "Archived")}>Archive</button>}
                          {item.status === "Archived" && <button type="button" title="Restore as draft" onClick={() => changeStatus(item.id, "Draft")}>Restore</button>}
                          <button className="delete" type="button" title="Delete demo record" onClick={() => deleteRecord(item.id)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {visibleRecords.length === 0 && <tr><td colSpan="6" className="scp-empty">No internship records found.</td></tr>}
                </tbody>
              </table>
            </div>
          </article>

          <article className="scp-card scp-form-card">
            <div className="scp-section-heading">
              <div><h3>{editingId ? "Edit Internship" : "Create Internship"}</h3><p>Enter opportunity details below</p></div>
              {showForm && <button className="scp-close" type="button" onClick={() => setShowForm(false)}><X size={17} /></button>}
            </div>

            {!showForm ? (
              <div className="scp-form-placeholder">
                <div><Plus size={25} /></div>
                <h4>Manage Internship Opportunities</h4>
                <p>Create a new opportunity or select an existing record to edit its details.</p>
                <button type="button" onClick={openCreateForm}><Plus size={16} /> Create Internship</button>
              </div>
            ) : (
              <div className="scp-form-grid">
                <div className="scp-field"><label>Internship Title *</label><input value={form.title} onChange={e => updateForm("title", e.target.value)} placeholder="e.g. Frontend Developer Intern" /></div>
                <div className="scp-field"><label>Organization *</label><input value={form.organization} onChange={e => updateForm("organization", e.target.value)} placeholder="Organization name" /></div>
                <div className="scp-field"><label>Career Category *</label><select value={form.category} onChange={e => updateForm("category", e.target.value)}><option>Software Development</option><option>Quality Assurance</option><option>Data Science</option><option>UI/UX Design</option><option>Networking</option></select></div>
                <div className="scp-field"><label>Listing Type *</label><select value={form.type} onChange={e => updateForm("type", e.target.value)}><option>Demo</option><option>Real</option><option>Historical</option></select></div>
                <div className="scp-field full"><label>Description</label><textarea value={form.description} onChange={e => updateForm("description", e.target.value)} placeholder="Describe the internship role..." rows="3" /></div>
                <div className="scp-field"><label>Location</label><input value={form.location} onChange={e => updateForm("location", e.target.value)} placeholder="Remote / Colombo" /></div>
                <div className="scp-field"><label>Source URL</label><input value={form.sourceUrl} onChange={e => updateForm("sourceUrl", e.target.value)} placeholder="https://" /></div>
                <div className="scp-field full"><label>Required Technical Skills *</label>
                  <div className="scp-skill-editor">
                    {form.skills.map(skill => <span key={skill}>{skill}<button type="button" onClick={() => removeSkill(skill)}><X size={12} /></button></span>)}
                    <input value={form.skillInput} onChange={e => updateForm("skillInput", e.target.value)} onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addSkill())} placeholder="Type a skill and press Enter" />
                    <button className="scp-add-skill" type="button" onClick={addSkill}>Add</button>
                  </div>
                </div>
                <div className="scp-field full"><label>Verification Details</label><textarea value={form.verification} onChange={e => updateForm("verification", e.target.value)} placeholder="Verification notes for real listings..." rows="2" /></div>
                <div className="scp-form-actions full">
                  <button className="scp-save-draft" type="button" onClick={() => saveInternship("Draft")}>Save as Draft</button>
                  <button className="scp-publish" type="button" onClick={() => saveInternship("Published")}><Upload size={15} /> Publish</button>
                </div>
              </div>
            )}
          </article>
        </section>

        <footer className="scp-footer">Smart CareerPath · Administrator Internship Management</footer>
      </main>
    </div>
  );
}