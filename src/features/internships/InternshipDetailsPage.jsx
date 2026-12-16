import React from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  Layers3,
  FileText,
  Code2,
  Link2,
  ShieldCheck,
  Pencil,
  Bell,
  GraduationCap,
  LayoutDashboard,
  Settings,
  LogOut,
  LockKeyhole,
} from "lucide-react";

import "./InternshipDetailsPage.css";

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="id-row">
      <div className="id-label">
        <Icon size={23} />
        <strong>{label}</strong>
      </div>
      <div className="id-value">{children}</div>
    </div>
  );
}

export default function InternshipDetailsPage({
  record,
  onBack,
  onEdit,
  onLogout,
}) {
  if (!record) return null;

  const status = record.listing_status || "Draft";
  const type = record.listing_type || "Demo";

  const skills =
    record.requiredSkills ||
    record.internship_skills?.map(
      (item) => item.skill || item.skills || item
    ) ||
    [];

  const careerName =
    record.career?.name ||
    record.career_path?.name ||
    record.career_category?.name ||
    record.career_category_name ||
    "Not provided";

  const verificationDetails =
    record.verification_details ||
    record.eligibility_notes ||
    "Not provided";

  return (
    <div className="id-page">

      <aside className="id-sidebar">
        <div className="id-brand">
          <div className="id-logo">
            <GraduationCap size={35} />
          </div>
          <div>
            <strong>Smart<span>CareerPath</span></strong>
            <small>LEARN · IMPROVE · GROW</small>
          </div>
        </div>

        <div className="id-sidebar-heading">
          ADMINISTRATOR PORTAL
        </div>

        <nav className="id-nav">
          <button onClick={onBack}>
            <LayoutDashboard />
            Dashboard
          </button>

          <button className="active" onClick={onBack}>
            <BriefcaseBusiness />
            Internship Management
          </button>

          <button onClick={onBack}>
            <Layers3 />
            Skill Catalogue
          </button>

          <button onClick={onBack}>
            <LockKeyhole />
            Security & Access
          </button>

          <button onClick={onBack}>
            <Settings />
            Settings
          </button>
        </nav>

        <button className="id-logout" onClick={onLogout}>
          <LogOut />
          Logout
        </button>
      </aside>

      <main className="id-main">

        <header className="id-topbar">
          <strong>Administrator Portal</strong>

          <div className="id-user-area">
            <button
              className="id-notification"
              aria-label="Notifications"
              type="button"
            >
              <Bell size={26} />
              <i />
            </button>

            <div className="id-avatar">A</div>

            <div className="id-user">
              <strong>Administrator</strong>
              <span>Admin account</span>
            </div>
          </div>
        </header>

        <div className="id-content">

          <button
            className="id-back-top"
            onClick={onBack}
            type="button"
          >
            <ArrowLeft size={20} />
            Back to Internships
          </button>

          <section className="id-hero">
            <div className="id-hero-icon">
              <BriefcaseBusiness size={48} />
            </div>

            <div className="id-hero-line" />

            <div className="id-hero-copy">
              <h1>Internship Details</h1>
              <p>
                View the complete information of the internship opportunity.
              </p>
            </div>

            <div className="id-hero-art">
              <div className="id-laptop">
                <Code2 size={65} />
                <Settings size={40} />
              </div>
            </div>
          </section>

          <section className="id-card">

            <div className="id-card-heading">
              <div className="id-company-icon">
                <Building2 size={45} />
              </div>

              <div className="id-title">
                <h2>
                  {record.title || "Untitled Internship"}
                </h2>

                <p>
                  {record.company_name ||
                    record.organization ||
                    "Organization not provided"}
                </p>

                <div className="id-badges">
                  <span className={`id-status ${status.toLowerCase()}`}>
                    {status === "Published" ? "✓ " : ""}
                    {status}
                  </span>

                  <span className={`id-type ${type.toLowerCase()}`}>
                    {type}
                  </span>
                </div>
              </div>

              {type === "Demo" && (
                <div className="id-demo">
                  <span className="id-info">i</span>
                  <div>
                    <strong>Demonstration opportunity</strong>
                    <p>
                      This is academic testing data and not a genuine vacancy.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="id-separator" />

            <div className="id-information">

              <DetailRow icon={Layers3} label="Career Category">
                {careerName}
              </DetailRow>

              <DetailRow icon={FileText} label="Internship Description">
                {record.description || "No description provided."}
              </DetailRow>

              <DetailRow icon={Code2} label="Required Technical Skills">
                <div className="id-skills">
                  {skills.length > 0 ? (
                    skills.map((skill, index) => (
                      <span key={skill.id || index}>
                        {skill.name || skill.skill_name || skill}
                      </span>
                    ))
                  ) : (
                    <span className="id-empty">
                      No required skills associated.
                    </span>
                  )}
                </div>
              </DetailRow>

              <DetailRow icon={Link2} label="Source Information">
                {record.source_url ? (
                  <a
                    href={record.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {record.source_url}
                  </a>
                ) : "Not provided"}
              </DetailRow>

              <DetailRow icon={ShieldCheck} label="Verification Details">
                {verificationDetails}
              </DetailRow>

            </div>

            <footer className="id-actions">
              <button
                className="id-back-bottom"
                onClick={onBack}
                type="button"
              >
                <ArrowLeft size={20} />
                Back to Internships
              </button>

              <button
                className="id-edit"
                onClick={onEdit}
                type="button"
              >
                <Pencil size={20} />
                Edit Internship
              </button>
            </footer>

          </section>
        </div>
      </main>
    </div>
  );
}
