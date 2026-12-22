
import { useEffect, useState } from "react";
import { getStudentMatchingResults } from "../../services/matchingService";
import "./SkillMatching.css";

export default function SkillMatching() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadResults() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await getStudentMatchingResults();

        if (!active) return;

        setData(response);

        setSelectedId(previous =>
          response.results.some(
            item => String(item.id) === previous
          )
            ? previous
            : String(response.results[0]?.id ?? "")
        );
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to calculate matching scores."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadResults();

    return () => {
      active = false;
    };
  }, [refresh]);

  const selected = data?.results.find(
    item => String(item.id) === selectedId
  );

  return (
    <section className="scp16-page">

      <header className="scp16-hero">
        <div>
          <span className="scp16-eyebrow">
            CAREER READINESS
          </span>

          <h1>Internship Skill Matching</h1>

          <p>
            Discover how your technical skills match
            internship requirements in your career path.
          </p>
        </div>
      </header>

      <div className="scp16-toolbar">
        <div>
          <h2>Skill Matching Analysis</h2>
          <p>
            Career goal: {data?.careerGoal || "Not available"}
          </p>
        </div>

        <button
          type="button"
          className="scp16-refresh"
          disabled={loading}
          onClick={() => setRefresh(value => value + 1)}
        >
          {loading ? "Calculating..." : "Recalculate Score"}
        </button>
      </div>

      {loading && (
        <div className="scp16-state" role="status">
          Retrieving your latest skills and internship requirements...
        </div>
      )}

      {!loading && error && (
        <div className="scp16-state scp16-error" role="alert">
          <h3>Unable to calculate matching score</h3>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error &&
        data?.status === "NO_CAREER_GOAL" && (
          <div className="scp16-state">
            <h3>No career goal selected</h3>
            <p>
              Please save your career goal before
              calculating internship matching scores.
            </p>
          </div>
      )}

      {!loading && !error &&
        data?.status === "SUCCESS" &&
        data.results.length === 0 && (
          <div className="scp16-state">
            <h3>No relevant internships available</h3>
            <p>
              No published internships were found
              for your selected career category.
            </p>
          </div>
      )}

      {!loading && !error && selected && (
        <>
          <div className="scp16-card">
            <label htmlFor="scp16-internship">
              Select Internship Opportunity
            </label>

            <select
              id="scp16-internship"
              value={selectedId}
              onChange={event =>
                setSelectedId(event.target.value)
              }
            >
              {data.results.map(item => (
                <option
                  key={item.id}
                  value={String(item.id)}
                >
                  {item.title} - {item.companyName}
                </option>
              ))}
            </select>

            <div className="scp16-internship-info">
              <h2>{selected.title}</h2>
              <p>{selected.companyName}</p>
              <span>{selected.listingType}</span>
              <span>Published</span>
            </div>

            {selected.listingType === "Demo" && (
              <p className="scp16-notice">
                Academic demonstration data.
                This is not a genuine vacancy.
              </p>
            )}

            {selected.listingType === "Historical" && (
              <p className="scp16-notice">
                Historical reference.
                This is not a confirmed current vacancy.
              </p>
            )}
          </div>

          <div className="scp16-card scp16-result">
            <h2>Your Skill Matching Score</h2>

            <div
              className="scp16-ring"
              style={{
                "--score": `${selected.score ?? 0}%`
              }}
            >
              <div className="scp16-ring-inner">
                <strong>{selected.displayScore}</strong>
                <span>Skill Coverage</span>
              </div>
            </div>

            <p>
              {selected.isAvailable
                ? "Your technical skill coverage for this internship."
                : "Matching score is unavailable because no required skills are defined."}
            </p>

            <div className="scp16-stats">

              <div>
                <strong>{selected.totalRequiredSkills}</strong>
                <span>Required Skills</span>
              </div>

              <div>
                <strong>{selected.matchedCount}</strong>
                <span>Matched Skills</span>
              </div>

              <div>
                <strong>{selected.missingCount}</strong>
                <span>Missing Skills</span>
              </div>

            </div>

            {data.studentSkillCount === 0 && (
              <p className="scp16-notice">
                You have not added any technical skills yet.
              </p>
            )}
          </div>

          <div className="scp16-card scp16-formula">
            <h2>How is your score calculated?</h2>

            <p>
              Matching Score = (Matched Required Skills /
              Total Required Skills) x 100
            </p>

            <strong>
              {selected.isAvailable
                ? `(${selected.matchedCount} / ${selected.totalRequiredSkills}) x 100 = ${selected.displayScore}`
                : "N/A - No required skills defined"}
            </strong>

            <p className="scp16-disclaimer">
              This score represents technical skill coverage
              only. It does not represent the probability
              of being hired or guarantee internship selection.
            </p>
          </div>
        </>
      )}

      <footer className="scp16-footer">
        Smart CareerPath | Learn. Improve. Grow.
      </footer>

    </section>
  );
}
