import "../styles/Sidebar.css";
import {
  LayoutDashboard,
  UserRound,
  Layers,
  BriefcaseBusiness,
  Target,
  BookOpen,
  Map,
  ShieldCheck,
  Settings,
  CalendarDays,
  Sparkles,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Profile", icon: UserRound },
  { name: "Technical Skills", icon: Layers },
  { name: "Career Path", icon: CalendarDays },
  { name: "Internships", icon: BriefcaseBusiness },
  { name: "Skill Matching", icon: Target },
  { name: "Recommended Internships", icon: Sparkles },
  { name: "Learning Resources", icon: BookOpen },
  { name: "Roadmap", icon: Map },
  { name: "Security & Access", icon: ShieldCheck },
  { name: "Settings", icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Layers size={28} />
        </div>
        <div>
          <h2>SmartCareerPath</h2>
          <p>LEARN • IMPROVE • GROW</p>
        </div>
      </div>

      <nav className="sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <a
              href="#"
              key={item.name}
              className={`sidebar-link ${
                item.name === "Recommended Internships"
                  ? "active"
                  : ""
              }`}
            >
              <Icon size={21} />
              <span>{item.name}</span>
            </a>
          );
        })}
      </nav>
    </aside>
  );
}
