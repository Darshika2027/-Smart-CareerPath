
import { useEffect, useMemo, useState } from "react";
import { ShieldCheck, BriefcaseBusiness, Sparkles, Layers, FlaskConical, Search, Tag, Building2, Info, CircleHelp } from "lucide-react";
import { supabase } from "./lib/supabaseClient";
import { getSkillGapForInternship } from "./features/internships/skillGapService";
import "./InternshipBrowsing.css";

function InternshipBrowsing({ mode = "browse" }) {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");

  const [selectedInternship, setSelectedInternship] = useState(null);
  const [skillGap, setSkillGap] = useState(null);
  const [skillGapLoading, setSkillGapLoading] = useState(false);
  const [skillGapError, setSkillGapError] = useState("");

  async function loadInternships() {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("internships")
        .select(`
          id,
          title,
          company_name,
          description,
          source_url,
          checked_at,
          listing_type,
          listing_status,
          career_path_id,
          career_paths (
            name
          )
        `)
        .eq("listing_status", "Published");

      if (fetchError) throw fetchError;

      setInternships(data || []);
    } catch (err) {
      setError(
        err.message || "Unable to load internship opportunities."
      );
    } finally {
      setLoading(false);
    }
  }

   useEffect(() => {
    let isMounted = true;

    async function fetchInternships() {
      setLoading(true);
      setError("");

      try {
        const { data, error: fetchError } = await supabase
          .from("internships")
          .select(`
            id,
            title,
            company_name,
            description,
            source_url,
            checked_at,
            listing_type,
            listing_status,
            career_path_id,
            career_paths (
              name
            )
          `)
          .eq("listing_status", "Published");

        if (fetchError) throw fetchError;

        if (isMounted) {
          setInternships(data || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Unable to load internship opportunities."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchInternships();

    return () => {
      isMounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const names = internships
      .map((item) => item.career_paths?.name)
      .filter(Boolean);

    return [...new Set(names)];
  }, [internships]);

  const filteredInternships = useMemo(() => {
    return internships.filter((item) => {
      const title = item.title || "";
      const company = item.company_name || "";
      const career = item.career_paths?.name || "";
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        title.toLowerCase().includes(searchText) ||
        company.toLowerCase().includes(searchText);

      const matchesCategory =
        category === "All Categories" || career === category;

      return matchesSearch && matchesCategory;
    });
  }, [internships, search, category]);

  const demoCount = internships.filter(
    (item) => item.listing_type === "Demo"
  ).length;

  const categoryCount = categories.length;

  function getTypeLabel(type) {
    if (type === "Demo") return "Demo";
    if (type === "Historical") return "Historical";
    return "Real";
  }

  async function openSkillGap(item) {
    setSelectedInternship(item);
    setSkillGap(null);
    setSkillGapError("");
    setSkillGapLoading(true);

    try {
      const result = await getSkillGapForInternship(item.id);
      setSkillGap(result);
    } catch (err) {
      setSkillGapError(
        err.message || "Unable to load the skill gap analysis."
      );
    } finally {
      setSkillGapLoading(false);
    }
  }

  function handleViewDetails(item) {
    openSkillGap(item);
  }

  async function handleRefreshSkillGap() {
    if (!selectedInternship) return;

    setSkillGap(null);
    setSkillGapError("");
    setSkillGapLoading(true);

    try {
      const result = await getSkillGapForInternship(selectedInternship.id);
      setSkillGap(result);
    } catch (err) {
      setSkillGapError(
        err.message || "Unable to refresh the skill gap analysis."
      );
    } finally {
      setSkillGapLoading(false);
    }
  }

  return (
    <div className="internship-page">

      {/* HERO BANNER */}
      <section className="internship-hero">
        <div className="internship-hero-content">
          <h1>
            {mode === "matching" ? "Skill Matching" : "Internship Opportunities"}
          </h1>

          <p>
            {mode === "matching" ? "Compare your saved technical skills with published internship requirements." : "Find opportunities that match your career path."}
          </p>

          <span className="internship-access-label">
            <ShieldCheck size={14} aria-hidden="true" /> STUDENT ACCESS
          </span>
        </div>

        <div className="internship-hero-art" aria-hidden="true">
          <span className="hero-circle"></span>
          <div className="hero-briefcase">
            <BriefcaseBusiness size={58} aria-hidden="true" />
          </div>
          <Sparkles className="hero-spark" aria-hidden="true" />
        </div>
      </section>

      {/* SUMMARY CARDS */}
      <section className="internship-stats">

        <article className="internship-stat-card">
          <div className="internship-stat-icon blue">
            <BriefcaseBusiness size={22} aria-hidden="true" />
          </div>

          <div>
            <p>Available Internships</p>
            <h2>{loading ? "..." : internships.length}</h2>
          </div>
        </article>

        <article className="internship-stat-card">
          <div className="internship-stat-icon purple">
            <Layers size={22} aria-hidden="true" />
          </div>

          <div>
            <p>Career Categories</p>
            <h2>{loading ? "..." : categoryCount}</h2>
          </div>
        </article>

        <article className="internship-stat-card">
          <div className="internship-stat-icon orange">
            <FlaskConical size={22} aria-hidden="true" />
          </div>

          <div>
            <p>Demo Opportunities</p>
            <h2>{loading ? "..." : demoCount}</h2>
          </div>
        </article>

      </section>

      {/* BROWSE PANEL */}
      <section className="internship-listing-panel">

        <div className="internship-panel-heading">
          <div className="internship-heading-title">
            <Sparkles className="heading-diamond" size={18} aria-hidden="true" />

            <div>
              <h2>{mode === "matching" ? "Compare Your Technical Skills" : "Browse Internship Opportunities"}</h2>
              <p>
                {mode === "matching" ? "Select a published internship to identify your matched and missing technical skills." : "Explore published opportunities for your career journey."}
              </p>
            </div>
          </div>

          <span className="internship-results-count">
            {loading ? "Loading..." : `${filteredInternships.length} results`}
          </span>
        </div>

        {/* SEARCH AND CATEGORY FILTER */}
        <div className="internship-filters">

          <div className="internship-search-box">
            <Search size={18} aria-hidden="true" />

            <input
              type="search"
              placeholder="Search by internship title..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search internships by title or company"
            />
          </div>

          <div className="internship-category-filter">
            <label htmlFor="internship-category">
              Career category
            </label>

            <select
              id="internship-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter by career category"
            >
              <option value="All Categories">All categories</option>

              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* LOADING */}
        {loading && (
          <div className="internship-state" role="status">
            <div className="internship-loader"></div>
            <h3>Loading internship opportunities</h3>
            <p>Please wait while we retrieve published listings.</p>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="internship-state internship-error" role="alert">
            <div className="internship-state-icon"><BriefcaseBusiness size={28} aria-hidden="true" /></div>
            <h3>Unable to load internships</h3>
            <p>{error}</p>

            <button type="button" onClick={loadInternships}>
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY DATABASE */}
        {!loading && !error && internships.length === 0 && (
          <div className="internship-state">
            <div className="internship-state-icon"><BriefcaseBusiness size={28} aria-hidden="true" /></div>
            <h3>No published internships available</h3>
            <p>
              There are currently no published internship opportunities.
              Please check again later.
            </p>
          </div>
        )}

        {/* NO SEARCH RESULTS */}
        {!loading &&
          !error &&
          internships.length > 0 &&
          filteredInternships.length === 0 && (
            <div className="internship-state">
              <div className="internship-state-icon"><CircleHelp size={28} aria-hidden="true" /></div>
              <h3>No matching internships found</h3>
              <p>
                Try another search term or select a different category.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("All Categories");
                }}
              >
                Clear Filters
              </button>
            </div>
          )}

        {/* INTERNSHIP LIST */}
        {!loading && !error && filteredInternships.length > 0 && (
          <div className="internship-cards">

            {filteredInternships.map((item) => (
              <article className="internship-card" key={item.id}>

                <div className="internship-card-company">
                  <div className="internship-company-icon">
                    <Building2 size={24} aria-hidden="true" />
                  </div>

                  <div className="internship-company-info">
                    <h3>{item.title}</h3>

                    <p>
                      {item.company_name || "Company not specified"}
                    </p>

                    <div className="internship-category-name">
                      <Tag size={14} aria-hidden="true" />
                      {item.career_paths?.name || "Category not specified"}
                    </div>
                  </div>
                </div>

                <div className="internship-card-middle">

                  <div className="internship-badges">
                    <span className="internship-badge published">
                      Published
                    </span>

                    <span
                      className={`internship-badge ${
                        item.listing_type === "Demo"
                          ? "demo"
                          : item.listing_type === "Historical"
                            ? "historical"
                            : "real"
                      }`}
                    >
                      {getTypeLabel(item.listing_type)}
                    </span>
                  </div>

                  {item.listing_type === "Demo" && (
                    <p className="internship-notice">
                      <Info size={14} aria-hidden="true" />
                      Academic demonstration data - not a genuine vacancy.
                    </p>
                  )}

                  {item.listing_type === "Historical" && (
                    <p className="internship-notice">
                      <Info size={14} aria-hidden="true" />
                      Historical reference - not a confirmed current vacancy.
                    </p>
                  )}

                  {item.listing_type === "Real" && (
                    <p className="internship-notice real-notice">
                      <Info size={14} aria-hidden="true" />
                      Published internship opportunity.
                    </p>
                  )}

                </div>

                <div className="internship-card-action">
                  <button
                    type="button"
                    className="view-details-button"
                    onClick={() => handleViewDetails(item)}
                  >
                    View Details
                  </button>

                  <button
                    type="button"
                    className="skill-analysis-button"
                    onClick={() => openSkillGap(item)}
                  >
                    Analyze Skills
                  </button>
                </div>

              </article>
            ))}

          </div>
        )}

        {/* SCP-17 SKILL GAP ANALYSIS */}
        {selectedInternship && (
          <section className="skill-gap-panel" aria-labelledby="skill-gap-title">
            <div className="skill-gap-header">
              <div>
                <p className="skill-gap-eyebrow">SKILL GAP ANALYSIS</p>
                <h2 id="skill-gap-title">{selectedInternship.title}</h2>
                <p className="skill-gap-company">
                  {selectedInternship.company_name || "Company not specified"}
                </p>
              </div>

              <button
                type="button"
                className="skill-gap-close"
                aria-label="Close skill gap analysis"
                onClick={() => {
                  setSelectedInternship(null);
                  setSkillGap(null);
                  setSkillGapError("");
                }}
              >
                {"\u00D7"}
              </button>
            </div>

            {skillGapLoading && (
              <div className="skill-gap-state" role="status">
                Comparing your saved skills with internship requirements...
              </div>
            )}

            {!skillGapLoading && skillGapError && (
              <div className="skill-gap-error" role="alert">
                <p>{skillGapError}</p>
                <button type="button" onClick={handleRefreshSkillGap}>
                  Try Again
                </button>
              </div>
            )}

            {!skillGapLoading && !skillGapError &&
              skillGap?.status === "no-requirements" && (
                <div className="skill-gap-state" role="status">
                  No required technical skills have been specified for this
                  internship. A match percentage is therefore unavailable.
                </div>
              )}

            {!skillGapLoading && !skillGapError &&
              skillGap?.status === "success" && (
                <>
                  <div className="skill-gap-summary">
                    <div className="skill-gap-summary-card">
                      <span>Required Skills</span>
                      <strong>{skillGap.requiredCount}</strong>
                    </div>
                    <div className="skill-gap-summary-card matched">
                      <span>Matched Skills</span>
                      <strong>{skillGap.matched.length}</strong>
                    </div>
                    <div className="skill-gap-summary-card missing">
                      <span>Missing Skills</span>
                      <strong>{skillGap.missing.length}</strong>
                    </div>
                  </div>

                  <div className="skill-gap-columns">
                    <div className="skill-gap-list matched-list">
                      <h3>Matched Skills</h3>
                      {skillGap.matched.length > 0 ? (
                        <ul>
                          {skillGap.matched.map((skill) => (
                            <li key={skill.id}>
                              <span aria-hidden="true">{"\u2713"}</span>
                              <div>
                                <strong>{skill.name}</strong>
                                {skill.category && <small>{skill.category}</small>}
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="skill-gap-empty">
                          You have no matching saved skills yet.
                        </p>
                      )}
                    </div>

                    <div className="skill-gap-list missing-list">
                      <h3>Missing Skills</h3>
                      {skillGap.missing.length > 0 ? (
                        <ul>
                          {skillGap.missing.map((skill) => (
                            <li key={skill.id}>
                              <span aria-hidden="true">!</span>
                              <div>
                                <strong>{skill.name}</strong>
                                {skill.category && <small>{skill.category}</small>}
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="skill-gap-empty">
                          No missing required skills.
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="skill-gap-footnote">
                    This comparison uses your currently saved technical skills
                    and the selected published internship's requirements.
                  </p>

                  <button
                    type="button"
                    className="skill-gap-refresh"
                    onClick={handleRefreshSkillGap}
                  >
                    Refresh Analysis
                  </button>
                </>
              )}
          </section>
        )}
        {/* INFORMATION NOTE */}
        {!loading && !error && internships.length > 0 && (
          <div className="internship-info-note">
            <Info size={14} aria-hidden="true" />
            Only published opportunities are shown.
          </div>
        )}

      </section>

      <footer className="internship-footer">
        Smart CareerPath | Explore opportunities and build your future.
      </footer>

    </div>
  );
}

export default InternshipBrowsing;

