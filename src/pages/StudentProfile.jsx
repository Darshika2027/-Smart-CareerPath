
import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import "../styles/StudentProfile.css";

function StudentProfile() {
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
  const [searchQuery, setSearchQuery] = useState("");
  const [profilePicture, setProfilePicture] = useState(null);

  const academicYearLabels = {
    "1": "1st Year",
    "2": "2nd Year",
    "3": "3rd Year",
    "4": "4th Year",
  };

  // Retrieve Logged-in Student Profile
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

        // Load saved profile picture
        if (data.avatar_path) {
          const { data: imageData, error: imageError } =
            await supabase.storage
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
        setError(err.message || "Unable to retrieve student profile.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Handle Profile Picture Upload to Supabase Storage
  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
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

    try {
      // Get logged-in student
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Please login to upload your profile picture.");
      }

      // Create unique file name
      const fileExtension = file.name.split(".").pop();
      const fileName = `${Date.now()}.${fileExtension}`;
      const filePath = `${user.id}/${fileName}`;

      // Upload image to Storage
      const { error: uploadError } = await supabase.storage
        .from("profile-photos")
        .upload(filePath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Save image path in profiles table
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          avatar_path: filePath,
        })
        .eq("id", user.id);

      if (updateError) {
        // Remove uploaded image if database update fails
        await supabase.storage
          .from("profile-photos")
          .remove([filePath]);

        throw updateError;
      }

      // Generate signed URL for private bucket
      const { data: imageData, error: imageError } =
        await supabase.storage
          .from("profile-photos")
          .createSignedUrl(filePath, 3600);

      if (imageError) throw imageError;

      // Display uploaded image
      setProfilePicture(imageData.signedUrl);

      setMessage("Profile picture uploaded successfully!");

      console.log("Profile Picture Uploaded Successfully!");

    } catch (err) {
      console.error("Profile Picture Upload Error:", err.message);
      setError(err.message || "Failed to upload profile picture.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  // Handle Edit
  const handleEdit = () => {
    setFormData(profile);
    setMessage("");
    setError("");
    setIsEditing(true);
  };

  // Handle Input Changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Handle Save - Update Supabase Database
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

      console.log("Profile Updated Successfully!");

    } catch (err) {
      console.error("Profile Update Error:", err.message);
      setError(err.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Cancel
  const handleCancel = () => {
    setFormData(profile);
    setIsEditing(false);
    setError("");
    setMessage("");
  };

  const sidebarItems = [
    { label: "Dashboard", icon: "🏠" },
    { label: "My Profile", icon: "👤" },
    { label: "Career Path", icon: "💼" },
    { label: "Internships", icon: "🏢" },
    { label: "Skill Matching", icon: "🎯" },
    { label: "Learning Resources", icon: "📖" },
    { label: "Roadmap", icon: "📍" },
    { label: "Security & Access", icon: "🛡️" },
    { label: "Settings", icon: "⚙️" },
  ];

  return (
    <div className="profile-layout">

      {/* LEFT SIDEBAR */}
      <aside className="sidebar-panel">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <svg
                viewBox="0 0 64 64"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="capBlue"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#2563EB" />
                  </linearGradient>
                </defs>

                <path
                  d="M3 23L32 9L61 23L32 37L3 23Z"
                  fill="url(#capBlue)"
                />

                <path
                  d="M13 29V41C23 49 41 49 51 41V29L32 38L13 29Z"
                  fill="#2563EB"
                />

                <path
                  d="M19 33L29 26L37 30L48 17"
                  stroke="#FFFFFF"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />

                <path
                  d="M40 17H48V25"
                  stroke="#FFFFFF"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />

                <path
                  d="M57 25V40"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                <circle cx="57" cy="43" r="3" fill="#38BDF8" />
              </svg>
            </div>

            <div className="sidebar-brand-text">
              <h2>
                Smart <span>CareerPath</span>
              </h2>
              <p>Learn • Improve • Grow</p>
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
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-logout">
          <button type="button" className="sidebar-logout-btn">
            <span>↪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* RIGHT PROFILE PANEL */}
      <main className="profile-main">

        {/* TOP HEADER BAR */}
        <header className="profile-topbar">
          <div className="topbar-search">
            <span className="topbar-search-icon">🔍</span>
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
              🔔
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

                <span className="top-user-role">
                  {academicYearLabels[profile.academicYear] || profile.studentId}
                </span>
              </div>

              <span className="top-user-chevron">⌄</span>
            </div>
          </div>
        </header>

        <div className="profile-container">

          {/* PAGE HEADING */}
          <div className="page-heading">
            <h1>My Profile</h1>
            <p>
              View and manage your personal and academic information.
            </p>
          </div>

          {/* LOADING MESSAGE */}
          {isLoading && (
            <div className="success-message">
              Loading your profile...
            </div>
          )}

          {!isLoading && (
            <>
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
                        pointerEvents: isUploading ? "none" : "auto",
                      }}
                    >
                      {isUploading ? "Uploading..." : "📷 Change"}
                    </label>

                    <span className="photo-note">
                      JPG/PNG · 5MB max
                    </span>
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

              {/* ERROR MESSAGE */}
              {error && (
                <div className="error-message">
                  {error}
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
                        {academicYearLabels[profile.academicYear] || "Not added"}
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
                    <p>{profile.email || "Not available"}</p>
                  </div>
                </div>
              </section>

              {/* PAGE FOOTER */}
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
