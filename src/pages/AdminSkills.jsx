
import React, { useState, useEffect } from "react";

import {
  Search,
  Plus,
  Pencil,
  Ban,
  CheckCircle,
  Code2,
  LogOut,
  X,
  LayoutDashboard,
  Users,
  BriefcaseBusiness,
  BookOpen,
  Map as MapIcon,
  ChartNoAxesCombined,
  Settings,
} from "lucide-react";

import { supabase } from "../lib/supabaseClient";
import "../styles/AdminSkills.css";

function AdminSkills({ onLogout, onOpenInternships, onOpenRoadmaps }) {
  const [search, setSearch] = useState("");
  const [skills, setSkills] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [skillName, setSkillName] = useState("");
  const [category, setCategory] = useState("");
  const [editId, setEditId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const pageSize = 10;

  // =========================================
  // LOAD SKILLS FROM SUPABASE
  // =========================================

  const fetchSkills = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("skills")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      console.error("Error loading skills:", error.message);
      alert("Unable to load skills: " + error.message);
    } else {
      setSkills(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchSkills();
  }, []);

  // =========================================
  // SEARCH & PAGINATION
  // =========================================

  const filteredSkills = skills.filter(
    (skill) =>
      (skill.name || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (skill.category || "")
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSkills.length / pageSize)
  );

  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;

  const paginatedSkills = filteredSkills.slice(
    startIndex,
    startIndex + pageSize
  );

  const showingFrom =
    filteredSkills.length === 0 ? 0 : startIndex + 1;

  const showingTo = Math.min(
    startIndex + pageSize,
    filteredSkills.length
  );

  // =========================================
  // STATISTICS
  // =========================================

  const activeCount = skills.filter(
    (skill) => skill.is_active
  ).length;

  const inactiveCount = skills.length - activeCount;

  // =========================================
  // CLOSE FORM
  // =========================================

  const closeForm = () => {
    setShowForm(false);
    setSkillName("");
    setCategory("");
    setEditId(null);
  };

  // =========================================
  // OPEN ADD FORM
  // =========================================

  const openAddForm = () => {
    setEditId(null);
    setSkillName("");
    setCategory("");
    setShowForm(true);
  };

  // =========================================
  // SAVE OR UPDATE SKILL
  // =========================================

  const handleSave = async (e) => {
    e.preventDefault();

    const trimmedName = skillName.trim();
    const trimmedCategory = category.trim();

    if (!trimmedName || !trimmedCategory) {
      alert("Please fill in all required fields.");
      return;
    }

    const duplicate = skills.some(
      (skill) =>
        skill.name.toLowerCase() ===
          trimmedName.toLowerCase() &&
        skill.id !== editId
    );

    if (duplicate) {
      alert("This skill already exists!");
      return;
    }

    setSaving(true);

    let error;

    if (editId !== null) {
      const result = await supabase
        .from("skills")
        .update({
          name: trimmedName,
          category: trimmedCategory,
        })
        .eq("id", editId);

      error = result.error;
    } else {
      const result = await supabase
        .from("skills")
        .insert([
          {
            name: trimmedName,
            category: trimmedCategory,
            is_active: true,
          },
        ]);

      error = result.error;
    }

    setSaving(false);

    if (error) {
      console.error("Error saving skill:", error.message);
      alert("Unable to save skill: " + error.message);
      return;
    }

    const wasEditing = editId !== null;

    closeForm();
    await fetchSkills();

    alert(
      wasEditing
        ? "Skill updated successfully!"
        : "New skill added successfully!"
    );
  };

  // =========================================
  // EDIT SKILL
  // =========================================

  const handleEdit = (skill) => {
    setEditId(skill.id);
    setSkillName(skill.name);
    setCategory(skill.category);
    setShowForm(true);
  };

  // =========================================
  // ACTIVATE / DEACTIVATE SKILL
  // =========================================

  const toggleStatus = async (skill) => {
    const newStatus = !skill.is_active;

    const { error } = await supabase
      .from("skills")
      .update({ is_active: newStatus })
      .eq("id", skill.id);

    if (error) {
      console.error("Error updating status:", error.message);
      alert("Unable to update status: " + error.message);
      return;
    }

    await fetchSkills();
  };

  // =========================================
  // UI
  // =========================================

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <div className="admin-sidebar-top">

          {/* BRAND */}

          <div className="admin-brand">

            <div className="brand-icon">

              <svg
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M4 17L24 7L44 17L24 27L4 17Z"
                  stroke="#55B8FF"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />

                <path
                  d="M12 22V32C19 38 29 38 36 32V22"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                <path
                  d="M44 17V29"
                  stroke="#55B8FF"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                <circle
                  cx="44"
                  cy="32"
                  r="2.5"
                  fill="#55B8FF"
                />

              </svg>

            </div>

            <div className="admin-brand-text">

              <h2>
                Smart<span>CareerPath</span>
              </h2>

              <p>LEARN • IMPROVE • GROW</p>

            </div>

          </div>

          {/* NAVIGATION */}

          <nav className="admin-menu">

            <div className="admin-nav-title">
              OVERVIEW
            </div>

            <button
              type="button"
              className="admin-nav-item"
            >
              <span className="admin-nav-icon">
                <LayoutDashboard size={21} />
              </span>
              <span>Dashboard</span>
            </button>

            <div className="admin-nav-title">
              MANAGEMENT
            </div>

            <button
              type="button"
              className="admin-nav-item active"
            >
              <span className="admin-nav-icon">
                <Code2 size={21} />
              </span>
              <span>Technical Skills</span>
            </button>

            <button
              type="button"
              className="admin-nav-item"
            >
              <span className="admin-nav-icon">
                <Users size={21} />
              </span>
              <span>Students</span>
            </button>

            <button
              type="button" onClick={onOpenInternships}
              className="admin-nav-item"
            >
              <span className="admin-nav-icon">
                <BriefcaseBusiness size={21} />
              </span>
              <span>Internships</span>
            </button>

            <button
              type="button"
              onClick={onOpenRoadmaps}
              className="admin-nav-item"
            >
              <span className="admin-nav-icon">
                <MapIcon size={21} />
              </span>
              <span>Career Roadmaps</span>
            </button>

            <button
              type="button"
              className="admin-nav-item"
            >
              <span className="admin-nav-icon">
                <BookOpen size={21} />
              </span>
              <span>Learning Resources</span>
            </button>

            <div className="admin-nav-title">
              SYSTEM
            </div>

            <button
              type="button"
              className="admin-nav-item"
            >
              <span className="admin-nav-icon">
                <ChartNoAxesCombined size={21} />
              </span>
              <span>Reports</span>
            </button>

            <button
              type="button"
              className="admin-nav-item"
            >
              <span className="admin-nav-icon">
                <Settings size={21} />
              </span>
              <span>Settings</span>
            </button>

          </nav>

        </div>

        {/* LOGOUT */}

        <div className="admin-sidebar-bottom">

          <button
            className="admin-logout"
            type="button"
            onClick={onLogout}
          >
            <span className="admin-logout-icon">
              <LogOut size={21} />
            </span>
            <span>Logout</span>
          </button>

        </div>

      </aside>

      {/* MAIN PANEL */}

      <main className="admin-main">

        {/* TOPBAR */}

        <header className="admin-topbar">

          <div className="admin-header-title">

            <span className="breadcrumb">
              Management / Technical Skills
            </span>

            <h1>Skill Catalogue Management</h1>

          </div>

          <div className="admin-top-label">
            <span className="online-dot"></span>
            Administrator
          </div>

        </header>

        {/* MAIN CONTENT */}

        <section className="admin-content">

          {/* SKILLS HEADER */}

          <div className="skills-slim-banner">

            <div className="skills-slim-left">

              <div className="skills-slim-icon">
                <Code2 size={27} />
              </div>

              <div className="skills-slim-text">

                <div className="skills-slim-title-row">

                  <h2>
                    Technical Skills Management
                  </h2>

                  <span className="skills-slim-badge">
                    <span className="badge-dot"></span>
                    System Active
                  </span>

                </div>

                <p>
                  Manage, organize and maintain the technical
                  skills catalogue for Smart CareerPath students.
                </p>

              </div>

            </div>

            <div className="skills-slim-actions">

              <button
                className="add-skill-btn"
                type="button"
                onClick={openAddForm}
              >
                <Plus size={19} />
                Add New Skill
              </button>

            </div>

          </div>

          {/* STATISTICS CARDS */}

          <div className="admin-stats">

            <div className="stat-card total-card">

              <div className="stat-card-top">

                <div className="stat-icon total-icon">
                  <Code2 size={22} />
                </div>

                <span className="stat-tag total-tag">
                  Catalogue
                </span>

              </div>

              <h2>{skills.length}</h2>

              <span className="stat-title">
                Total Skills
              </span>

              <small>
                All catalogue skills
              </small>

            </div>

            <div className="stat-card active-card">

              <div className="stat-card-top">

                <div className="stat-icon active-icon">
                  <CheckCircle size={22} />
                </div>

                <span className="stat-tag active-tag">
                  Active
                </span>

              </div>

              <h2>{activeCount}</h2>

              <span className="stat-title">
                Active Skills
              </span>

              <small>
                Available for students
              </small>

            </div>

            <div className="stat-card inactive-card">

              <div className="stat-card-top">

                <div className="stat-icon inactive-icon">
                  <Ban size={22} />
                </div>

                <span className="stat-tag inactive-tag">
                  Inactive
                </span>

              </div>

              <h2>{inactiveCount}</h2>

              <span className="stat-title">
                Inactive Skills
              </span>

              <small>
                Not available for selection
              </small>

            </div>

          </div>

          {/* SKILLS TABLE */}

          <div className="skills-panel pro-skills-panel">

            <div className="skills-panel-header">

              <div>

                <h3>All Technical Skills</h3>

                <p>
                  View, search and manage skill records.
                </p>

              </div>

              {/* SEARCH BAR */}

              <div className="skill-search">

                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search skills..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                />

              </div>

            </div>

            {/* TABLE */}

            <div className="skills-table-wrapper">

              <table className="skills-table pro-skills-table">

                <thead>

                  <tr>
                    <th>SKILL NAME</th>
                    <th>CATEGORY</th>
                    <th>STATUS</th>
                    <th className="col-actions-head">ACTIONS</th>
                  </tr>

                </thead>

                <tbody>

                  {loading ? (

                    <tr>
                      <td
                        colSpan="4"
                        className="empty-skills"
                      >
                        Loading skills...
                      </td>
                    </tr>

                  ) : (

                    paginatedSkills.map((skill) => (

                      <tr
                        key={skill.id}
                        className="pro-skill-row"
                      >

                        {/* SKILL NAME */}

                        <td>

                          <div className="skill-name-cell">

                            <div className="skill-icon">
                              <Code2 size={18} />
                            </div>

                            <strong>
                              {skill.name}
                            </strong>

                          </div>

                        </td>

                        {/* CATEGORY */}

                        <td>
                          <span className="pro-category-pill">
                            {skill.category}
                          </span>
                        </td>

                        {/* STATUS */}

                        <td>

                          <span
                            className={
                              skill.is_active
                                ? "status-badge active-status pro-status-badge"
                                : "status-badge inactive-status pro-status-badge"
                            }
                          >
                            <span className="pro-status-dot"></span>

                            {skill.is_active
                              ? "Active"
                              : "Inactive"}
                          </span>

                        </td>

                        {/* ACTIONS */}

                        <td>

                          <div className="skill-actions pro-skill-actions">

                            {/* EDIT */}

                            <button
                              className="edit-action pro-action-btn"
                              type="button"
                              title="Edit skill"
                              onClick={() => handleEdit(skill)}
                            >
                              <Pencil size={16} />
                            </button>

                            {/* ACTIVATE / DEACTIVATE */}

                            <button
                              className="status-action pro-action-btn"
                              type="button"
                              title={
                                skill.is_active
                                  ? "Deactivate"
                                  : "Activate"
                              }
                              onClick={() => toggleStatus(skill)}
                            >

                              {skill.is_active ? (
                                <Ban size={16} />
                              ) : (
                                <CheckCircle size={16} />
                              )}

                            </button>

                          </div>

                        </td>

                      </tr>

                    ))

                  )}

                  {/* NO SKILLS FOUND */}

                  {!loading && filteredSkills.length === 0 && (

                    <tr>
                      <td
                        colSpan="4"
                        className="empty-skills"
                      >
                        No skills found.
                      </td>
                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            {/* PAGINATION */}

            <div className="pro-table-footer">

              <span className="pro-showing-text">
                Showing {showingFrom}–{showingTo} of{" "}
                {filteredSkills.length} records
              </span>

              <div className="pro-pagination">

                <span className="pro-page-info">
                  Page {safePage} of {totalPages}
                </span>

                <button
                  type="button"
                  className="pro-page-btn"
                  disabled={safePage <= 1}
                  onClick={() =>
                    setCurrentPage((p) => Math.max(1, p - 1))
                  }
                >
                  &lt; Prev
                </button>

                <button
                  type="button"
                  className="pro-page-btn"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) =>
                      Math.min(totalPages, p + 1)
                    )
                  }
                >
                  Next &gt;
                </button>

              </div>

            </div>

          </div>

          {/* FOOTER */}

          <footer className="admin-footer">
            Smart CareerPath | Build your future.
          </footer>

        </section>

      </main>

      {/* ADD / EDIT SKILL MODAL */}

      {showForm && (

        <div className="skill-modal-overlay">

          <div className="skill-modal">

            <div className="modal-header">

              <div>

                <h2>
                  {editId !== null
                    ? "Edit Skill"
                    : "Add New Skill"}
                </h2>

                <p>
                  Enter the technical skill details.
                </p>

              </div>

              <button
                className="modal-close"
                type="button"
                onClick={closeForm}
              >
                <X size={21} />
              </button>

            </div>

            {/* FORM */}

            <form onSubmit={handleSave}>

              <label>
                Skill Name
              </label>

              <input
                type="text"
                placeholder="Enter skill name"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                required
              />

              <label>
                Category
              </label>

              <input
                type="text"
                placeholder="Enter category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              />

              {/* MODAL BUTTONS */}

              <div className="modal-buttons">

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editId !== null
                    ? "Update Skill"
                    : "Save Skill"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default AdminSkills;
