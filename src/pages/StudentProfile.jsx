
import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import TechnicalSkills from "./TechnicalSkills";
import "../styles/StudentProfile.css";
import InternshipBrowsing from "../InternshipBrowsing";
import SkillMatching from "../features/matching/SkillMatching";
import RecommendedInternships from "./RecommendedInternships";
import CareerGoal from "../components/CareerGoal";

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
} from "lucide-react";

// ========================================
// SIDEBAR ICON COMPONENT
// ========================================

function SidebarIcon({ name }) {
  const iconStyle = {
    width: 21,
    height: 21,
    strokeWidth: 2,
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
// STUDENT PROFILE COMPONENT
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

  const [activeNav, setActiveNav] = useState("My Profile");
  const [matchingTab, setMatchingTab] = useState("coverage");
  const [searchQuery, setSearchQuery] = useState("");
  const [profilePicture, setProfilePicture] = useState(null);

  const academicYearLabels = {
    "1": "1st Year",
    "2": "2nd Year",
    "3": "3rd Year",
    "4": "4th Year",
  };

  // ========================================
  // SIDEBAR ITEMS
  // ========================================

  const sidebarItems = [
    { label: "Dashboard", icon: "home" },
    { label: "My Profile", icon: "user" },
    { label: "Technical Skills", icon: "target" },
    { label: "Career Path", icon: "briefcase" },
    { label: "Internships", icon: "building" },
    { label: "Skill Matching", icon: "target" },
    { label: "Learning Resources", icon: "book" },
    { label: "Roadmap", icon: "map-pin" },
    { label: "Security & Access", icon: "shield" },
    { label: "Settings", icon: "settings" },
  ];

  // ========================================
  // FETCH STUDENT PROFILE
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
          .select(
            "display_name, academic_year, student_id, avatar_path"
          )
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

        // Retrieve saved profile picture

        if (data.avatar_path) {
          const {
            data: imageData,
            error: imageError,
          } = await supabase.storage
            .from("profile-photos")
            .createSignedUrl(data.avatar_path, 3600);

          if (imageError) {
            console.error(
              "Profile Photo Retrieval Error:",
              imageError.message
            );
          } else {
            setProfilePicture(imageData.signedUrl);
          }
        } else {
          setProfilePicture(null);
        }

        console.log("Student Profile Retrieved Successfully!");
      } catch (err) {
        console.error("Profile Retrieval Error:", err.message);

        setError(
          err.message || "Unable to retrieve student profile."
        );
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

    // Allow only JPG and PNG files

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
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
        throw new Error(
          "Please login to upload your profile picture."
        );
      }

      // Get existing profile picture path

      const { data: existingProfile, error: existingError } =
        await supabase
          .from("profiles")
          .select("avatar_path")
          .eq("id", user.id)
          .single();

      if (existingError) throw existingError;

      const oldAvatarPath = existingProfile?.avatar_path || null;

      // Create a unique file path

      const fileExtension =
        file.type === "image/png" ? "png" : "jpg";

      const fileName = `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.${fileExtension}`;

      uploadedFilePath = `${user.id}/${fileName}`;

      // Upload image to Supabase Storage

      const { error: uploadError } = await supabase.storage
        .from("profile-photos")
        .upload(uploadedFilePath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Generate signed URL before updating database

      const {
        data: imageData,
        error: imageError,
      } = await supabase.storage
        .from("profile-photos")
        .createSignedUrl(uploadedFilePath, 3600);

      if (imageError) throw imageError;

      // Update avatar path in profiles table

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          avatar_path: uploadedFilePath,
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      // Database update successful

      profileUpdated = true;

      setProfilePicture(imageData.signedUrl);

      setMessage("Profile picture uploaded successfully!");

      console.log("Profile Picture Uploaded Successfully!");

      // Remove previous photo only after successful update

      if (
        oldAvatarPath &&
        oldAvatarPath !== uploadedFilePath
      ) {
        const { error: cleanupError } = await supabase.storage
          .from("profile-photos")
          .remove([oldAvatarPath]);

        if (cleanupError) {
          console.error(
            "Old profile photo cleanup failed:",
            cleanupError.message
          );
        }
      }
    } catch (err) {
      console.error(
        "Profile Picture Upload Error:",
        err.message
      );

      // Remove newly uploaded file only if DB update failed

      if (uploadedFilePath && !profileUpdated) {
        const { error: cleanupError } = await supabase.storage
          .from("profile-photos")
          .remove([uploadedFilePath]);

        if (cleanupError) {
          console.error(
            "Uploaded photo cleanup failed:",
            cleanupError.message
          );
        }
      }

      setError(
        err.message || "Failed to upload profile picture."
      );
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

  // ========================================
  // HANDLE INPUT CHANGES
  // ========================================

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
        throw new Error(
          "Please login to update your profile."
        );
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

      console.log("Profile Updated Successfully!");
    } catch (err) {
      console.error("Profile Update Error:", err.message);

      setError(
        err.message || "Failed to update profile."
      );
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
  // COMPONENT UI
  // ========================================

  return (
    <div className="profile-layout">

      {/* LEFT SIDEBAR */}

      <aside className="sidebar-panel">

        <div>

          {/* BRAND LOGO */}

          <div className="sidebar-brand">

            <div className="sidebar-brand-icon">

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

            <div className="sidebar-brand-text">

              <h2>
                Smart<span>CareerPath</span>
              </h2>

              <p>LEARN • IMPROVE • GROW</p>

            </div>

          </div>

          {/* SIDEBAR NAVIGATION */}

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

        {/* LOGOUT */}

        <div className="sidebar-logout">

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={onLogout}
          >

            <span className="sidebar-menu-icon">
              <LogOut
                width={21}
                height={21}
                strokeWidth={2}
              />
            </span>

            <span>Logout</span>

          </button>

        </div>

      </aside>

      {/* RIGHT PROFILE PANEL */}

      <main className="profile-main">

        {/* TOP HEADER BAR */}

        <header className="profile-topbar">

          <div className="topbar-search">

            <span className="topbar-search-icon">
              🔍
            </span>

            <input
              type="text"
              placeholder="Search internships, skills, or resources..."
              value={searchQuery}
              onChange={(e) =>
                setSearchQuery(e.target.value)
              }
            />

          </div>

          <div className="topbar-right">

            <button
              type="button"
              className="topbar-notif-btn"
              aria-label="Notifications"
            >
              🔔
              <span className="topbar-notif-badge">2</span>
            </button>

            <div className="top-user">

              <div className="top-avatar">

                {profilePicture ? (

                  <img
                    src={profilePicture}
                    alt="Profile"
                  />

                ) : (

                  profile.displayName.charAt(0).toUpperCase() || "S"

                )}

              </div>

              <div className="top-user-info">

                <span className="top-user-name">
                  {profile.displayName || "Student"}
                </span>

                <span className="top-user-role">
                  {academicYearLabels[profile.academicYear] ||
                    profile.studentId}
                </span>

              </div>

              <span className="top-user-chevron">
                ⌄
              </span>

            </div>

          </div>

        </header>

        {/* PROFILE CONTENT */}

        <div className="profile-container">

          {activeNav === "Technical Skills" ? (

            <TechnicalSkills />

          ) : activeNav === "Career Path" ? (

            <CareerGoal embedded={true} />

          ) : activeNav === "Internships" ? (

            <InternshipBrowsing />

          ) : activeNav === "Skill Matching" ? (

            <div>

              <div
                role="group"
                aria-label="Skill matching views"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "12px",
                  marginBottom: "20px",
                }}
              >

                <button
                  type="button"
                  aria-pressed={matchingTab === "coverage"}
                  onClick={() => setMatchingTab("coverage")}
                  style={{
                    padding: "12px 20px",
                    borderRadius: "8px",
                    border: "1px solid #2563eb",
                    background:
                      matchingTab === "coverage"
                        ? "#2563eb"
                        : "#ffffff",
                    color:
                      matchingTab === "coverage"
                        ? "#ffffff"
                        : "#2563eb",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Skill Coverage
                </button>

                <button
                  type="button"
                  aria-pressed={matchingTab === "gap"}
                  onClick={() => setMatchingTab("gap")}
                  style={{
                    padding: "12px 20px",
                    borderRadius: "8px",
                    border: "1px solid #2563eb",
                    background:
                      matchingTab === "gap"
                        ? "#2563eb"
                        : "#ffffff",
                    color:
                      matchingTab === "gap"
                        ? "#ffffff"
                        : "#2563eb",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Matched & Missing Skills
                </button>

                <button
                  type="button"
                  aria-pressed={matchingTab === "recommendations"}
                  onClick={() =>
                    setMatchingTab("recommendations")
                  }
                  style={{
                    padding: "12px 20px",
                    borderRadius: "8px",
                    border: "1px solid #2563eb",
                    background:
                      matchingTab === "recommendations"
                        ? "#2563eb"
                        : "#ffffff",
                    color:
                      matchingTab === "recommendations"
                        ? "#ffffff"
                        : "#2563eb",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Recommended Internships
                </button>

              </div>

              {matchingTab === "coverage" ? (

                <SkillMatching />

              ) : matchingTab === "gap" ? (

                <InternshipBrowsing mode="matching" />

              ) : matchingTab === "recommendations" ? (

                <RecommendedInternships
                  searchTerm={searchQuery}
                />

              ) : null}

            </div>

          ) : (

            <>

              {/* PAGE HEADING */}

              <div className="page-heading">

                <div className="page-title-row">

                  <div className="page-title-icon">

                    <UserRound
                      width={24}
                      height={24}
                      strokeWidth={2}
                    />

                  </div>

                  <div>

                    <h1>My Profile</h1>

                    <p>
                      View and manage your personal and academic
                      information.
                    </p>

                  </div>

                </div>

              </div>

              {/* LOADING MESSAGE */}

              {isLoading && (

                <div className="success-message">
                  Loading your profile...
                </div>

              )}

              {!isLoading && (

                <>

                  {/* ERROR MESSAGE */}

                  {error && (

                    <div className="error-message">
                      {error}
                    </div>

                  )}

                  {/* STUDENT SUMMARY */}

                  <section className="student-summary">

                    <div className="student-avatar-wrapper">

                      <div className="student-avatar">

                        {profilePicture ? (

                          <img
                            src={profilePicture}
                            alt="Student Profile"
                          />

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
                            pointerEvents: isUploading
                              ? "none"
                              : "auto",
                          }}
                        >

                          {isUploading
                            ? "Uploading..."
                            : "📷 Change"}

                        </label>

                        <span className="photo-note">
                          JPG/PNG · 5MB max
                        </span>

                      </div>

                      <input
                        type="file"
                        id="profilePhoto"
                        accept="image/png, image/jpeg"
                        onChange={handlePhotoChange}
                        disabled={isUploading}
                        hidden
                      />

                    </div>

                    <div className="student-summary-info">

                      <h2>
                        {profile.displayName || "Student Name"}
                      </h2>

                      <p>Student Account</p>

                      <span className="active-status">

                        <span className="status-dot"></span>

                        Active Student

                      </span>

                    </div>

                  </section>

                  {/* SUCCESS MESSAGE */}

                  {message && (

                    <div className="success-message">
                      ✓ {message}
                    </div>

                  )}

                  {/* PERSONAL INFORMATION */}

                  <section className="profile-card">

                    <div className="section-heading">

                      <div>

                        <h3>Personal Information</h3>

                        <p>
                          Manage your personal and academic details.
                        </p>

                      </div>

                      {!isEditing && (

                        <button
                          type="button"
                          className="edit-button"
                          onClick={handleEdit}
                        >
                          ✎ Edit Profile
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

                              <option value="">
                                Select Academic Year
                              </option>

                              <option value="1">1st Year</option>
                              <option value="2">2nd Year</option>
                              <option value="3">3rd Year</option>
                              <option value="4">4th Year</option>

                            </select>

                          </div>

                        </div>

                        <p className="form-note">
                          * Required field
                        </p>

                        <div className="form-actions">

                          <button
                            type="submit"
                            className="save-button"
                            disabled={isSaving}
                          >

                            {isSaving
                              ? "Saving..."
                              : "Save Changes"}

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

                      <div className="information-grid">

                        <div className="information-item">

                          <label>Display Name</label>

                          <p>
                            {profile.displayName || "Not added"}
                          </p>

                        </div>

                        <div className="information-item">

                          <label>Academic Year</label>

                          <p>
                            {academicYearLabels[profile.academicYear] ||
                              "Not added"}
                          </p>

                        </div>

                      </div>

                    )}

                  </section>

                  {/* ACCOUNT INFORMATION */}

                  <section className="profile-card">

                    <div className="section-heading">

                      <div>

                        <h3>Account Information</h3>

                        <p>
                          Your registered student account details.
                        </p>

                      </div>

                    </div>

                    <div className="information-grid">

                      <div className="information-item">

                        <label>Student ID</label>

                        <p>{profile.studentId}</p>

                      </div>

                      <div className="information-item">

                        <label>Email Address</label>

                        <p>
                          {profile.email || "Not available"}
                        </p>

                      </div>

                    </div>

                  </section>

                  {/* PAGE FOOTER */}

                  <footer className="profile-footer">
                    Smart CareerPath | Build your future.
                  </footer>

                </>

              )}

            </>

          )}

        </div>

      </main>

    </div>
  );
}

export default StudentProfile;
