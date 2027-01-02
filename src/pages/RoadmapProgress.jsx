
import React, { useEffect, useState } from "react";
import "../styles/RoadmapProgress.css";
import careerheroimage from "../assets/career-hero-image.jpeg";

import {
  Target,
  CheckCircle2,
  Clock3,
  TrendingUp,
  Layers,
  Check,
  RefreshCw,
  GraduationCap,
  Info,
} from "lucide-react";

import {
  getRoadmapProgress,
  updateStepProgress,
} from "../services/roadmapProgressService";

import {
  calculateProgress,
  countCompletedSteps,
} from "../utils/progressMath";

function RoadmapProgress() {
  const [roadmap, setRoadmap] = useState(null);
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingStep, setUpdatingStep] = useState(null);

  const fetchProgress = async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getRoadmapProgress();

      setRoadmap(result.roadmap || null);
      setSteps(result.steps || []);
    } catch (err) {
      console.error("Error loading roadmap progress:", err);
      setError(err.message || "Unable to load roadmap progress.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, []);

  const handleToggle = async (stepId, checked) => {
    const previousSteps = steps;

    setSteps((currentSteps) =>
      currentSteps.map((step) =>
        step.id === stepId
          ? { ...step, is_completed: checked }
          : step
      )
    );

    try {
      setUpdatingStep(stepId);
      setError("");

      await updateStepProgress(stepId, checked);
    } catch (err) {
      console.error("Error updating progress:", err);
      setSteps(previousSteps);
      setError(err.message || "Unable to save progress.");
    } finally {
      setUpdatingStep(null);
    }
  };

  const completedSteps = countCompletedSteps(steps);
  const totalSteps = steps.length;
  const remainingSteps = totalSteps - completedSteps;
  const percentage = calculateProgress(completedSteps, totalSteps);

  if (loading) {
    return (
      <div className="roadmap-progress-page">
        <div className="roadmap-state-card">
          <div className="roadmap-loading-icon">
            <RefreshCw size={25} />
          </div>

          <h3>Loading your roadmap</h3>

          <p>
            Please wait while we load your learning progress.
          </p>
        </div>
      </div>
    );
  }

  if (error && !roadmap) {
    return (
      <div className="roadmap-progress-page">
        <div className="roadmap-state-card roadmap-state-error">
          <h3>Unable to load roadmap</h3>

          <p>{error}</p>

          <button onClick={fetchProgress}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!roadmap) {
    return (
      <div className="roadmap-progress-page">
        <div className="roadmap-hero-banner">
          <div className="roadmap-hero-left">
            <div className="roadmap-hero-badge-icon">
              <GraduationCap size={26} />
            </div>

            <div>
              <h1>My Roadmap Progress</h1>

              <p>
                Track your learning journey and achieve your career goals.
              </p>
            </div>
          </div>
        </div>

        <div className="roadmap-state-card">
          <div className="roadmap-empty-icon">
            <GraduationCap size={30} />
          </div>

          <h3>No active roadmap available</h3>

          <p>
            There is currently no active roadmap for your selected career path.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="roadmap-progress-page">

      {/* HERO BANNER */}
      <div className="roadmap-hero-banner">
        <div className="roadmap-hero-left">
          <div className="roadmap-hero-badge-icon">
            <GraduationCap size={26} />
          </div>

          <div className="roadmap-hero-text">
            <h1>My Roadmap Progress</h1>

            <p>
              Track your learning journey, complete your goals, and build your future.
            </p>
          </div>
        </div>

        <div className="roadmap-hero-right">
          <div className="roadmap-active-badge">
            <span className="roadmap-status-dot"></span>
            Active Roadmap
          </div>

          <img
            src={careerheroimage}
            alt="Career Roadmap Illustration"
            className="roadmap-hero-image"
          />
        </div>
      </div>

      {/* CAREER ROADMAP OVERVIEW */}
      <div className="roadmap-summary-card">
        <div className="roadmap-summary-top">
          <div className="roadmap-summary-icon">
            <GraduationCap size={27} />
          </div>

          <div className="roadmap-summary-heading">
            <span>YOUR CAREER PATH</span>

            <h2>{roadmap.title}</h2>

            <p>
              {roadmap.description || "Your career learning journey"}
            </p>
          </div>
        </div>

        <div className="roadmap-overall-progress">
          <div className="roadmap-progress-details">
            <div>
              <span className="roadmap-progress-label">
                Overall Completion
              </span>

              <strong>
                {completedSteps} of {totalSteps} steps completed
              </strong>
            </div>

            <div className="roadmap-percentage">
              {percentage === null ? "N/A" : `${percentage}%`}
            </div>
          </div>

          <div
            className="roadmap-progress-track"
            role="progressbar"
            aria-valuenow={percentage ?? 0}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Overall roadmap completion"
          >
            <div
              className="roadmap-progress-fill"
              style={{ width: `${percentage ?? 0}%` }}
            />
          </div>

          <div className="roadmap-progress-footer">
            <span>
              {totalSteps === 0
                ? "No active learning steps available."
                : "Keep going! Every step brings you closer to your goal."}
            </span>

            <span>{remainingSteps} remaining</span>
          </div>
        </div>
      </div>

      {/* STATISTICS CARDS */}
      <div className="roadmap-stats-grid">
        <div className="roadmap-stat-card">
          <div className="roadmap-stat-icon total-icon">
            <Target size={23} />
          </div>

          <div className="roadmap-stat-info">
            <span>Total Steps</span>
            <h3>{totalSteps}</h3>
            <p>In your roadmap</p>
          </div>
        </div>

        <div className="roadmap-stat-card">
          <div className="roadmap-stat-icon completed-icon">
            <CheckCircle2 size={23} />
          </div>

          <div className="roadmap-stat-info">
            <span>Completed</span>
            <h3>{completedSteps}</h3>
            <p>Steps finished</p>
          </div>
        </div>

        <div className="roadmap-stat-card">
          <div className="roadmap-stat-icon remaining-icon">
            <Clock3 size={23} />
          </div>

          <div className="roadmap-stat-info">
            <span>Remaining</span>
            <h3>{remainingSteps}</h3>
            <p>Steps to complete</p>
          </div>
        </div>

        <div className="roadmap-stat-card">
          <div className="roadmap-stat-icon progress-icon">
            <TrendingUp size={23} />
          </div>

          <div className="roadmap-stat-info">
            <span>Progress</span>

            <h3>
              {percentage === null ? "N/A" : `${percentage}%`}
            </h3>

            <p>Overall achievement</p>
          </div>
        </div>
      </div>

      {/* LEARNING ROADMAP */}
      <div className="roadmap-steps-section">
        <div className="roadmap-timeline-card">
          <div className="roadmap-section-heading">
            <div className="roadmap-section-title-group">
              <div className="roadmap-section-icon">
                <Layers size={20} />
              </div>

              <div>
                <h2>Learning Roadmap – {roadmap.title}</h2>

                <p>
                  Follow these ordered learning steps to build the core skills for a{" "}
                  {roadmap.title.replace(/\s*Roadmap$/i, "")}.
                </p>
              </div>
            </div>

            {totalSteps > 0 && (
              <div className="roadmap-legend">
                <span>
                  <i className="legend-dot completed"></i>
                  Completed
                </span>

                <span>
                  <i className="legend-dot pending"></i>
                  Pending
                </span>
              </div>
            )}
          </div>

          {totalSteps === 0 ? (
            <div className="roadmap-state-card">
              <div className="roadmap-empty-icon">
                <Info size={30} />
              </div>

              <h3>No active learning steps</h3>

              <p>
                There are currently no active steps in this roadmap.
                Your progress will be available when active learning steps are added.
              </p>
            </div>
          ) : (
            <div className="roadmap-timeline-list">
              {steps.map((step, index) => {
                const isCompleted = Boolean(step.is_completed);
                const isSaving = updatingStep === step.id;
                const isLast = index === steps.length - 1;

                return (
                  <div
                    className={`roadmap-timeline-row ${
                      isCompleted ? "completed" : ""
                    }`}
                    key={step.id}
                  >
                    <div className="roadmap-timeline-rail">
                      <div
                        className={`roadmap-node ${
                          isCompleted ? "completed" : "pending"
                        }`}
                      >
                        {isCompleted ? (
                          <Check size={15} strokeWidth={3} />
                        ) : (
                          index + 1
                        )}
                      </div>

                      {!isLast && (
                        <div
                          className={`roadmap-connector ${
                            isCompleted ? "completed" : "pending"
                          }`}
                        />
                      )}
                    </div>

                    <div className="roadmap-timeline-body">
                      <h3>
                        {index + 1}. {step.title}
                      </h3>

                      <p>
                        {step.description || "No description available."}
                      </p>
                    </div>

                    <button
                      type="button"
                      className={`roadmap-action-btn ${
                        isCompleted ? "is-completed" : "is-pending"
                      }`}
                      disabled={isSaving}
                      onClick={() =>
                        handleToggle(step.id, !isCompleted)
                      }
                    >
                      {isSaving ? (
                        "Saving..."
                      ) : isCompleted ? (
                        <>
                          <Check size={14} strokeWidth={2.5} />
                          Completed
                        </>
                      ) : (
                        <>
                          <span className="btn-checkbox-box" />
                          Mark as complete
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="roadmap-timeline-note">
            <Info size={15} />

            <span>
              Note: Completing learning steps does not automatically award certificates or add verified skills to your profile.
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="roadmap-error-message">
          {error}
        </div>
      )}
    </div>
  );
}

export default RoadmapProgress;
