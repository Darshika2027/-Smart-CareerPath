import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Plus, Search, RefreshCw, Pencil, Archive,
  Send, Eye, X, BriefcaseBusiness, Users, FileText,
  CheckCircle2, AlertCircle, LogOut, MapPin, ExternalLink
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import "./AdminInternships.css";

const EMPTY_FORM = {
  title: "",
  organization: "",
  career_category_id: "",
  description: "",
  location: "",
  listing_type: "Demo",
  publication_status: "Draft",
  source_url: "",
  verification_details: "",
  skillIds: []
};

export default function AdminInternships({ onLogout }) {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [detailItem, setDetailItem] = useState(null);

  const notify = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const [internshipResult, categoryResult, skillResult] = await Promise.all([
        supabase
          .from("internships")
          .select(`
            *,
            career_categories ( id, name ),
            internship_skills (
              skill_id,
              skills ( id, name )
            )
          `)
          .order("created_at", { ascending: false }),

        supabase
          .from("career_categories")
          .select("id,name")
          .eq("is_active", true)
          .order("name"),

        supabase
          .from("skills")
          .select("id,name")
          .order("name")
      ]);

      if (internshipResult.error) throw internshipResult.error;
      if (categoryResult.error) throw categoryResult.error;
      if (skillResult.error) throw skillResult.error;

      setItems(internshipResult.data || []);
      setCategories(categoryResult.data || []);
      setSkills(skillResult.data || []);
    } catch (error) {
      notify(error.message || "Unable to load internship data.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const text = `${item.title} ${item.organization} ${item.location || ""}`.toLowerCase();
      const matchesSearch = text.includes(search.toLowerCase());
      const matchesStatus = statusFilter === "All" || item.publication_status === statusFilter;
      const matchesType = typeFilter === "All" || item.listing_type === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [items, search, statusFilter, typeFilter]);

  const stats = useMemo(() => ({
    total: items.length,
    draft: items.filter(x => x.publication_status === "Draft").length,
    published: items.filter(x => x.publication_status === "Published").length,
    archived: items.filter(x => x.publication_status === "Archived").length
  }), [items]);

  const updateForm = (field, value) => {
    setForm(previous => ({ ...previous, [field]: value }));
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setMessage("");
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || "",
      organization: item.organization || "",
      career_category_id: item.career_category_id || "",
      description: item.description || "",
      location: item.location || "",
      listing_type: item.listing_type || "Demo",
      publication_status: item.publication_status || "Draft",
      source_url: item.source_url || "",
      verification_details: item.verification_details || "",
      skillIds: (item.internship_skills || []).map(x => x.skill_id)
    });
    setShowForm(true);
    setMessage("");
  };

  const validate = () => {
    if (!form.title.trim()) return "Internship title is required.";
    if (!form.organization.trim()) return "Organization name is required.";
    if (!form.career_category_id) return "Select a career category.";
    if (!form.description.trim()) return "Description is required.";
    if (!["Demo", "Real", "Historical"].includes(form.listing_type)) {
      return "Select a valid listing type.";
    }
    if (!["Draft", "Published", "Archived"].includes(form.publication_status)) {
      return "Select a valid publication status.";
    }
    if (form.publication_status === "Published" && form.skillIds.length === 0) {
      return "At least one required skill is needed before publishing.";
    }
    if (form.listing_type === "Real" && form.publication_status === "Published") {
      if (!form.source_url.trim() || !form.verification_details.trim()) {
        return "Published Real listings need a source URL and verification details.";
      }
    }
    if (form.source_url.trim()) {
      try {
        const url = new URL(form.source_url);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();
      } catch {
        return "Enter a valid HTTP or HTTPS source URL.";
      }
    }
    return "";
  };

  const saveInternship = async (event) => {
    event.preventDefault();
    const validationError = validate();

    if (validationError) {
      notify(validationError, "error");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const payload = {
        title: form.title.trim(),
        organization: form.organization.trim(),
        career_category_id: form.career_category_id,
        description: form.description.trim(),
        location: form.location.trim() || null,
        listing_type: form.listing_type,
        publication_status: form.publication_status,
        source_url: form.source_url.trim() || null,
        verification_details: form.verification_details.trim() || null
      };

      let internshipId = editingId;

      if (editingId) {
        const { error } = await supabase
          .from("internships")
          .update(payload)
          .eq("id", editingId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("internships")
          .insert({ ...payload, created_by: authData.user.id })
          .select("id")
          .single();

        if (error) throw error;
        internshipId = data.id;
      }

      // Replace associations only after validating skill IDs.
      const validSkillIds = new Set(skills.map(s => s.id));
      if (form.skillIds.some(id => !validSkillIds.has(id))) {
        throw new Error("One or more selected skills are invalid. Reload and try again.");
      }

      const { error: deleteError } = await supabase
        .from("internship_skills")
        .delete()
        .eq("internship_id", internshipId);

      if (deleteError) throw deleteError;

      if (form.skillIds.length > 0) {
        const rows = [...new Set(form.skillIds)].map(skill_id => ({
          internship_id: internshipId,
          skill_id
        }));

        const { error: insertError } = await supabase
          .from("internship_skills")
          .insert(rows);

        if (insertError) {
          notify(
            "Internship was saved, but skill associations could not be updated. Please retry editing the record.",
            "error"
          );
          await loadData();
          return;
        }
      }

      notify(editingId ? "Internship updated successfully." : "Internship created successfully.");
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadData();
    } catch (error) {
      notify(error.message || "Unable to save internship.", "error");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (item, newStatus) => {
    const action = newStatus === "Archived" ? "archive" : "publish";
    const confirmation = window.confirm(
      newStatus === "Archived"
        ? `Archive "${item.title}"? It will be hidden from student listings.`
        : `Publish "${item.title}"? Students will be able to view it.`
    );

    if (!confirmation) return;

    if (newStatus === "Published") {
      const currentSkills = (item.internship_skills || []).length;
      if (currentSkills < 1) {
        notify("Add at least one required skill before publishing.", "error");
        return;
      }
      if (!item.title || !item.organization || !item.description || !item.career_category_id) {
        notify("Complete the required internship information before publishing.", "error");
        return;
      }
      if (item.listing_type === "Real" && (!item.source_url || !item.verification_details)) {
        notify("Real listings require a source URL and verification details.", "error");
        return;
      }
    }

    try {
      const { error } = await supabase
        .from("internships")
        .update({ publication_status: newStatus })
        .eq("id", item.id);

      if (error) throw error;

      notify(`Internship ${action === "archive" ? "archived" : "published"} successfully.`);
      await loadData();
    } catch (error) {
      notify(error.message || `Unable to ${action} internship.`, "error");
    }
  };

  const restoreDraft = async (item) => {
    const { error } = await supabase
      .from("internships")
      .update({ publication_status: "Draft" })
      .eq("id", item.id);

    if (error) {
      notify(error.message || "Unable to restore internship.", "error");
      return;
    }

    notify("Internship restored as Draft.");
    await loadData();
  };

  const statusClass = (status) => status.toLowerCase();

  return (
    <main className="scp-admin">
      <aside className="scp-sidebar">
        <div className="scp-brand">
          <div className="scp-brand-mark">SC</div>
          <div>
            <strong>Smart CareerPath</strong>
            <small>ADMINISTRATION</small>
          </div>
        </div>

        <div className="scp-side-label">WORKSPACE</div>
        <div className="scp-side-active">
          <LayoutDashboard size={18} />
          <span>Internship Management</span>
        </div>

        <div className="scp-side-bottom">
          <div className="scp-admin-profile">
            <div className="scp-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>Management access</small>
            </div>
          </div>
          <button className="scp-logout" onClick={onLogout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <section className="scp-main">
        <header className="scp-topbar">
          <div>
            <span className="scp-eyebrow">ADMIN WORKSPACE / SCP-15</span>
            <h1>Internship Management</h1>
            <p>Create, manage and publish internship opportunities.</p>
          </div>
          <button className="scp-primary" onClick={openCreate}>
            <Plus size={18} /> Add Internship
          </button>
        </header>

        {message && (
          <div className={`scp-alert ${messageType}`} role="status">
            {messageType === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{message}</span>
            <button onClick={() => setMessage("")} aria-label="Close message"><X size={16} /></button>
          </div>
        )}

        <div className="scp-stat-grid">
          <div className="scp-stat-card">
            <span className="scp-stat-icon blue"><BriefcaseBusiness size={20} /></span>
            <div><small>Total Opportunities</small><strong>{stats.total}</strong></div>
          </div>
          <div className="scp-stat-card">
            <span className="scp-stat-icon amber"><FileText size={20} /></span>
            <div><small>Draft</small><strong>{stats.draft}</strong></div>
          </div>
          <div className="scp-stat-card">
            <span className="scp-stat-icon green"><CheckCircle2 size={20} /></span>
            <div><small>Published</small><strong>{stats.published}</strong></div>
          </div>
          <div className="scp-stat-card">
            <span className="scp-stat-icon gray"><Archive size={20} /></span>
            <div><small>Archived</small><strong>{stats.archived}</strong></div>
          </div>
        </div>

        <section className="scp-content-card">
          <div className="scp-list-heading">
            <div>
              <h2>Internship Opportunities</h2>
              <p>Manage internship information and publication status.</p>
            </div>
            <button className="scp-refresh" onClick={loadData} disabled={loading}>
              <RefreshCw size={16} className={loading ? "scp-spin" : ""} /> Refresh
            </button>
          </div>

          <div className="scp-filters">
            <div className="scp-search">
              <Search size={18} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search title, organization or location..."
              />
            </div>

            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option>All</option>
              <option>Draft</option>
              <option>Published</option>
              <option>Archived</option>
            </select>

            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
              <option>All</option>
              <option>Demo</option>
              <option>Real</option>
              <option>Historical</option>
            </select>
          </div>

          {loading ? (
            <div className="scp-empty">Loading internship records...</div>
          ) : filteredItems.length === 0 ? (
            <div className="scp-empty">
              <BriefcaseBusiness size={35} />
              <strong>No internship opportunities found</strong>
              <span>Create an internship or change your filters.</span>
              <button className="scp-primary" onClick={openCreate}><Plus size={17} /> Add Internship</button>
            </div>
          ) : (
            <div className="scp-table-wrap">
              <table className="scp-table">
                <thead>
                  <tr>
                    <th>INTERNSHIP</th>
                    <th>CAREER CATEGORY</th>
                    <th>TYPE</th>
                    <th>STATUS</th>
                    <th>REQUIRED SKILLS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map(item => (
                    <tr key={item.id}>
                      <td>
                        <strong className="scp-job-title">{item.title}</strong>
                        <span className="scp-organization">{item.organization}</span>
                        {item.location && <span className="scp-location"><MapPin size={12} /> {item.location}</span>}
                      </td>
                      <td>{item.career_categories?.name || "—"}</td>
                      <td><span className={`scp-type ${item.listing_type.toLowerCase()}`}>{item.listing_type}</span></td>
                      <td><span className={`scp-status ${statusClass(item.publication_status)}`}>{item.publication_status}</span></td>
                      <td>{(item.internship_skills || []).length} skills</td>
                      <td>
                        <div className="scp-actions">
                          <button title="View details" onClick={() => setDetailItem(item)}><Eye size={16} /></button>
                          <button title="Edit" onClick={() => openEdit(item)}><Pencil size={16} /></button>
                          {item.publication_status !== "Published" && item.publication_status !== "Archived" && (
                            <button title="Publish" onClick={() => changeStatus(item, "Published")}><Send size={16} /></button>
                          )}
                          {item.publication_status !== "Archived" && (
                            <button title="Archive" onClick={() => changeStatus(item, "Archived")}><Archive size={16} /></button>
                          )}
                          {item.publication_status === "Archived" && (
                            <button title="Restore as Draft" onClick={() => restoreDraft(item)}><RefreshCw size={16} /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="scp-footer">
          <span>Smart CareerPath Administration</span>
          <span>Internship Management · SCP-15</span>
        </footer>
      </section>

      {showForm && (
        <div className="scp-modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget && !saving) setShowForm(false);
        }}>
          <section className="scp-modal">
            <header className="scp-modal-header">
              <div>
                <span className="scp-eyebrow">INTERNSHIP DETAILS</span>
                <h2>{editingId ? "Edit Internship" : "Create Internship"}</h2>
                <p>Enter accurate information for this opportunity.</p>
              </div>
              <button className="scp-close" onClick={() => setShowForm(false)} disabled={saving}><X /></button>
            </header>

            <form onSubmit={saveInternship}>
              <div className="scp-form-grid">
                <label className="scp-field">
                  Internship Title *
                  <input value={form.title} onChange={e => updateForm("title", e.target.value)} placeholder="e.g. Frontend Developer Intern" required />
                </label>

                <label className="scp-field">
                  Organization *
                  <input value={form.organization} onChange={e => updateForm("organization", e.target.value)} placeholder="Company or organization name" required />
                </label>

                <label className="scp-field">
                  Career Category *
                  <select value={form.career_category_id} onChange={e => updateForm("career_category_id", e.target.value)} required>
                    <option value="">Select career category</option>
                    {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </label>

                <label className="scp-field">
                  Location
                  <input value={form.location} onChange={e => updateForm("location", e.target.value)} placeholder="e.g. Colombo / Remote" />
                </label>

                <label className="scp-field">
                  Listing Type *
                  <select value={form.listing_type} onChange={e => updateForm("listing_type", e.target.value)}>
                    <option>Demo</option>
                    <option>Real</option>
                    <option>Historical</option>
                  </select>
                </label>

                <label className="scp-field">
                  Publication Status *
                  <select value={form.publication_status} onChange={e => updateForm("publication_status", e.target.value)}>
                    <option>Draft</option>
                    <option>Published</option>
                    <option>Archived</option>
                  </select>
                </label>

                <label className="scp-field scp-full">
                  Description *
                  <textarea rows="4" value={form.description} onChange={e => updateForm("description", e.target.value)} placeholder="Describe the internship opportunity..." required />
                </label>

                <label className="scp-field scp-full">
                  Source URL
                  <input type="url" value={form.source_url} onChange={e => updateForm("source_url", e.target.value)} placeholder="https://example.com/internship" />
                </label>

                {form.listing_type === "Real" && (
                  <label className="scp-field scp-full">
                    Verification Details
                    <textarea rows="3" value={form.verification_details} onChange={e => updateForm("verification_details", e.target.value)} placeholder="Explain how this listing was verified and when..." />
                  </label>
                )}

                <div className="scp-field scp-full">
                  <div className="scp-skill-heading">
                    <span>Required Technical Skills *</span>
                    <small>{form.skillIds.length} selected</small>
                  </div>
                  <div className="scp-skill-box">
                    {skills.length === 0 ? (
                      <span>No skills found. Add skills to the skills catalogue first.</span>
                    ) : skills.map(skill => (
                      <label className="scp-skill-option" key={skill.id}>
                        <input
                          type="checkbox"
                          checked={form.skillIds.includes(skill.id)}
                          onChange={e => {
                            const next = e.target.checked
                              ? [...form.skillIds, skill.id]
                              : form.skillIds.filter(id => id !== skill.id);
                            updateForm("skillIds", next);
                          }}
                        />
                        <span>{skill.name}</span>
                      </label>
                    ))}
                  </div>
                  <small className="scp-hint">At least one skill is required to publish an internship.</small>
                </div>
              </div>

              <div className="scp-form-note">
                Demo listings will be clearly labelled. Real listings require a source and verification details before publishing.
              </div>

              <div className="scp-modal-actions">
                <button type="button" className="scp-secondary" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="scp-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Internship"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {detailItem && (
        <div className="scp-modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget) setDetailItem(null);
        }}>
          <section className="scp-modal scp-detail-modal">
            <header className="scp-modal-header">
              <div>
                <span className="scp-eyebrow">INTERNSHIP INFORMATION</span>
                <h2>{detailItem.title}</h2>
                <p>{detailItem.organization}</p>
              </div>
              <button className="scp-close" onClick={() => setDetailItem(null)}><X /></button>
            </header>
            <div className="scp-detail-content">
              <p><strong>Category:</strong> {detailItem.career_categories?.name || "—"}</p>
              <p><strong>Location:</strong> {detailItem.location || "Not specified"}</p>
              <p><strong>Listing type:</strong> {detailItem.listing_type}</p>
              <p><strong>Status:</strong> {detailItem.publication_status}</p>
              <p><strong>Description:</strong></p>
              <p>{detailItem.description}</p>
              <p><strong>Required skills:</strong></p>
              <div className="scp-detail-skills">
                {(detailItem.internship_skills || []).map(x => <span key={x.skill_id}>{x.skills?.name || "Skill"}</span>)}
              </div>
              {detailItem.source_url && <a href={detailItem.source_url} target="_blank" rel="noreferrer">View source <ExternalLink size={14} /></a>}
              {detailItem.verification_details && <p><strong>Verification:</strong> {detailItem.verification_details}</p>}
            </div>
            <div className="scp-modal-actions">
              <button className="scp-secondary" onClick={() => setDetailItem(null)}>Close</button>
              <button className="scp-primary" onClick={() => { setDetailItem(null); openEdit(detailItem); }}>Edit Internship</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
