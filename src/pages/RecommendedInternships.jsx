import { useEffect, useState } from "react";

import {
  Sparkles,
  BriefcaseBusiness,
  Target,
  TrendingUp,
  ArrowRight,
  MapPin,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import { getPersonalizedRecommendations } from "../services/recommendationService";

import "../styles/RecommendedInternships.css";

export default function RecommendedInternships() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadRecommendations() {
      try {
        setLoading(true);
        setError("");

        const result = await getPersonalizedRecommendations();

        setRecommendations(result.recommendations || []);
        setMessage(result.message || "");
      } catch (err) {
        setError(err.message || "Unable to load recommendations.");
      } finally {
        setLoading(false);
      }
    }

    loadRecommendations();
  }, []);

  const validScores = recommendations
    .map((item) => item.matchScore)
    .filter((score) => score !== null);

  const bestMatch =
    validScores.length > 0 ? Math.max(...validScores) : null;

  return (
    <div className="recommendations-page">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <p className="breadcrumb">
            Dashboard / Recommendations
          </p>

          <h1>Recommended Internships</h1>

          <p className="page-subtitle">
            Discover internship opportunities matched with your
            career goals and technical skills.
          </p>
        </div>
      </div>

      {/* Hero Section */}
      <section className="recommendation-hero">
        <div className="hero-content">
          <div className="hero-label">
            <Sparkles size={17} />
            PERSONALIZED FOR YOU
          </div>

          <h2>Your Next Career Opportunity Starts Here!</h2>

          <p>
            Explore internships that match your career interests
            and technical skills. Improve your skills and take
            the next step towards your dream career.
          </p>

          <button
            className="hero-button"
            onClick={() =>
              document.getElementById("internship-list")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Explore Recommendations
            <ArrowRight size={18} />
          </button>
        </div>

        <div className="hero-icon">
          <Target size={100} strokeWidth={1.2} />
        </div>
      </section>

      {/* Summary Cards */}
      <section className="recommendation-stats">

        <div className="stat-card">
          <div className="stat-icon blue">
            <BriefcaseBusiness size={23} />
          </div>

          <div>
            <p>Recommended Internships</p>
            <h3>{loading ? "--" : recommendations.length}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <Target size={23} />
          </div>

          <div>
            <p>Career Goal</p>
            <h3>{message.includes("Career Goal") ? "Not selected" : "Selected"}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <TrendingUp size={23} />
          </div>

          <div>
            <p>Best Skill Match</p>
            <h3>
              {loading
                ? "--"
                : bestMatch === null
                  ? "--"
                  : `${bestMatch}%`}
            </h3>
          </div>
        </div>

      </section>

      {/* Internship List */}
      <section
        className="internship-section"
        id="internship-list"
      >
        <div className="section-heading">
          <div>
            <h2>Internships For You</h2>
            <p>
              Opportunities selected according to your career goal
            </p>
          </div>

          <span className="sort-label">
            Best Match First
          </span>
        </div>

        {loading && (
          <div className="empty-recommendations">
            <BriefcaseBusiness size={35} />
            <h3>Loading Recommendations...</h3>
            <p>Please wait while we find suitable internships.</p>
          </div>
        )}

        {!loading && error && (
          <div className="empty-recommendations">
            <AlertCircle size={35} color="#dc5454" />
            <h3>Unable to Load Recommendations</h3>
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && message && (
          <div className="empty-recommendations">
            <Target size={35} color="#1681ec" />
            <h3>{message}</h3>
            <p>
              Select your career goal to receive personalized
              internship recommendations.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          !message &&
          recommendations.length === 0 && (
            <div className="empty-recommendations">
              <BriefcaseBusiness size={35} />
              <h3>No Recommendations Available</h3>
              <p>
                There are currently no published internships
                for your selected career goal.
              </p>
            </div>
          )}

        {!loading &&
          !error &&
          recommendations.map((internship) => {
            const requiredSkills =
              internship.internship_skills || [];

            const skillNames = requiredSkills
              .map((item) => item.skills?.name)
              .filter(Boolean);

            return (
              <article
                className="internship-card"
                key={internship.id}
              >
                <div className="internship-card-top">
                  <div className="company-icon">
                    <BriefcaseBusiness size={25} />
                  </div>

                  <div className="internship-title">
                    <h3>{internship.title}</h3>

                    <p>
                      {internship.company_name}
                    </p>
                  </div>

                  <div className="match-score">
                    <strong>
                      {internship.matchLabel}
                    </strong>
                    <span>Skill Match</span>
                  </div>
                </div>

                <p className="internship-description">
                  {internship.description ||
                    "No description available."}
                </p>

                <div className="internship-meta">
                  <span>
                    <MapPin size={15} />
                    {internship.listing_type || "Internship"}
                  </span>

                  <span>
                    <Clock size={15} />
                    Published
                  </span>
                </div>

                <div className="match-progress">
                  <div
                    className="match-progress-fill"
                    style={{
                      width:
                        internship.matchScore === null
                          ? "0%"
                          : `${internship.matchScore}%`,
                    }}
                  />
                </div>

                <div className="required-skills">
                  <h4>Required Technical Skills</h4>

                  <div className="skill-tags">
                    {skillNames.length > 0 ? (
                      skillNames.map((skill, index) => (
                        <span key={`${skill}-${index}`}>
                          <CheckCircle size={13} />
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span>No skill details available</span>
                    )}
                  </div>
                </div>

                {internship.source_url && (
                  <a
                    className="internship-apply"
                    href={internship.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View Opportunity
                    <ArrowRight size={16} />
                  </a>
                )}

                <p className="listing-type">
                  {internship.listing_type}
                </p>
              </article>
            );
          })}
      </section>

      {/* Information */}
      <div className="recommendation-note">
        <Clock size={17} />

        <p>
          Match percentages represent the percentage of required
          technical skills you already have. They do not represent
          hiring probability.
        </p>
      </div>

    </div>
  );
}