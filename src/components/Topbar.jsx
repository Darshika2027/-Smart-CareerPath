
import { Search, Bell, UserRound, ChevronDown } from "lucide-react";
import "../styles/Topbar.css";

export default function Topbar() {
  return (
    <header className="topbar">
      <div className="topbar-search">
        <Search size={20} />
        <input
          type="text"
          placeholder="Search internships, skills..."
        />
      </div>

      <div className="topbar-actions">
        <button className="notification-btn" aria-label="Notifications">
          <Bell size={21} />
          <span className="notification-dot"></span>
        </button>

        <div className="topbar-profile">
          <div className="profile-avatar">
            <UserRound size={21} />
          </div>

          <div className="profile-info">
            <h4>Student</h4>
            <p>IT Undergraduate</p>
          </div>

          <ChevronDown size={17} />
        </div>
      </div>
    </header>
  );
}
