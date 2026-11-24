
import { useState } from "react";
import CareerGoal from "./components/CareerGoal";
import "./styles/StudentProfile.css";

// SVG icons matching the My Profile Dashboard
function SidebarIcon({ name }) {
  const commonProps = {
    width: 21,
    height: 21,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  const icons = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9" />
        <path d="M9 21v-7h6v7" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
      </>
    ),
    briefcase: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V4h8v3" />
        <path d="M3 12h18" />
        <path d="M10 12v2h4v-2" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="1" />
        <path d="M9 21v-4h6v4" />
        <path d="M8 7h1M15 7h1M8 11h1M15 11h1" />
        <path d="M8 14h1M15 14h1" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
        <path d="m16 8 5-5" />
        <path d="M17 3h4v4" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" />
        <path d="M4 5.5v15" />
        <path d="M8 7h8M8 11h8" />
      </>
    ),
    "map-pin": (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
   settings: (
  <>
    <path d="M10.8 2.8h2.4l.5 2.1c.5.2 1 .5 1.4.8l2.1-.7 1.2 2.1-1.6 1.5a5 5 0 0 1 0 1.7l1.6 1.5-1.2 2.1-2.1-.7c-.4.3-.9.6-1.4.8l-.5 2.1h-2.4l-.5-2.1c-.5-.2-1-.5-1.4-.8l-2.1.7-1.2-2.1 1.6-1.5a5 5 0 0 1 0-1.7L5.6 7.1l1.2-2.1 2.1.7c.4-.3.9-.6 1.4-.8z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </>
),
  };

  return (
    <svg {...commonProps} aria-hidden="true">
      {icons[name]}
    </svg>
  );
}

const sidebarItems = [
  { label: "Dashboard", icon: "home" },
  { label: "My Profile & Skill", icon: "user" },
  { label: "Career Path", icon: "briefcase" },
  { label: "Internships", icon: "building" },
  { label: "Skill Matching", icon: "target" },
  { label: "Learning Resources", icon: "book" },
  { label: "Roadmap", icon: "map-pin" },
  { label: "Security & Access", icon: "shield" },
  { label: "Settings", icon: "settings" },
];

function CareerGoalPreview() {
  const [activeNav, setActiveNav] = useState("Career Path");
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="profile-layout">
      <aside className="sidebar-panel">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <svg
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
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
                <circle cx="44" cy="32" r="2.5" fill="#55B8FF" />
              </svg>
            </div>

            <div className="sidebar-brand-text">
              <h2>
                Smart<span>CareerPath</span>
              </h2>
              <p>LEARN • IMPROVE • GROW</p>
            </div>
          </div>

          <nav className="sidebar-menu">
            {sidebarItems.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`sidebar-menu-item ${
                  activeNav === item.label ? "active" : ""
                }`}
                onClick={() => setActiveNav(item.label)}
              >
                <span className="sidebar-menu-icon">
                  <SidebarIcon name={item.icon} />
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-logout">
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={() => {
              window.location.href = "/";
            }}
          >
            <span className="sidebar-menu-icon">
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 17l5-5-5-5" />
                <path d="M15 12H3" />
                <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
              </svg>
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="profile-main">
        <header className="profile-topbar">
          <div className="topbar-search">
            <span className="topbar-search-icon">⌕</span>
            <input
              type="text"
              placeholder="Search internships, skills, or resources..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="topbar-notif-btn"
              aria-label="Notifications"
            >
              ♧
              <span className="topbar-notif-badge">2</span>
            </button>

            <div className="top-user">
              <div className="top-avatar">S</div>
              <div className="top-user-info">
                <span className="top-user-name">Student</span>
                <span className="top-user-role">Undergraduate</span>
              </div>
              <span className="top-user-chevron">⌄</span>
            </div>
          </div>
        </header>

        <div className="profile-container">
          <CareerGoal embedded />
        </div>
      </main>
    </div>
  );
}

export default CareerGoalPreview;
