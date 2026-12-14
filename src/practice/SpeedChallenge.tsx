import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExerciseRunner } from "../components/ExerciseRunner";
import { shuffled, speedRecord } from "../engine/practice";
import { curriculum } from "../lessons";
import { useAppStore } from "../store/useAppStore";

const pool = curriculum.filter(({ lesson, exercise }) =>
  !exercise.practice && exercise.parKeystrokes <= 4 && lesson.order <= 20
);

export function SpeedChallenge() {
  const attempts = useAppStore((s) => s.attempts);
  const [run, setRun] = useState<{ start: number; tasks: typeof pool } | null>(null);
  const [seconds, setSeconds] = useState(60);
  const [score, setScore] = useState(0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!run) return;
    const timer = window.setInterval(() => {
      const left = run.start + 60_000 - Date.now();
      setSeconds(Math.max(0, Math.ceil(left / 1000)));
      if (left <= 0) window.clearInterval(timer);
    }, 100);
    return () => window.clearInterval(timer);
  }, [run]);

  if (!run || seconds === 0) {
    return (
      <div className="overview-card">
        <h2>{run ? `Time’s up! ${score} solved` : "60 seconds on the clock"}</h2>
        <p>Each solution earns one point and opens the next exercise automatically. Skip or reset anytime. The clock keeps running.</p>
        <p className="muted">Personal best · {speedRecord(attempts)} solved</p>
        <div className="resume-actions">
          <button className="btn btn-primary" onClick={() => {
            setRun({ start: Date.now(), tasks: shuffled(pool) });
            setSeconds(60);
            setIndex(0);
            setScore(0);
          }}>{run ? "Play again" : "Start 60-second challenge"}</button>
          <Link to="/practice" className="text-link">All practice</Link>
        </div>
      </div>
    );
  }

  const { exercise, lesson } = run.tasks[index % run.tasks.length];
  return (
    <>
      <div className="session-head speed-clock">
        <strong role="timer" className={seconds <= 10 ? "urgent" : ""}>{seconds}s left</strong>
        <span>{score} solved</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${seconds / 60 * 100}%` }} />
      </div>
      <ExerciseRunner
        exercise={exercise} keys={lesson.keys} source="speed" runId={String(run.start)}
        index={index} total={0} label="Round" deadline={run.start + 60_000}
        nextLabel="Next" onNext={() => { setScore((n) => n + 1); setIndex((n) => n + 1); }}
        onSkip={() => setIndex((n) => n + 1)}
      />
    </>
  );
}
