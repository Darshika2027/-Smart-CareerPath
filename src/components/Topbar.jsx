
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  UserRound,
  ChevronDown,
  LogOut,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "../styles/Topbar.css";

export default function Topbar({ searchTerm, setSearchTerm }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    const { error } = await supabase.auth.signOut();

    setLoading(false);

    if (error) {
      alert("Logout failed: " + error.message);
      return;
    }

    navigate("/login", { replace: true });
  }

  return (
    <header className="topbar">
      <div className="topbar-search">
        <Search size={20} />

        <input
          type="text"
          placeholder="Search internships, companies, skills..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="topbar-actions">
        <button
          className="notification-btn"
          aria-label="Notifications"
          type="button"
        >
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

        <button
          type="button"
          className="logout-btn"
          onClick={handleLogout}
          disabled={loading}
        >
          <LogOut size={17} />
          {loading ? "Logging out..." : "Logout"}
        </button>
      </div>
    </header>
  );
}
