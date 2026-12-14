import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ExerciseRunner } from "../components/ExerciseRunner";
import { dailySolves, localDay } from "../engine/activity";
import { bestKeys, dailySet, smartSet } from "../engine/practice";
import { byExercise, curriculum } from "../lessons";
import { golf, refactor, type Challenge } from "../practice/challenges";
import { modes, type PracticeMode } from "../practice/modes";
import { useAppStore } from "../store/useAppStore";
import { SpeedChallenge } from "../practice/SpeedChallenge";
import { Playground } from "../practice/Playground";

type WorkoutMode = Exclude<PracticeMode, "speed" | "playground">;

export default function PracticeSession() {
  const { mode } = useParams();
  if (!mode || !Object.hasOwn(modes, mode)) return <Navigate replace to="/practice" />;
  const name = mode as PracticeMode;
  return (
    <div className="page session-page">
      <p className="lesson-eyebrow"><Link to="/practice">‹ All practice</Link></p>
      <h1>{modes[name].title}</h1>
      {name === "playground" ? <Playground /> :
        name === "speed" ? <SpeedChallenge /> : <Workout mode={name} />}
    </div>
  );
}

// Freeze the queue while the learner works. Saving a score can change the next recommendation.
function makeQueue(mode: WorkoutMode) {
  const { attempts, skills } = useAppStore.getState();
  if (mode === "golf") return golf;
  if (mode === "refactor") return refactor;
  const items = mode === "daily"
    ? dailySet(curriculum, localDay(new Date()))
    : smartSet(curriculum, attempts, skills);
  return items.map(({ exercise, lesson }) => ({ ...exercise, title: lesson.title }));
}

function Workout({ mode }: { mode: WorkoutMode }) {
  const { attempts, skills } = useAppStore();
  const [queue, setQueue] = useState<Challenge[]>(() => makeQueue(mode));
  const [solves, setSolves] = useState(() => {
    if (mode !== "daily") return new Set<string>();
    const today = dailySolves(attempts, localDay(new Date()));
    return new Set(queue.filter((e) => today.has(e.id)).map((e) => e.id));
  });
  const [index, setIndex] = useState(() => queue.findIndex((e) => !solves.has(e.id)));
  const challenge = mode === "golf" || mode === "refactor";
  const exercise = queue[index];
  const label = mode === "golf" ? "Hole" : mode === "refactor" ? "Task" : "Exercise";

  if (!exercise) {
    const complete = solves.size === queue.length;
    return (
      <div className="lesson-complete">
        <h2>{complete ? "Session complete!" : "Session summary"}</h2>
        <p>{solves.size} of {queue.length} solved{mode === "daily" ? " today" : ""}.</p>
        <div className="feedback-actions">
          <button className="btn btn-primary" onClick={() => {
            if (complete) {
              setQueue(makeQueue(mode));
              setSolves(new Set());
              setIndex(0);
            } else {
              setIndex(queue.findIndex((e) => !solves.has(e.id)));
            }
          }}>
            {!complete ? "Try skipped exercises" : mode === "smart" ? "New practice set" : "Play again"}
          </button>
          <Link to="/progress" className="btn btn-ghost">View progress</Link>
          <Link to="/practice" className="btn btn-ghost">All practice</Link>
        </div>
      </div>
    );
  }

  const lesson = byExercise.get(exercise.id)?.lesson;
  const best = bestKeys(attempts, exercise.id);
  const nextIndex = queue.findIndex((e, i) => i > index && !solves.has(e.id));
  return (
    <>
      <div className="session-head">
        {!challenge && <strong>{exercise.title}</strong>}
        {challenge ? (
          <select value={index} aria-label={`Choose ${label.toLowerCase()}`} onChange={(e) => setIndex(Number(e.target.value))}>
            {queue.map((item, i) => {
              const score = bestKeys(attempts, item.id);
              return <option key={item.id} value={i}>{i + 1}. {item.title}{score ? ` · ${score} keys` : ""}</option>;
            })}
          </select>
        ) : null}
        <span>{solves.size} of {queue.length} solved</span>
      </div>
      {mode === "smart" && (
        <p className="muted">{skills.length
          ? "This set prioritizes unfinished attempts, extra keystrokes and weaker skills."
          : "Start with the basics. Your next set will adapt to your results."}</p>
      )}
      <ExerciseRunner
        exercise={exercise} keys={lesson?.keys ?? ["Ctrl-a", "Ctrl-x", "Ctrl-v", "Ctrl-r"]}
        index={index} total={queue.length} source={mode} label={label}
        nextLabel={nextIndex === -1 ? "View results" : `Next ${label.toLowerCase()} →`}
        best={challenge ? best : undefined}
        onSolved={() => setSolves((old) => new Set(old).add(exercise.id))}
        onNext={() => setIndex(nextIndex)} onSkip={() => setIndex(nextIndex)}
      >
        {challenge && (
          <div className="target">
            <div className="target-heading">
              <span>Target · finish in Normal mode</span>
              <span>{best ? `Best ${best} keys · ` : ""}Par {exercise.parKeystrokes}</span>
            </div>
            <pre translate="no">{exercise.goal.buffer}</pre>
          </div>
        )}
      </ExerciseRunner>
    </>
  );
}
