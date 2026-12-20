
import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import "../styles/InternshipDetails.css";

import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Code2,
  BriefcaseBusiness,
  GraduationCap,
  Info,
  AlertCircle,
  LoaderCircle
} from "lucide-react";

import { getInternshipDetails } from "../services/internshipService";

export default function InternshipDetails() {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Get internship ID from route params or URL
  const pathParts = location.pathname.split("/").filter(Boolean);

  const id =
    routeId ||
    (pathParts[0] === "internships" && pathParts.length > 1
      ? pathParts[1]
      : null);

  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadInternship() {
      setLoading(true);
      setError("");
      setInternship(null);

      try {
        if (!id) {
          throw new Error("Internship ID is missing.");
        }

        const data = await getInternshipDetails(id);

        if (!data) {
          throw new Error(
            "Internship not found or is not available."
          );
        }

        if (isMounted) {
          setInternship(data);
        }
      } catch (err) {
        console.error("INTERNSHIP ERROR DETAILS:", err);

        if (isMounted) {
          setError(
            err.message ||
            "Unable to load internship details. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadInternship();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <div className="details-message">
        <LoaderCircle className="loading-icon" size={30} />
        <p>Loading internship details...</p>
      </div>
    );
  }

  // ========================================
  // ERROR
  // ========================================

  if (error) {
    return (
      <div className="details-message error-message">
        <AlertCircle size={30} />

        <h2>Internship Unavailable</h2>

        <p>{error}</p>

        <button onClick={() => navigate("/internships")}>
          Back to Internships
        </button>
      </div>
    );
  }

  if (!internship) {
    return null;
  }

  // ========================================
  // INTERNSHIP DATA
  // ========================================

  const careerCategory =
    internship.career_paths?.name || "Not specified";

  const skills = (internship.internship_skills || [])
    .map((item) => item.skills)
    .filter(Boolean);

  const isDemo = internship.listing_type === "Demo";
  const isHistorical = internship.listing_type === "Historical";

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <div className="details-page">

      <button
        className="back-button"
        onClick={() => navigate("/internships")}
      >
        <ArrowLeft size={17} />
        Back to Internships
      </button>

      {/* INTERNSHIP BANNER */}

      <section className="internship-banner">

        <div className="banner-top">

          <span className="demo-badge">
            <Info size={14} />

            {isDemo
              ? "DEMO OPPORTUNITY"
              : isHistorical
              ? "HISTORICAL OPPORTUNITY"
              : "INTERNSHIP OPPORTUNITY"}
          </span>

          <span className="category-badge">
            {careerCategory}
          </span>

        </div>

        <h1>{internship.title}</h1>

        <div className="company-details">
          <span>
            <Building2 size={18} />
            {internship.company_name ||
              "Organization not specified"}
          </span>
        </div>

        <div className="banner-footer">

          <span>
            <BriefcaseBusiness size={16} />
            Internship Opportunity
          </span>

          {internship.checked_at && (
            <span>
              Checked:{" "}
              {new Date(
                internship.checked_at
              ).toLocaleDateString()}
            </span>
          )}

        </div>

      </section>

      {/* DETAILS GRID */}

      <div className="details-grid">

        <div className="details-main">

          {/* DESCRIPTION */}

          <section className="info-card">

            <h2>Internship Description</h2>

            <p>
              {internship.description ||
                "Description not provided."}
            </p>

          </section>

          {/* TECHNICAL SKILLS */}

          <section className="info-card">

            <h2>
              <Code2 size={20} />
              Required Technical Skills
            </h2>

            <p className="section-subtitle">
              Technical skills associated with this opportunity.
            </p>

            <div className="skills-list">

              {skills.length > 0 ? (
                skills.map((skill) => (
                  <span
                    className="skill-tag"
                    key={skill.id}
                  >
                    {skill.name}
                  </span>
                ))
              ) : (
                <p>No technical skills specified.</p>
              )}

            </div>

          </section>

          {/* ELIGIBILITY */}

          {internship.eligibility_notes && (
            <section className="info-card">

              <h2>Eligibility Requirements</h2>

              <p>{internship.eligibility_notes}</p>

            </section>
          )}

          {/* DEMO / HISTORICAL NOTICE */}

          {(isDemo || isHistorical) && (
            <section className="demo-notice">

              <div className="notice-icon">
                <Info size={22} />
              </div>

              <div>

                <h3>
                  {isDemo
                    ? "Demonstration Opportunity"
                    : "Historical Opportunity"}
                </h3>

                <p>
                  {isDemo
                    ? "This is a demonstration record for testing Smart CareerPath. It is not a verified genuine internship vacancy."
                    : "This is a historical internship record. It should not be treated as a currently available vacancy."}
                </p>

              </div>

            </section>
          )}

        </div>

        {/* RIGHT SIDE */}

        <aside className="details-side">

          {/* CAREER CATEGORY */}

          <section className="info-card side-card">

            <h2>Career Category</h2>

            <div className="category-box">

              <GraduationCap size={24} />

              <div>

                <strong>{careerCategory}</strong>

                <span>Associated Career Path</span>

              </div>

            </div>

          </section>

          {/* SOURCE INFORMATION */}

          <section className="info-card side-card">

            <h2>Source / Application Information</h2>

            <div className="source-content">

              <div className="source-icon">
                <ExternalLink size={20} />
              </div>

              <div>

                <strong>
                  {internship.source_url
                    ? "External Source Available"
                    : "Source Not Available"}
                </strong>

                {internship.source_url ? (
                  <a
                    href={internship.source_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View Original Source
                  </a>
                ) : (
                  <p>
                    No external source link is available.
                  </p>
                )}

              </div>

            </div>

          </section>

          {/* ELIGIBILITY */}

          {internship.eligibility_notes && (
            <section className="info-card side-card">

              <h2>Eligibility</h2>

              <p>{internship.eligibility_notes}</p>

            </section>
          )}

        </aside>

      </div>

    </div>
  );
}
