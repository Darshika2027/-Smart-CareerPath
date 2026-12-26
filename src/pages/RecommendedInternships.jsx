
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
  SearchX,
} from "lucide-react";

import {
  getPersonalizedRecommendations,
  searchPublishedInternships,
} from "../services/recommendationService";

import "../styles/RecommendedInternships.css";

export default function RecommendedInternships({ searchTerm = "" }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // States for global internship search
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  // Load personalized recommendations
  useEffect(() => {
    let active = true;

    async function loadRecommendations() {
      try {
        setLoading(true);
        setError("");

        const result = await getPersonalizedRecommendations();

        if (active) {
          setRecommendations(result.recommendations || []);
          setMessage(result.message || "");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load recommendations.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRecommendations();

    return () => {
      active = false;
    };
  }, []);

  // Search ALL published internships
  useEffect(() => {
    let active = true;

    const search = searchTerm.trim();

    if (!search) {
      setSearchResults([]);
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    async function loadSearchResults() {
      try {
        setSearchLoading(true);
        setSearchError("");

        const results = await searchPublishedInternships(search);

        if (active) {
          setSearchResults(results);
        }
      } catch (err) {
        if (active) {
          setSearchError(
            err.message || "Unable to search internships."
          );
        }
      } finally {
        if (active) {
          setSearchLoading(false);
        }
      }
    }

    loadSearchResults();

    return () => {
      active = false;
    };
  }, [searchTerm]);

  // Calculate best personalized skill match
  const validScores = recommendations
    .map((item) => item.matchScore)
    .filter((score) => score !== null);

  const bestMatch =
    validScores.length > 0 ? Math.max(...validScores) : null;

  const isSearching = searchTerm.trim().length > 0;

  // Display search results or personalized recommendations
  const displayedInternships = isSearching
    ? searchResults
    : recommendations;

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
            <h3>
              {loading
                ? "Checking..."
                : error
                  ? "--"
                  : message.includes("Career Goal")
                    ? "Not selected"
                    : "Selected"}
            </h3>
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
            <h2>
              {isSearching
                ? "Search Results"
                : "Internships For You"}
            </h2>

            <p>
              {isSearching
                ? "Search across all published internships"
                : "Opportunities selected according to your career goal"}
            </p>
          </div>

          <span className="sort-label">
            {isSearching
              ? "All Published Internships"
              : "Best Match First"}
          </span>
        </div>

        {/* Personalized Recommendations Loading */}
        {!isSearching && loading && (
          <div className="empty-recommendations">
            <BriefcaseBusiness size={35} />
            <h3>Loading Recommendations...</h3>
            <p>Please wait while we find suitable internships.</p>
          </div>
        )}

        {/* Personalized Recommendations Error */}
        {!isSearching && !loading && error && (
          <div className="empty-recommendations">
            <AlertCircle size={35} color="#dc5454" />
            <h3>Unable to Load Recommendations</h3>
            <p>{error}</p>
          </div>
        )}

        {/* Career Goal Not Selected */}
        {!isSearching &&
          !loading &&
          !error &&
          message && (
            <div className="empty-recommendations">
              <Target size={35} color="#1681ec" />
              <h3>{message}</h3>
              <p>
                Select your career goal to receive personalized
                internship recommendations.
              </p>
            </div>
          )}

        {/* No Personalized Recommendations */}
        {!isSearching &&
          !loading &&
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

        {/* Search Loading */}
        {isSearching && searchLoading && (
          <div className="empty-recommendations">
            <BriefcaseBusiness size={35} />
            <h3>Searching Internships...</h3>
            <p>
              Searching all published internship opportunities.
            </p>
          </div>
        )}

        {/* Search Error */}
        {isSearching && !searchLoading && searchError && (
          <div className="empty-recommendations">
            <AlertCircle size={35} color="#dc5454" />
            <h3>Unable to Search Internships</h3>
            <p>{searchError}</p>
          </div>
        )}

        {/* No Search Results */}
        {isSearching &&
          !searchLoading &&
          !searchError &&
          searchResults.length === 0 && (
            <div className="empty-recommendations">
              <SearchX size={35} />
              <h3>No Matching Internships Found</h3>
              <p>
                No published internships match "{searchTerm}".
                Try another internship title, company or skill.
              </p>
            </div>
          )}

        {/* Internship Cards */}
        {(!isSearching ||
          (!searchLoading && !searchError)) &&
          displayedInternships.map((internship) => {
            const requiredSkills =
              internship.internship_skills || [];

            const skillNames = requiredSkills
              .map((item) => item.skills?.name)
              .filter(Boolean);

            const matchScore = internship.matchScore ?? null;

            const matchLabel =
              internship.matchLabel || "Search Result";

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
                    <p>{internship.company_name}</p>
                  </div>

                  <div className="match-score">
                    <strong>{matchLabel}</strong>
                    <span>
                      {isSearching ? "Search Result" : "Skill Match"}
                    </span>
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
                        matchScore === null
                          ? "0%"
                          : `${matchScore}%`,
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
