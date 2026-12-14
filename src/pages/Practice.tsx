import { Link } from "react-router-dom";
import { LessonIcon } from "../components/LessonIcon";
import { dailySolves, localDay } from "../engine/activity";
import { dailySet, smartSet, speedRecord } from "../engine/practice";
import { curriculum } from "../lessons";
import { golf, refactor } from "../practice/challenges";
import { modes, type PracticeMode } from "../practice/modes";
import { useAppStore } from "../store/useAppStore";

export function PracticePage() {
  const { skills, attempts } = useAppStore();
  const day = localDay(new Date());
  const solved = dailySolves(attempts, day);
  const done = dailySet(curriculum, day).filter((item) => solved.has(item.exercise.id)).length;
  const successes = new Set(attempts.filter((a) => a.success).map((a) => a.exerciseId));
  const focus = smartSet(curriculum, attempts, skills)[0].lesson.category;
  const stats = {
    daily: `${done}/5 today`,
    smart: skills.length ? `Focus · ${focus.replaceAll("-", " ")}` : "5 starter exercises",
    speed: `Best · ${speedRecord(attempts)} solved`,
    golf: `${golf.filter((e) => successes.has(e.id)).length}/${golf.length} holes`,
    refactor: `${refactor.filter((e) => successes.has(e.id)).length}/${refactor.length} tasks`,
    playground: "Free editing",
  };
  return (
    <div className="page">
      <div className="hero">
        <p className="hero-eyebrow">Practice</p>
        <h1>Choose your session</h1>
        <p className="hero-sub">Pick a quick challenge or take your time with a code change.</p>
      </div>
      <div className="lesson-grid">
        {(Object.keys(modes) as PracticeMode[]).map((mode) => (
          <Link key={mode} to={`/practice/${mode}`} className="lesson-card mode-card">
            <div className="lesson-card-top">
              <span className="lesson-icon"><LessonIcon slug={modes[mode].icon} /></span>
              <span className="lesson-number">{stats[mode]}</span>
              <span aria-hidden="true" className="text-link">→</span>
            </div>
            <h2>{modes[mode].title}</h2>
            <p className="lesson-summary">{modes[mode].description}</p>
          </Link>
        ))}
      </div>
      <div className="practice-links">
        <Link to="/progress" className="text-link">Activity &amp; streaks →</Link>
        <Link to="/cheat-sheet" className="text-link">Vim cheat sheet →</Link>
      </div>
    </div>
  );
}
