
import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./InternshipBrowsing.css";

function InternshipBrowsing() {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");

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

  function handleViewDetails(item) {
    window.alert(
      `Internship: ${item.title}\n\nFull internship details will be available in the SCP-14 feature.`
    );
  }

  return (
    <div className="internship-page">

      {/* HERO BANNER */}
      <section className="internship-hero">
        <div className="internship-hero-content">
          <h1>Internship Opportunities</h1>

          <p>
            Find opportunities that match your career path.
          </p>

          <span className="internship-access-label">
            <span>●</span> STUDENT ACCESS
          </span>
        </div>

        <div className="internship-hero-art" aria-hidden="true">
          <span className="hero-circle"></span>
          <span className="hero-briefcase">▣</span>
          <span className="hero-spark">✦</span>
        </div>
      </section>

      {/* SUMMARY CARDS */}
      <section className="internship-stats">

        <article className="internship-stat-card">
          <div className="internship-stat-icon blue">
            <span>▣</span>
          </div>

          <div>
            <p>Available Internships</p>
            <h2>{loading ? "—" : internships.length}</h2>
          </div>
        </article>

        <article className="internship-stat-card">
          <div className="internship-stat-icon purple">
            <span>▱</span>
          </div>

          <div>
            <p>Career Categories</p>
            <h2>{loading ? "—" : categoryCount}</h2>
          </div>
        </article>

        <article className="internship-stat-card">
          <div className="internship-stat-icon orange">
            <span>▣</span>
          </div>

          <div>
            <p>Demo Opportunities</p>
            <h2>{loading ? "—" : demoCount}</h2>
          </div>
        </article>

      </section>

      {/* BROWSE PANEL */}
      <section className="internship-listing-panel">

        <div className="internship-panel-heading">
          <div className="internship-heading-title">
            <span className="heading-diamond">◆</span>

            <div>
              <h2>Browse Internship Opportunities</h2>
              <p>
                Explore published opportunities for your career journey.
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
            <span aria-hidden="true">⌕</span>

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
            <div className="internship-state-icon">!</div>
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
            <div className="internship-state-icon">▣</div>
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
              <div className="internship-state-icon">⌕</div>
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
                    ▣
                  </div>

                  <div className="internship-company-info">
                    <h3>{item.title}</h3>

                    <p>
                      {item.company_name || "Company not specified"}
                    </p>

                    <div className="internship-category-name">
                      <span>◇</span>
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
                      <span>ⓘ</span>
                      Academic demonstration data — not a genuine vacancy.
                    </p>
                  )}

                  {item.listing_type === "Historical" && (
                    <p className="internship-notice">
                      <span>ⓘ</span>
                      Historical reference — not a confirmed current vacancy.
                    </p>
                  )}

                  {item.listing_type === "Real" && (
                    <p className="internship-notice real-notice">
                      <span>ⓘ</span>
                      Published internship opportunity.
                    </p>
                  )}

                </div>

                <div className="internship-card-action">
                  <button
                    type="button"
                    onClick={() => handleViewDetails(item)}
                  >
                    View Details
                    <span aria-hidden="true">›</span>
                  </button>
                </div>

              </article>
            ))}

          </div>
        )}

        {/* INFORMATION NOTE */}
        {!loading && !error && internships.length > 0 && (
          <div className="internship-info-note">
            <span>ⓘ</span>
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

