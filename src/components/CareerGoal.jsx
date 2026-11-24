
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import "./CareerGoal.css";

const careerDetails = {
  "Frontend Developer": {
    subtitle: "Build the digital experience",
    description:
      "Create beautiful, responsive and interactive websites using modern web technologies.",
    icon: "\u{1F4BB}",
    skills: ["HTML & CSS", "JavaScript", "React"],
    color: "blue",
  },
  "UI/UX Designer": {
    subtitle: "Design meaningful experiences",
    description:
      "Create user-friendly interfaces and experiences that solve real-world problems.",
    icon: "\u{1F3A8}",
    skills: ["Figma", "Wireframing", "Prototyping"],
    color: "purple",
  },
  "QA Engineer": {
    subtitle: "Make software better",
    description:
      "Ensure software quality through testing, problem solving and attention to detail.",
    icon: "\u{1F9EA}",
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

        const user = authData.user;

        if (!user) {
          throw new Error("Please log in to select your career goal.");
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, display_name, role, preferred_career_path_id")
          .eq("id", user.id)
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
    if (!selectedGoal) return;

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

  const selectedCareer = careerPaths.find(
    (career) => career.id === selectedGoal
  );

  return (
    <main className={`career-page ${embedded ? "career-page-embedded" : ""}`}>
      {!embedded && (
  <header className="career-topbar">
    <div className="career-brand">
      <div className="brand-logo">SC</div>
      <div>
        <h2>Smart CareerPath</h2>
        <span>STUDENT PORTAL</span>
      </div>
    </div>
    <div className="career-user">
      <div className="user-avatar">S</div>
      <span>Student</span>
    </div>
  </header>
)}

      <section className="career-hero">
        <div className="hero-content">
          <span className="hero-label">✦ YOUR FUTURE STARTS HERE</span>
          <h1>
            Discover your path.
            <br />
            <span>Build your future.</span>
          </h1>
          <p>
            Choose a career that matches your passion. Your journey
            towards a successful future starts with one decision.
          </p>
          <div className="hero-note">
            <span>✦</span> Your journey, your goals, your future.
          </div>
        </div>

        <div className="hero-art">
          <div className="orbit orbit-one"></div>
          <div className="orbit orbit-two"></div>
          <div className="hero-center">🚀</div>
          <div className="floating-icon float-one">💡</div>
          <div className="floating-icon float-two">⭐</div>
        </div>
      </section>

      <section className="career-content">
        <div className="section-heading">
          <div>
            <span className="section-label">CHOOSE YOUR DIRECTION</span>
            <h2>What do you want to become?</h2>
            <p>Select your preferred career path to get started.</p>
          </div>
          <div className="step-indicator">
            <span>01</span> / 03
          </div>
        </div>

        {loading && <p>Loading career paths...</p>}

        {error && <p role="alert">{error}</p>}

        {!loading && (
          <div className="career-grid">
            {careerPaths.map((career) => (
              <article
                key={career.id}
                className={`career-card ${career.color} ${
                  selectedGoal === career.id ? "selected" : ""
                }`}
                onClick={() => {
                  setSelectedGoal(career.id);
                  setMessage("");
                  setError("");
                }}
              >
                <div className="card-top">
                  <div className="career-icon">{career.icon}</div>
                  {selectedGoal === career.id && (
                    <span className="selected-check">✓</span>
                  )}
                </div>

                <span className="career-subtitle">{career.subtitle}</span>
                <h3>{career.title}</h3>
                <p>{career.description}</p>

                <div className="skill-list">
                  {career.skills.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>

                <button
                  type="button"
                  className="select-button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedGoal(career.id);
                    setMessage("");
                    setError("");
                  }}
                >
                  {selectedGoal === career.id
                    ? "Selected ✓"
                    : "Choose this path →"}
                </button>
              </article>
            ))}
          </div>
        )}

        <div className="career-bottom">
          <div>
            <span className="bottom-star">✦</span>
            {currentCareer
              ? `Current goal: ${currentCareer.title}`
              : selectedCareer
                ? `You selected ${selectedCareer.title}`
                : "You can change your career goal anytime."}
          </div>

          <button
            className="save-goal-button"
            disabled={!selectedGoal || saving || loading || isPreview}
            onClick={handleSaveGoal}
          >
            {saving ? "Saving..." : "Save my career goal"}
            {!saving && <span> →</span>}
          </button>
        </div>

        {message && <p role="status">{message}</p>}
        {error && !loading && <p role="alert">{error}</p>}
      </section>
    </main>
  );
}

export default CareerGoal;
