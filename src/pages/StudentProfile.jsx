
import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import "../styles/StudentProfile.css";

import {
  House,
  UserRound,
  BriefcaseBusiness,
  Building2,
  Target,
  BookOpen,
  MapPin,
  ShieldPlus,
  Settings,
  LogOut,
  GraduationCap,
  Search,
  Bell,
  ChevronDown,
  Contact,
  CalendarDays,
  Pencil,
  Mail,
  CircleCheck,
  Camera,
} from "lucide-react";

// ========================================
// SIDEBAR ICONS
// ========================================

function SidebarIcon({ name }) {
  const iconStyle = {
    width: 23,
    height: 23,
    strokeWidth: 2.3,
  };

  const icons = {
    home: <House {...iconStyle} />,
    user: <UserRound {...iconStyle} />,
    briefcase: <BriefcaseBusiness {...iconStyle} />,
    building: <Building2 {...iconStyle} />,
    target: <Target {...iconStyle} />,
    book: <BookOpen {...iconStyle} />,
    "map-pin": <MapPin {...iconStyle} />,
    shield: <ShieldPlus {...iconStyle} />,
    settings: <Settings {...iconStyle} />,
  };

  return icons[name] || null;
}

// ========================================
// STUDENT PROFILE
// ========================================

function StudentProfile({ onLogout }) {
  const [profile, setProfile] = useState({
    displayName: "",
    academicYear: "",
    studentId: "Not added",
    email: "",
  });

  const [formData, setFormData] = useState(profile);
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeNav, setActiveNav] = useState("My Profile & Skill");
  const [searchQuery, setSearchQuery] = useState("");
  const [profilePicture, setProfilePicture] = useState(null);

  const academicYearLabels = {
    "1": "1st Year",
    "2": "2nd Year",
    "3": "3rd Year",
    "4": "4th Year",
  };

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

  // ========================================
  // FETCH PROFILE
  // ========================================

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          setError("Please login to view your profile.");
          return;
        }

        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("display_name, academic_year, student_id, avatar_path")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;

        const updatedProfile = {
          displayName: data.display_name || "",
          academicYear: data.academic_year?.toString() || "",
          studentId: data.student_id || "Not added",
          email: user.email || "",
        };

        setProfile(updatedProfile);
        setFormData(updatedProfile);

        if (data.avatar_path) {
          const { data: imageData, error: imageError } =
            await supabase.storage
              .from("profile-photos")
              .createSignedUrl(data.avatar_path, 3600);

          if (imageError) {
            console.error("Profile Photo Retrieval Error:", imageError.message);
          } else {
            setProfilePicture(imageData.signedUrl);
          }
        } else {
          setProfilePicture(null);
        }
      } catch (err) {
        console.error("Profile Retrieval Error:", err.message);
        setError(err.message || "Unable to retrieve student profile.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // ========================================
  // PROFILE PHOTO UPLOAD
  // ========================================

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Please select a JPG or PNG image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB.");
      e.target.value = "";
      return;
    }

    setIsUploading(true);
    setError("");
    setMessage("");

    let uploadedFilePath = null;
    let profileUpdated = false;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Please login to upload your profile picture.");
      }

      const { data: oldProfile, error: fetchError } = await supabase
        .from("profiles")
        .select("avatar_path")
        .eq("id", user.id)
        .single();

      if (fetchError) throw fetchError;

      const oldPhotoPath = oldProfile.avatar_path;

      const fileExtension = file.type === "image/png" ? "png" : "jpg";

      uploadedFilePath = `${user.id}/${Date.now()}.${fileExtension}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-photos")
        .upload(uploadedFilePath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: imageData, error: imageError } =
        await supabase.storage
          .from("profile-photos")
          .createSignedUrl(uploadedFilePath, 3600);

      if (imageError) throw imageError;

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_path: uploadedFilePath })
        .eq("id", user.id);

      if (updateError) throw updateError;

      profileUpdated = true;
      setProfilePicture(imageData.signedUrl);
      setMessage("Profile picture uploaded successfully!");

      if (oldPhotoPath && oldPhotoPath !== uploadedFilePath) {
        const { error: deleteError } = await supabase.storage
          .from("profile-photos")
          .remove([oldPhotoPath]);

        if (deleteError) {
          console.warn("Old profile photo could not be deleted:", deleteError.message);
        }
      }
    } catch (err) {
      console.error("Profile Picture Upload Error:", err.message);

      if (uploadedFilePath && !profileUpdated) {
        const { error: cleanupError } = await supabase.storage
          .from("profile-photos")
          .remove([uploadedFilePath]);

        if (cleanupError) {
          console.error("Uploaded photo cleanup failed:", cleanupError.message);
        }
      }

      setError(err.message || "Failed to upload profile picture.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  // ========================================
  // EDIT PROFILE
  // ========================================

  const handleEdit = () => {
    setFormData(profile);
    setMessage("");
    setError("");
    setIsEditing(true);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // ========================================
  // SAVE PROFILE
  // ========================================

  const handleSave = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!formData.displayName.trim()) {
      setError("Display Name is required.");
      return;
    }

    setIsSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Please login to update your profile.");
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          display_name: formData.displayName.trim(),
          academic_year: formData.academicYear
            ? Number(formData.academicYear)
            : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      const updatedProfile = {
        ...profile,
        displayName: formData.displayName.trim(),
        academicYear: formData.academicYear,
      };

      setProfile(updatedProfile);
      setFormData(updatedProfile);
      setIsEditing(false);
      setMessage("Profile updated successfully!");
    } catch (err) {
      console.error("Profile Update Error:", err.message);
      setError(err.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  // ========================================
  // CANCEL EDIT
  // ========================================

  const handleCancel = () => {
    setFormData(profile);
    setIsEditing(false);
    setError("");
    setMessage("");
  };

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <div className="profile-layout">

      {/* SIDEBAR */}

      <aside className="sidebar-panel">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <GraduationCap size={52} strokeWidth={1.8} color="#55B8FF" />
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
            onClick={onLogout}
          >
            <span className="sidebar-menu-icon">
              <LogOut size={23} strokeWidth={2.3} />
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="profile-main">

        {/* TOP BAR */}

        <header className="profile-topbar">
          <div className="topbar-search">
            <span className="topbar-search-icon">
              <Search size={23} strokeWidth={2.3} />
            </span>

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
              <Bell size={25} strokeWidth={2.2} />
              <span className="topbar-notif-badge">2</span>
            </button>

            <div className="top-user">
              <div className="top-avatar">
                {profilePicture ? (
                  <img src={profilePicture} alt="Profile" />
                ) : (
                  profile.displayName.charAt(0).toUpperCase() || "S"
                )}
              </div>

              <div className="top-user-info">
                <span className="top-user-name">
                  {profile.displayName || "Student"}
                </span>
                <span className="top-user-role">Student Account</span>
              </div>

              <span className="top-user-chevron">
                <ChevronDown size={19} />
              </span>
            </div>
          </div>
        </header>

        <div className="profile-container">

          {/* BLUE PROFILE BANNER */}

          <section className="profile-banner">
            <div className="profile-banner-content">
              <div className="profile-banner-icon">
                <GraduationCap size={65} strokeWidth={1.7} />
              </div>

              <div className="profile-banner-text">
                <h1>My Profile</h1>
                <p>
                  View and manage your personal and academic information.
                </p>
              </div>
            </div>
          </section>

          {/* LOADING */}

          {isLoading && (
            <div className="success-message">
              Loading your profile...
            </div>
          )}

          {!isLoading && (
            <>
              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              {/* STUDENT SUMMARY */}

              <section className="student-summary">
                <div className="summary-student-info">
                  <div className="student-avatar-wrapper">
                    <div className="student-avatar">
                      {profilePicture ? (
                        <img src={profilePicture} alt="Student Profile" />
                      ) : (
                        profile.displayName.charAt(0).toUpperCase() || "S"
                      )}
                    </div>

                    <div className="photo-upload-controls">
                      <label
                        htmlFor="profilePhoto"
                        className="change-photo-button"
                        style={{
                          opacity: isUploading ? 0.6 : 1,
                          pointerEvents: isUploading ? "none" : "auto",
                        }}
                      >
                        {isUploading ? (
                          "Uploading..."
                        ) : (
                          <>
                            <Camera size={16} />
                            {" Change"}
                          </>
                        )}
                      </label>

                      <span className="photo-note">JPG/PNG · 5MB max</span>
                    </div>

                    <input
                      type="file"
                      id="profilePhoto"
                      accept="image/png, image/jpeg, image/jpg"
                      onChange={handlePhotoChange}
                      disabled={isUploading}
                      hidden
                    />
                  </div>

                  <div className="student-summary-info">
                    <h2>{profile.displayName || "Student Name"}</h2>
                    <p>Student Account</p>
                    <span className="active-status">
                      <CircleCheck size={17} />
                      Active Student
                    </span>
                  </div>
                </div>

                {/* STUDENT ID CARD */}

                <div className="summary-detail-card">
                  <div className="summary-detail-icon">
                    <Contact size={29} />
                  </div>
                  <div>
                    <span>Student ID</span>
                    <h3>{profile.studentId}</h3>
                  </div>
                </div>

                {/* ACADEMIC YEAR CARD */}

                <div className="summary-detail-card">
                  <div className="summary-detail-icon">
                    <CalendarDays size={29} />
                  </div>
                  <div>
                    <span>Academic Year</span>
                    <h3>
                      {academicYearLabels[profile.academicYear] || "Not added"}
                    </h3>
                  </div>
                </div>
              </section>

              {/* SUCCESS MESSAGE */}

              {message && (
                <div className="success-message">
                  <CircleCheck size={17} />
                  {" "}{message}
                </div>
              )}

              {/* INFORMATION CARDS LAYOUT */}

              <div className="profile-information-layout">

                {/* PERSONAL INFORMATION */}

                <section className="profile-card">
                  <div className="section-heading">
                    <div className="section-title">
                      <span className="section-icon">
                        <UserRound size={25} />
                      </span>
                      <div>
                        <h3>Personal Information</h3>
                        <p>Manage your personal and academic details.</p>
                      </div>
                    </div>

                    {!isEditing && (
                      <button
                        type="button"
                        className="edit-button"
                        onClick={handleEdit}
                      >
                        <Pencil size={17} />
                        {" Edit Profile"}
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <form onSubmit={handleSave}>
                      <div className="profile-form-grid">
                        <div className="form-group">
                          <label>
                            Display Name <span>*</span>
                          </label>
                          <input
                            type="text"
                            name="displayName"
                            value={formData.displayName}
                            onChange={handleChange}
                            placeholder="Enter your display name"
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Academic Year</label>
                          <select
                            name="academicYear"
                            value={formData.academicYear}
                            onChange={handleChange}
                          >
                            <option value="">Select Academic Year</option>
                            <option value="1">1st Year</option>
                            <option value="2">2nd Year</option>
                            <option value="3">3rd Year</option>
                            <option value="4">4th Year</option>
                          </select>
                        </div>
                      </div>

                      <p className="form-note">* Required field</p>

                      <div className="form-actions">
                        <button
                          type="submit"
                          className="save-button"
                          disabled={isSaving}
                        >
                          {isSaving ? "Saving..." : "Save Changes"}
                        </button>

                        <button
                          type="button"
                          className="cancel-button"
                          onClick={handleCancel}
                          disabled={isSaving}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="profile-detail-list">
                      <div className="profile-detail-row">
                        <div className="detail-icon">
                          <GraduationCap size={23} />
                        </div>
                        <div>
                          <span>Display Name</span>
                          <p>{profile.displayName || "Not added"}</p>
                        </div>
                      </div>

                      <div className="profile-detail-row">
                        <div className="detail-icon">
                          <GraduationCap size={23} />
                        </div>
                        <div>
                          <span>Academic Year</span>
                          <p>
                            {academicYearLabels[profile.academicYear] || "Not added"}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* ACCOUNT INFORMATION */}

                <section className="profile-card">
                  <div className="section-heading">
                    <div className="section-title">
                      <span className="section-icon">
                        <UserRound size={25} />
                      </span>
                      <div>
                        <h3>Account Information</h3>
                        <p>Your registered student account details.</p>
                      </div>
                    </div>
                  </div>

                  <div className="profile-detail-list">
                    <div className="profile-detail-row">
                      <div className="detail-icon">
                        <Contact size={23} />
                      </div>
                      <div>
                        <span>Student ID</span>
                        <p>{profile.studentId}</p>
                      </div>
                    </div>

                    <div className="profile-detail-row">
                      <div className="detail-icon">
                        <Mail size={23} />
                      </div>
                      <div>
                        <span>Email Address</span>
                        <p>{profile.email || "Not available"}</p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* FOOTER */}

              <footer className="profile-footer">
                Smart CareerPath | Build your future.
              </footer>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default StudentProfile;
