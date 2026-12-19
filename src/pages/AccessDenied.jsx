import React from "react";
import {
  GraduationCap,
  Home,
  UserRound,
  Target,
  CalendarDays,
  BriefcaseBusiness,
  CircleUserRound,
  BookOpen,
  ShieldCheck,
  Settings,
  Bell,
  ChevronDown,
  Search,
  ArrowLeft,
  LockKeyhole
} from "lucide-react";

import "./AccessDenied.css";

export default function AccessDenied({
  onBackToDashboard,
  onBackToInternships,
  onLogout
}) {
  const navigation = [
    { label: "Dashboard", icon: Home },
    { label: "My Profile", icon: UserRound },
    { label: "Technical Skills", icon: Target },
    { label: "Career Path", icon: CalendarDays },
    { label: "Internships", icon: BriefcaseBusiness },
    { label: "Skill Matching", icon: CircleUserRound },
    { label: "Learning Resources", icon: BookOpen },
    { label: "Roadmap", icon: ShieldCheck },
    { label: "Security & Access", icon: ShieldCheck },
    { label: "Settings", icon: Settings }
  ];

  return (
    <div className="scp26-layout">

      {/* LEFT SIDEBAR */}
      <aside className="scp26-sidebar">

        <div className="scp26-brand">
          <div className="scp26-logo">
            <GraduationCap size={43} />
          </div>

          <div className="scp26-brand-name">
            <h2>
              Smart<span>CareerPath</span>
            </h2>
            <p>LEARN · IMPROVE · GROW</p>
          </div>
        </div>

        <nav className="scp26-navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              type="button"
              key={label}
              className={`scp26-nav-item ${
                label === "Security & Access" ? "selected" : ""
              }`}
              onClick={() => {
                if (label === "Dashboard") {
                  onBackToDashboard?.();
                }

                if (label === "Internships") {
                  onBackToInternships?.();
                }
              }}
            >
              <Icon size={25} strokeWidth={2} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

      </aside>

      {/* RIGHT MAIN AREA */}
      <main className="scp26-main">

        {/* TOP HEADER */}
        <header className="scp26-header">

          <div className="scp26-search">
            <Search size={23} />
            <input
              type="search"
              placeholder="Search internships, skills, or resources..."
              aria-label="Search internships, skills, or resources"
            />
          </div>

          <div className="scp26-header-user">

            <button
              type="button"
              className="scp26-notification"
              aria-label="Notifications"
            >
              <Bell size={27} />
              <span className="scp26-notification-dot" />
            </button>

            <div className="scp26-avatar">S</div>

            <div className="scp26-user-details">
              <strong>Student</strong>
              <span>Student Account</span>
            </div>

            <button
              type="button"
              className="scp26-dropdown"
              onClick={onLogout}
              aria-label="Account menu"
            >
              <ChevronDown size={23} />
            </button>

          </div>
        </header>

        {/* PAGE CONTENT */}
        <section className="scp26-content">

          <div className="scp26-card">

            {/* SHIELD ILLUSTRATION */}
            <div className="scp26-illustration">

              <div className="scp26-cloud" />

              <div className="scp26-shield">
                <div className="scp26-shield-inner">
                  <div className="scp26-lock">
                    <LockKeyhole size={85} strokeWidth={2.5} />
                  </div>
                </div>
              </div>

              <span className="scp26-ray ray1" />
              <span className="scp26-ray ray2" />
              <span className="scp26-ray ray3" />

            </div>

            {/* ACCESS DENIED MESSAGE */}
            <h1>Access Denied</h1>

            <p className="scp26-description">
              You do not have permission to access this page.
              <br />
              Administrator access is required.
            </p>

            {/* DASHBOARD BUTTON */}
            <button
              type="button"
              className="scp26-dashboard-btn"
              onClick={onBackToDashboard}
            >
              <Home size={31} />
              <span>Back to Dashboard</span>
            </button>

            {/* INTERNSHIPS LINK */}
            <button
              type="button"
              className="scp26-internships-btn"
              onClick={onBackToInternships}
            >
              <ArrowLeft size={25} />
              <span>Back to Internships</span>
            </button>

          </div>
        </section>

      </main>
    </div>
  );
}
