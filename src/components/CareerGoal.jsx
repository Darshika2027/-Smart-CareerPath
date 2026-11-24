
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import careerHeroImage from "../assets/career-hero-image.jpeg";
import "./CareerGoal.css";

const careerDetails = {
  "Frontend Developer": {
    subtitle: "Build responsive, interactive web experiences",
    description: "Build responsive, interactive web experiences.",
    icon: "💻",
    skills: ["HTML & CSS", "JavaScript", "React"],
    color: "blue",
  },
  "UI/UX Designer": {
    subtitle: "Create intuitive, user-friendly digital products",
    description: "Create intuitive, user-friendly digital products.",
    icon: "🎨",
    skills: ["Figma", "Wireframing", "Prototyping"],
    color: "purple",
  },
  "QA Engineer": {
    subtitle: "Ensure software quality through testing",
    description: "Ensure software quality through testing.",
    icon: "🛡️",
    skills: ["Manual Testing", "Automation", "Bug Tracking"],
    color: "green",
  },
};

const careerOrder = [
  "Frontend Developer",
  "UI/UX Designer",
  "QA Engineer",
];

function CareerGoal({ embedded = false }) {
  const [careerPaths, setCareerPaths] = useState([]);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [currentGoal, setCurrentGoal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCareerGoals = async () => {
      setLoading(true);
      setError("");

      try {
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!sessionData.session) {
          const previewPaths = careerOrder.map((name) => ({
            id: `preview-${name}`,
            name,
            title: name,
            ...careerDetails[name],
          }));

          setCareerPaths(previewPaths);
          setIsPreview(true);
          setCurrentGoal(null);
          setSelectedGoal(null);
          setMessage("Preview mode: Log in to save your career goal.");
          return;
        }

        setIsPreview(false);

        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {
          throw new Error("Please log in to select your career goal.");
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, display_name, role, preferred_career_path_id")
          .eq("id", authData.user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!profile || profile.role !== "Student") {
          throw new Error("Student profile could not be found.");
        }

        const { data: paths, error: pathsError } = await supabase
          .from("career_paths")
          .select("id, name, description")
          .eq("is_active", true);

        if (pathsError) throw pathsError;

        const formattedPaths = careerOrder
          .map((name) => {
            const path = paths.find((item) => item.name === name);

            if (!path) return null;

            return {
              ...path,
              title: path.name,
              ...careerDetails[name],
            };
          })
          .filter(Boolean);

        if (formattedPaths.length !== 3) {
          throw new Error("Some supported career paths are missing.");
        }

        setCareerPaths(formattedPaths);

        const savedGoal = profile.preferred_career_path_id;

        setCurrentGoal(savedGoal);
        setSelectedGoal(savedGoal);
      } catch (err) {
        setError(err.message || "Unable to load career goals.");
      } finally {
        setLoading(false);
      }
    };

    loadCareerGoals();
  }, []);

  const handleSaveGoal = async () => {
    if (!selectedGoal || isPreview) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const validGoal = careerPaths.some(
        (career) => career.id === selectedGoal
      );

      if (!validGoal) {
        throw new Error("Please select a valid career goal.");
      }

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        throw new Error("Please log in again.");
      }

      const { data, error: updateError } = await supabase
        .from("profiles")
        .update({ preferred_career_path_id: selectedGoal })
        .eq("id", authData.user.id)
        .eq("role", "Student")
        .select("preferred_career_path_id")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error("Career goal could not be saved.");
      }

      setCurrentGoal(data.preferred_career_path_id);
      setMessage("Your career goal has been saved successfully!");
    } catch (err) {
      setError(err.message || "Unable to save your career goal.");
    } finally {
      setSaving(false);
    }
  };

  const currentCareer = careerPaths.find(
    (career) => career.id === currentGoal
  );

  return (
    <main className={`career-page ${embedded ? "career-page-embedded" : ""}`}>
      {!embedded && (
        <header className="career-topbar">
          <div className="career-brand">
            <div className="brand-logo">SC</div>

            <div>
              <h2>Smart CareerPath</h2>
              <span>LEARN • IMPROVE • GROW</span>
            </div>
          </div>

          <div className="career-user">
            <div className="user-avatar">S</div>
            <span>Student Account</span>
          </div>
        </header>
      )}

      <div className="career-dashboard-content">
        <section className="career-hero">
          <div className="hero-content">
            <span className="hero-label">✦ STUDENT DASHBOARD</span>

            <h1>
              Shape your <span>career</span> journey
            </h1>

            <p>
              Choose the IT career path that matches your goals.
              You can update it anytime.
            </p>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />

            <img
              className="hero-tablet-image"
              src={careerHeroImage}
              alt=""
            />
          </div>
        </section>

        <section className="career-summary" aria-label="Career summary">
          <article className="summary-card">
            <div className="summary-icon summary-blue">⌘</div>

            <div>
              <span>Current Career Goal</span>

              <strong>
                {currentCareer
                  ? `Current goal: ${currentCareer.title}`
                  : "Not selected"}
              </strong>
            </div>
          </article>

          <article className="summary-card">
            <div className="summary-icon summary-green">★</div>

            <div>
              <span>Technical Skills</span>
              <strong>Skills overview</strong>
              <small>Available in Skills section</small>
            </div>
          </article>

          <article className="summary-card">
            <div className="summary-icon summary-purple">▥</div>

            <div>
              <span>Roadmap Progress</span>
              <strong>Roadmap overview</strong>
              <small>Available in Roadmap section</small>
            </div>
          </article>
        </section>

        <section className="career-content">
          <div className="section-heading">
            <div>
              <h2>
                <span>◎</span> CHOOSE YOUR DIRECTION
              </h2>

              <p>
                Select one career path. You can change it whenever your
                goals evolve.
              </p>
            </div>
          </div>

          {loading && (
            <div className="career-loading">
              <span className="loading-spinner" />
              Loading career paths...
            </div>
          )}

          {error && (
            <p className="career-alert error-alert" role="alert">
              {error}
            </p>
          )}

          {!loading && (
            <div className="career-grid">
              {careerPaths.map((career, index) => (
                <article
                  key={career.id}
                  className={`career-card ${career.color} ${
                    selectedGoal === career.id ? "selected" : ""
                  }`}
                  style={{ "--card-index": index }}
                >
                  <button
                    type="button"
                    className="career-card-select"
                    aria-label={
                      selectedGoal === career.id
                        ? `Selected ${career.title}`
                        : `Choose this path: ${career.title}`
                    }
                    aria-pressed={selectedGoal === career.id}
                    onClick={() => {
                      setSelectedGoal(career.id);
                      setMessage("");
                      setError("");
                    }}
                  >
                    <span className="career-icon">{career.icon}</span>

                    <span className="career-card-copy">
                      <strong>{career.title}</strong>
                      <span>{career.description}</span>
                    </span>
                  </button>

                  <span
                    className="selection-indicator"
                    aria-hidden="true"
                  >
                    {selectedGoal === career.id ? "✓" : ""}
                  </span>
                </article>
              ))}
            </div>
          )}

          <div className="career-save-area">
            <button
              type="button"
              className="save-goal-button"
              aria-label="Save my career goal"
              disabled={!selectedGoal || saving || loading || isPreview}
              onClick={handleSaveGoal}
            >
              {saving ? (
                <>
                  <span className="button-spinner" />
                  Saving...
                </>
              ) : (
                <>
                  Save Career Goal <span>→</span>
                </>
              )}
            </button>

            <p className="save-caption">
              <span>●</span> Your selection is saved securely to your student profile.
            </p>

            {message && (
              <div className="career-alert success-alert" role="status">
                <span className="success-check">✓</span>
                {message}
              </div>
            )}

            {isPreview && (
              <p className="preview-note">
                Log in to save your selected career goal.
              </p>
            )}
          </div>

          <div className="career-bottom">
            <span className="bottom-shield">✓</span>

            <p>
              Changing your career goal will not delete your selected
              technical skills or previous roadmap progress.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default CareerGoal;
