import { Link } from "react-router-dom";
import { Activity } from "../components/Activity";
import { lessons } from "../lessons";
import { useAppStore } from "../store/useAppStore";

export function ProgressPage() {
  const { completed, skills, attempts, typingResults } = useAppStore();

  const totalExercises = lessons.reduce((sum, l) => sum + l.exercises.length, 0);
  const weakest = skills[0];
  const recent = typingResults.slice(-10);
  const average = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) / values.length);

  return (
    <div className="page">
      <h1>Your Progress</h1>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">
            {completed.length}/{totalExercises}
          </div>
          <div className="stat-label">exercises completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{attempts.length}</div>
          <div className="stat-label">total attempts</div>
        </div>
      </div>

      <Activity />
      <div className="session-head">
        <h2>Skill proficiency</h2>
        <Link to="/practice/smart" className="btn btn-primary">Smart Practice →</Link>
      </div>
      {skills.length === 0 ? (
        <p className="muted">Complete a lesson exercise to see your skills here.</p>
      ) : (
        <>
          <div className="skill-bars">
            {skills.map((s) => (
              <div key={s.category} className="skill-bar-row">
                <span className="skill-name">{s.category}</span>
                <div className="skill-bar">
                  <div className="skill-bar-fill" style={{ width: `${s.proficiency}%` }} />
                </div>
                <span className="skill-value">{s.proficiency}</span>
              </div>
            ))}
          </div>
          {weakest && weakest.proficiency < 80 && (
            <p className="practice-suggestion">
              Practice next · <Link className="text-link" to="/practice/smart">{weakest.category} →</Link>
            </p>
          )}
        </>
      )}

      <h2>Typing</h2>
      {recent.length === 0 ? (
        <p className="muted">
          No typing results yet. <Link to="/typing">Open the typing tutor</Link>
        </p>
      ) : (
        <>
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-value">{average(recent.map((r) => r.wpm))}</div>
              <div className="stat-label">words per minute</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{average(recent.map((r) => r.accuracy))}%</div>
              <div className="stat-label">accuracy</div>
            </div>
          </div>
          <p className="muted">
            {recent.length === 1 ? "From your last run." : `Average of your last ${recent.length} runs.`}
          </p>
        </>
      )}
    </div>
  );
}
