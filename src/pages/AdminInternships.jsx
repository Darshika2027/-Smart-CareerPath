import { useMemo, useState } from "react";
import {
  LayoutDashboard, Plus, Search, RefreshCw, Pencil, Archive,
  Send, Eye, X, BriefcaseBusiness, Users, FileText,
  CheckCircle2, AlertCircle, LogOut, MapPin, ExternalLink,
  Clock3, Filter, Building2, CalendarDays, ChevronDown,
  RotateCcw, Trash2, Code2
} from "lucide-react";
import "./AdminInternships.css";

const categories = [
  { id: "frontend", name: "Frontend Developer" },
  { id: "uiux", name: "UI/UX Designer" },
  { id: "qa", name: "QA Engineer" }
];

const skillOptions = [
  { id: "html", name: "HTML" },
  { id: "css", name: "CSS" },
  { id: "javascript", name: "JavaScript" },
  { id: "react", name: "React" },
  { id: "figma", name: "Figma" },
  { id: "wireframing", name: "Wireframing" },
  { id: "prototyping", name: "Prototyping" },
  { id: "testing", name: "Software Testing" },
  { id: "selenium", name: "Selenium" },
  { id: "sql", name: "SQL" }
];

const initialInternships = [
  {
    id: 1,
    title: "Frontend Developer Intern",
    organization: "Tech Solutions",
    category_id: "frontend",
    location: "Colombo, Sri Lanka",
    listing_type: "Demo",
    publication_status: "Published",
    description: "Work with modern frontend technologies and develop responsive web applications.",
    source_url: "",
    verification_details: "",
    skill_ids: ["html", "css", "javascript", "react"],
    created_at: "2026-12-01"
  },
  {
    id: 2,
    title: "UI/UX Design Internship",
    organization: "Creative Digital",
    category_id: "uiux",
    location: "Remote",
    listing_type: "Demo",
    publication_status: "Draft",
    description: "Learn user research, wireframing and interface design.",
    source_url: "",
    verification_details: "",
    skill_ids: ["figma", "wireframing", "prototyping"],
    created_at: "2026-12-03"
  },
  {
    id: 3,
    title: "Software QA Intern",
    organization: "Quality Labs",
    category_id: "qa",
    location: "Galle, Sri Lanka",
    listing_type: "Demo",
    publication_status: "Published",
    description: "Gain practical experience in software testing and quality assurance.",
    source_url: "",
    verification_details: "",
    skill_ids: ["testing", "selenium", "sql"],
    created_at: "2026-12-05"
  },
  {
    id: 4,
    title: "Junior React Developer",
    organization: "Digital Innovations",
    category_id: "frontend",
    location: "Remote",
    listing_type: "Historical",
    publication_status: "Archived",
    description: "Historical sample internship opportunity.",
    source_url: "",
    verification_details: "",
    skill_ids: ["react", "javascript"],
    created_at: "2026-11-20"
  }
];

const emptyForm = {
  title: "",
  organization: "",
  category_id: "",
  location: "",
  listing_type: "Demo",
  publication_status: "Draft",
  description: "",
  source_url: "",
  verification_details: "",
  skill_ids: []
};

function formatDate(date) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

