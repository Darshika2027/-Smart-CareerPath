
import React, { useState } from "react";

import {
  Search,
  Plus,
  Pencil,
  Ban,
  CheckCircle,
  Code2,
  LogOut,
  X,
} from "lucide-react";

import "../styles/AdminSkills.css";

function AdminSkills({ onLogout }) {
  const [search, setSearch] = useState("");

  // Temporary UI data
  const [skills, setSkills] = useState([
    { id: 1, name: "React", category: "Frontend", active: true },
    { id: 2, name: "Java", category: "Programming", active: true },
    { id: 3, name: "PHP", category: "Backend", active: false },
    { id: 4, name: "Python", category: "Programming", active: true },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [skillName, setSkillName] = useState("");
  const [category, setCategory] = useState("");
  const [editId, setEditId] = useState(null);

  // SEARCH SKILLS
  const filteredSkills = skills.filter((skill) =>
    skill.name.toLowerCase().includes(search.toLowerCase()) ||
    skill.category.toLowerCase().includes(search.toLowerCase())
  );

  // SAVE OR UPDATE SKILL
  const handleSave = (e) => {
    e.preventDefault();

    const trimmedName = skillName.trim();
    const trimmedCategory = category.trim();

    if (!trimmedName || !trimmedCategory) return;

    const duplicate = skills.some(
      (skill) =>
        skill.name.toLowerCase() === trimmedName.toLowerCase() &&
        skill.id !== editId
    );

    if (duplicate) {
      alert("This skill already exists!");
      return;
    }

    if (editId !== null) {
      setSkills((prev) =>
        prev.map((skill) =>
          skill.id === editId
            ? {
                ...skill,
                name: trimmedName,
                category: trimmedCategory,
              }
            : skill
        )
      );
    } else {
      setSkills((prev) => [
        ...prev,
        {
          id: Date.now(),
          name: trimmedName,
          category: trimmedCategory,
          active: true,
        },
      ]);
    }

    closeForm();
  };

  // EDIT SKILL
  const handleEdit = (skill) => {
    setEditId(skill.id);
    setSkillName(skill.name);
    setCategory(skill.category);
    setShowForm(true);
  };

  // ACTIVATE / DEACTIVATE SKILL
  const toggleStatus = (id) => {
    setSkills((prev) =>
      prev.map((skill) =>
        skill.id === id
          ? { ...skill, active: !skill.active }
          : skill
      )
    );
  };

  // CLOSE MODAL
  const closeForm = () => {
    setShowForm(false);
    setSkillName("");
    setCategory("");
    setEditId(null);
  };

  // COUNTS
  const activeCount = skills.filter((skill) => skill.active).length;
  const inactiveCount = skills.length - activeCount;

  return (
    <div className="admin-layout">

      {/* =================================
          LEFT SIDEBAR
      ================================= */}

      <aside className="admin-sidebar">

        <div className="admin-sidebar-top">

          {/* BRAND LOGO */}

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

          <div className="admin-nav-title">
            MANAGEMENT
          </div>

          <nav className="admin-menu">

            <button
              type="button"
              className="admin-nav-item active"
            >

              <span className="admin-nav-icon">
                <Code2 size={21} />
              </span>

              <span>Skill Catalogue</span>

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

      {/* =================================
          RIGHT MAIN PANEL
      ================================= */}

      <main className="admin-main">

        {/* TOP HEADER */}

        <header className="admin-topbar">

          <div className="admin-header-title">

            <span className="breadcrumb">
              Management / Skills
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

          {/* PAGE HEADING */}

          <div className="admin-welcome">

            <div>

              <div className="admin-page-title">

                <div className="admin-page-title-icon">
                  <Code2 size={27} />
                </div>

                <div>

                  <h2>Technical Skills</h2>

                  <p>
                    Manage the technical skills available in Smart CareerPath.
                  </p>

                </div>

              </div>

            </div>

            <button
              className="add-skill-btn"
              type="button"
              onClick={() => setShowForm(true)}
            >

              <Plus size={19} />

              Add New Skill

            </button>

          </div>

          {/* STATISTICS */}

          <div className="admin-stats">

            <div className="stat-card">

              <span>Total Skills</span>

              <h2>{skills.length}</h2>

              <small>All catalogue skills</small>

            </div>

            <div className="stat-card">

              <span>Active Skills</span>

              <h2>{activeCount}</h2>

              <small>Available for students</small>

            </div>

            <div className="stat-card">

              <span>Inactive Skills</span>

              <h2>{inactiveCount}</h2>

              <small>Not available for selection</small>

            </div>

          </div>

          {/* SKILLS TABLE */}

          <div className="skills-panel">

            <div className="skills-panel-header">

              <div>

                <h3>All Technical Skills</h3>

                <p>
                  View, search and manage skill records.
                </p>

              </div>

              <div className="skill-search">

                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search skills..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

              </div>

            </div>

            <div className="skills-table-wrapper">

              <table className="skills-table">

                <thead>

                  <tr>
                    <th>SKILL NAME</th>
                    <th>CATEGORY</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>

                </thead>

                <tbody>

                  {filteredSkills.map((skill) => (

                    <tr key={skill.id}>

                      <td>

                        <div className="skill-name-cell">

                          <div className="skill-icon">
                            <Code2 size={18} />
                          </div>

                          <strong>{skill.name}</strong>

                        </div>

                      </td>

                      <td>{skill.category}</td>

                      <td>

                        <span
                          className={
                            skill.active
                              ? "status-badge active-status"
                              : "status-badge inactive-status"
                          }
                        >

                          {skill.active ? "Active" : "Inactive"}

                        </span>

                      </td>

                      <td>

                        <div className="skill-actions">

                          <button
                            className="edit-action"
                            type="button"
                            title="Edit skill"
                            onClick={() => handleEdit(skill)}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            className="status-action"
                            type="button"
                            title={
                              skill.active
                                ? "Deactivate"
                                : "Activate"
                            }
                            onClick={() => toggleStatus(skill.id)}
                          >

                            {skill.active ? (
                              <Ban size={17} />
                            ) : (
                              <CheckCircle size={17} />
                            )}

                          </button>

                        </div>

                      </td>

                    </tr>

                  ))}

                  {filteredSkills.length === 0 && (

                    <tr>

                      <td colSpan="4" className="empty-skills">
                        No skills found.
                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </div>

          {/* FOOTER */}

          <footer className="admin-footer">
            Smart CareerPath | Build your future.
          </footer>

        </section>

      </main>

      {/* =================================
          ADD / EDIT MODAL
      ================================= */}

      {showForm && (

        <div className="skill-modal-overlay">

          <div className="skill-modal">

            <div className="modal-header">

              <div>

                <h2>
                  {editId !== null ? "Edit Skill" : "Add New Skill"}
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

            <form onSubmit={handleSave}>

              <label>Skill Name</label>

              <input
                type="text"
                placeholder="Enter skill name"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                required
              />

              <label>Category</label>

              <input
                type="text"
                placeholder="Enter category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              />

              <div className="modal-buttons">

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-btn"
                >
                  {editId !== null ? "Update Skill" : "Save Skill"}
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