export default function AdminInternships({ onLogout }) {
  const [internships, setInternships] = useState(initialInternships);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const counts = useMemo(() => ({
    total: internships.length,
    published: internships.filter(x => x.publication_status === "Published").length,
    draft: internships.filter(x => x.publication_status === "Draft").length,
    archived: internships.filter(x => x.publication_status === "Archived").length
  }), [internships]);

  const filtered = useMemo(() => internships.filter(item => {
    const term = search.toLowerCase();
    const matchesSearch =
      item.title.toLowerCase().includes(term) ||
      item.organization.toLowerCase().includes(term) ||
      item.location.toLowerCase().includes(term);

    return matchesSearch &&
      (statusFilter === "All" || item.publication_status === statusFilter) &&
      (typeFilter === "All" || item.listing_type === typeFilter);
  }), [internships, search, statusFilter, typeFilter]);

  function openCreate() {
    setSelected(null);
    setForm(emptyForm);
    setError("");
    setModal("form");
  }

  function openEdit(item) {
    setSelected(item);
    setForm({
      ...item,
      skill_ids: [...item.skill_ids]
    });
    setError("");
    setModal("form");
  }

  function updateField(field, value) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  function toggleSkill(id) {
    setForm(previous => ({
      ...previous,
      skill_ids: previous.skill_ids.includes(id)
        ? previous.skill_ids.filter(x => x !== id)
        : [...previous.skill_ids, id]
    }));
  }

  function saveInternship(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!form.title.trim() || !form.organization.trim() ||
        !form.category_id || !form.description.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (form.publication_status === "Published" && form.skill_ids.length === 0) {
      setError("Select at least one required skill before publishing.");
      return;
    }

    if (form.listing_type === "Real" &&
        form.publication_status === "Published") {
      if (!form.source_url.trim() || !form.verification_details.trim()) {
        setError("Real internship listings require a source URL and verification details.");
        return;
      }

      try {
        const url = new URL(form.source_url);
        if (!["http:", "https:"].includes(url.protocol)) {
          throw new Error("Invalid protocol");
        }
      } catch {
        setError("Enter a valid HTTP or HTTPS source URL.");
        return;
      }
    }

    if (selected) {
      setInternships(previous =>
        previous.map(item =>
          item.id === selected.id
            ? { ...form, id: selected.id, created_at: selected.created_at }
            : item
        )
      );
      setNotice("Internship updated successfully.");
    } else {
      setInternships(previous => [
        {
          ...form,
          id: Date.now(),
          created_at: new Date().toISOString()
        },
        ...previous
      ]);
      setNotice("Internship created successfully.");
    }

    setModal("");
  }

  function changeStatus(item, status) {
    if (status === "Published") {
      if (!item.title || !item.organization ||
          !item.category_id || !item.description ||
          item.skill_ids.length === 0) {
        setNotice("Complete mandatory fields and required skills before publishing.");
        return;
      }

      if (item.listing_type === "Real" &&
          (!item.source_url || !item.verification_details)) {
        setNotice("Real listings require source and verification details.");
        return;
      }
    }

    if (status === "Archived" &&
        !window.confirm("Are you sure you want to archive this internship?")) {
      return;
    }

    setInternships(previous =>
      previous.map(x =>
        x.id === item.id
          ? { ...x, publication_status: status }
          : x
      )
    );

    setModal("");
    setNotice(`Internship ${status.toLowerCase()} successfully.`);
  }

  function showDetails(item) {
    setSelected(item);
    setModal("view");
  }

  const categoryName = id =>
    categories.find(x => x.id === id)?.name || "Uncategorized";

  return (
    <div className="scp-admin">
      <aside className="scp-sidebar">
        <div className="scp-brand">
          <div className="scp-brand-icon"><BriefcaseBusiness size={23} /></div>
          <div>
            <strong>SmartCareerPath</strong>
            <span>ADMINISTRATION</span>
          </div>
        </div>

        <div className="scp-side-label">WORKSPACE</div>

        <button className="scp-nav-item">
          <LayoutDashboard size={18} />
          Dashboard
        </button>

        <button className="scp-nav-item active">
          <BriefcaseBusiness size={18} />
          Internship Management
        </button>

        <button className="scp-nav-item">
          <Users size={18} />
          Students
        </button>

        <button className="scp-nav-item">
          <FileText size={18} />
          Reports
        </button>

        <div className="scp-sidebar-bottom">
          <div className="scp-admin-profile">
            <div className="scp-avatar">AD</div>
            <div>
              <strong>Administrator</strong>
              <span>System Admin</span>
            </div>
          </div>
          <button className="scp-logout" onClick={onLogout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <main className="scp-main">
        <header className="scp-topbar">
          <div>
            <div className="scp-breadcrumb">Workspace / Internship Management</div>
            <h1>Internship Management</h1>
          </div>
          <div className="scp-top-actions">
            <span className="scp-system-status">
              <span className="scp-status-dot"></span>
              System ready
            </span>
            <button className="scp-icon-button" onClick={() => {
              setSearch("");
              setStatusFilter("All");
              setTypeFilter("All");
            }} title="Reset filters">
              <RefreshCw size={18} />
            </button>
          </div>
        </header>

        <section className="scp-welcome">
          <div>
            <span className="scp-eyebrow">ADMINISTRATOR WORKSPACE</span>
            <h2>Manage Internship Opportunities</h2>
            <p>Create, review, publish and manage internship opportunities for students.</p>
          </div>
          <div className="scp-welcome-icon"><BriefcaseBusiness size={43} /></div>
        </section>

        {notice && (
          <div className="scp-notice">
            <CheckCircle2 size={18} />
            <span>{notice}</span>
            <button onClick={() => setNotice("")}><X size={17} /></button>
          </div>
        )}

        <section className="scp-stat-grid">
          <div className="scp-stat-card">
            <div className="scp-stat-icon blue"><BriefcaseBusiness size={21} /></div>
            <span>Total Opportunities</span>
            <strong>{counts.total}</strong>
            <small>All internship records</small>
          </div>
          <div className="scp-stat-card">
            <div className="scp-stat-icon green"><CheckCircle2 size={21} /></div>
            <span>Published</span>
            <strong>{counts.published}</strong>
            <small>Available opportunities</small>
          </div>
          <div className="scp-stat-card">
            <div className="scp-stat-icon orange"><Clock3 size={21} /></div>
            <span>Drafts</span>
            <strong>{counts.draft}</strong>
            <small>Waiting for publication</small>
          </div>
          <div className="scp-stat-card">
            <div className="scp-stat-icon gray"><Archive size={21} /></div>
            <span>Archived</span>
            <strong>{counts.archived}</strong>
            <small>Inactive records</small>
          </div>
        </section>

        <section className="scp-content-card">
          <div className="scp-section-heading">
            <div>
              <h2>Internship Opportunities</h2>
              <p>View and manage all internship listings.</p>
            </div>
            <button className="scp-primary-button" onClick={openCreate}>
              <Plus size={18} /> Create Internship
            </button>
          </div>

          <div className="scp-toolbar">
            <div className="scp-search">
              <Search size={18} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search title, organization or location..."
              />
            </div>

            <div className="scp-filter">
              <Filter size={16} />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="All">All statuses</option>
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            <div className="scp-filter">
              <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                <option value="All">All listing types</option>
                <option value="Demo">Demo</option>
                <option value="Real">Real</option>
                <option value="Historical">Historical</option>
              </select>
            </div>
          </div>

          <div className="scp-table-wrap">
            <table className="scp-table">
              <thead>
                <tr>
                  <th>INTERNSHIP</th>
                  <th>CAREER CATEGORY</th>
                  <th>TYPE</th>
                  <th>STATUS</th>
                  <th>CREATED</th>
                  <th className="scp-actions-heading">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id}>
                    <td>
                      <div className="scp-job-cell">
                        <div className="scp-job-icon"><Building2 size={19} /></div>
                        <div>
                          <strong>{item.title}</strong>
                          <span>{item.organization}</span>
                          <small><MapPin size={12} /> {item.location || "Location not specified"}</small>
                        </div>
                      </div>
                    </td>
                    <td><span className="scp-category">{categoryName(item.category_id)}</span></td>
                    <td><span className={`scp-type ${item.listing_type.toLowerCase()}`}>{item.listing_type}</span></td>
                    <td>
                      <span className={`scp-status ${item.publication_status.toLowerCase()}`}>
                        <span></span>{item.publication_status}
                      </span>
                    </td>
                    <td className="scp-date">{formatDate(item.created_at)}</td>
                    <td>
                      <div className="scp-row-actions">
                        <button title="View" onClick={() => showDetails(item)}><Eye size={16} /></button>
                        <button title="Edit" onClick={() => openEdit(item)}><Pencil size={16} /></button>
                        {item.publication_status === "Draft" && (
                          <button title="Publish" onClick={() => changeStatus(item, "Published")}><Send size={16} /></button>
                        )}
                        {item.publication_status === "Published" && (
                          <button title="Archive" onClick={() => changeStatus(item, "Archived")}><Archive size={16} /></button>
                        )}
                        {item.publication_status === "Archived" && (
                          <button title="Restore to Draft" onClick={() => changeStatus(item, "Draft")}><RotateCcw size={16} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <div className="scp-empty">
                        <BriefcaseBusiness size={35} />
                        <strong>No internships found</strong>
                        <span>Try changing your search or filters.</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="scp-table-footer">
            Showing <strong>{filtered.length}</strong> of <strong>{internships.length}</strong> opportunities
          </div>
        </section>

        <footer className="scp-footer">
          <span>© 2026 SmartCareerPath. Administrator Workspace.</span>
          <span>SCP-15 · Internship Management</span>
        </footer>
      </main>

      {modal === "form" && (
        <div className="scp-modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget) setModal("");
        }}>
          <div className="scp-modal scp-form-modal">
            <div className="scp-modal-header">
              <div>
                <span className="scp-eyebrow">INTERNSHIP DETAILS</span>
                <h2>{selected ? "Edit Internship" : "Create Internship"}</h2>
                <p>Enter the opportunity information below.</p>
              </div>
              <button className="scp-close-button" onClick={() => setModal("")}><X /></button>
            </div>

            <form onSubmit={saveInternship}>
              {error && <div className="scp-form-error"><AlertCircle size={17} />{error}</div>}

              <div className="scp-form-grid">
                <label className="scp-field scp-full">
                  Internship Title *
                  <input value={form.title} onChange={e => updateField("title", e.target.value)} placeholder="e.g. Frontend Developer Intern" />
                </label>

                <label className="scp-field">
                  Organization *
                  <input value={form.organization} onChange={e => updateField("organization", e.target.value)} placeholder="Company name" />
                </label>

                <label className="scp-field">
                  Career Category *
                  <select value={form.category_id} onChange={e => updateField("category_id", e.target.value)}>
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>

                <label className="scp-field">
                  Location
                  <input value={form.location} onChange={e => updateField("location", e.target.value)} placeholder="Colombo / Remote" />
                </label>

                <label className="scp-field">
                  Listing Type *
                  <select value={form.listing_type} onChange={e => updateField("listing_type", e.target.value)}>
                    <option>Demo</option>
                    <option>Real</option>
                    <option>Historical</option>
                  </select>
                </label>

                <label className="scp-field">
                  Publication Status *
                  <select value={form.publication_status} onChange={e => updateField("publication_status", e.target.value)}>
                    <option>Draft</option>
                    <option>Published</option>
                    <option>Archived</option>
                  </select>
                </label>

                <label className="scp-field scp-full">
                  Description *
                  <textarea rows="4" value={form.description} onChange={e => updateField("description", e.target.value)} placeholder="Describe the internship opportunity..." />
                </label>

                <div className="scp-field scp-full">
                  <span>Required Skills *</span>
                  <div className="scp-skill-grid">
                    {skillOptions.map(skill => (
                      <label key={skill.id} className={`scp-skill-option ${form.skill_ids.includes(skill.id) ? "selected" : ""}`}>
                        <input
                          type="checkbox"
                          checked={form.skill_ids.includes(skill.id)}
                          onChange={() => toggleSkill(skill.id)}
                        />
                        <span>{skill.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {form.listing_type === "Real" && (
                  <>
                    <label className="scp-field scp-full">
                      Source URL
                      <input type="url" value={form.source_url} onChange={e => updateField("source_url", e.target.value)} placeholder="https://company.com/careers" />
                    </label>
                    <label className="scp-field scp-full">
                      Verification Details
                      <textarea rows="3" value={form.verification_details} onChange={e => updateField("verification_details", e.target.value)} placeholder="Explain how this opportunity was verified..." />
                    </label>
                  </>
                )}
              </div>

              <div className="scp-modal-footer">
                <button type="button" className="scp-secondary-button" onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="scp-primary-button">
                  <CheckCircle2 size={17} /> {selected ? "Save Changes" : "Create Internship"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === "view" && selected && (
        <div className="scp-modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget) setModal("");
        }}>
          <div className="scp-modal">
            <div className="scp-modal-header">
              <div>
                <span className="scp-eyebrow">OPPORTUNITY DETAILS</span>
                <h2>{selected.title}</h2>
                <p>{selected.organization}</p>
              </div>
              <button className="scp-close-button" onClick={() => setModal("")}><X /></button>
            </div>

            <div className="scp-detail-content">
              <div className="scp-detail-tags">
                <span className={`scp-status ${selected.publication_status.toLowerCase()}`}><span></span>{selected.publication_status}</span>
                <span className={`scp-type ${selected.listing_type.toLowerCase()}`}>{selected.listing_type}</span>
              </div>

              <div className="scp-detail-grid">
                <div><small>Organization</small><strong>{selected.organization}</strong></div>
                <div><small>Career Category</small><strong>{categoryName(selected.category_id)}</strong></div>
                <div><small>Location</small><strong>{selected.location || "Not specified"}</strong></div>
                <div><small>Created Date</small><strong>{formatDate(selected.created_at)}</strong></div>
              </div>

              <div className="scp-detail-block">
                <h3>Description</h3>
                <p>{selected.description}</p>
              </div>

              <div className="scp-detail-block">
                <h3>Required Skills</h3>
                <div className="scp-detail-skills">
                  {selected.skill_ids.map(id => (
                    <span key={id}>{skillOptions.find(s => s.id === id)?.name || id}</span>
                  ))}
                </div>
              </div>

              {selected.source_url && (
                <div className="scp-detail-block">
                  <h3>Source and Verification</h3>
                  <a href={selected.source_url} target="_blank" rel="noreferrer">
                    View source <ExternalLink size={14} />
                  </a>
                  <p>{selected.verification_details}</p>
                </div>
              )}
            </div>

            <div className="scp-modal-footer">
              <button className="scp-secondary-button" onClick={() => setModal("")}>Close</button>
              <button className="scp-primary-button" onClick={() => openEdit(selected)}>
                <Pencil size={17} /> Edit Internship
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
