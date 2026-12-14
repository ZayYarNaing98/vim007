import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { getLesson, lessons } from "../lessons";
import { firstUnfinished } from "../engine/practice";
import { quizUrl } from "../quiz";
import { useAppStore } from "../store/useAppStore";
import { ExerciseRunner } from "../components/ExerciseRunner";
import { Instruction } from "../components/Instruction";

export default function LessonPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const completed = useAppStore((s) => s.completed);
  const lesson = slug ? getLesson(slug) : undefined;
  const unfinished = lesson ? firstUnfinished(lesson, completed) : -1;
  const [exIndex, setExIndex] = useState(() => {
    const linked = lesson?.exercises.findIndex((e) => e.id === params.get("exercise")) ?? -1;
    return linked >= 0 ? linked : Math.max(0, unfinished);
  });
  const [finished, setFinished] = useState(false);
  const [replaying, setReplaying] = useState(unfinished === -1);
  const exercise = lesson?.exercises[exIndex];
  const lessonIndex = lesson ? lessons.indexOf(lesson) : -1;
  const prevLesson = lessons[lessonIndex - 1];
  const nextLesson = lessons[lessonIndex + 1];

  if (!lesson || !exercise) {
    return (
      <div className="page">
        <p>Lesson not found.</p>
        <Link to="/" className="btn btn-primary">
          Back to lessons
        </Link>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="page">
        <div className="lesson-complete">
          <h1>🎉 Lesson complete!</h1>
          <p>
            You finished <strong>{lesson.title}</strong>.
          </p>
          <div className="feedback-actions">
            <button
              className="btn btn-ghost"
              onClick={() => {
                setFinished(false);
                setExIndex(0);
                setReplaying(true);
              }}
            >
              Practice again
            </button>
            {nextLesson ? (
              <button
                className="btn btn-primary"
                onClick={() => navigate(`/lesson/${nextLesson.slug}`)}
              >
                Next: {nextLesson.title} →
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => navigate("/")}>
                Back to lessons
              </button>
            )}
          </div>
          <div className="quiz-card">
            <div>
              <h2>Remember it without the hints?</h2>
              <p>Take the five-question quiz on this lesson.</p>
            </div>
            <a href={quizUrl(lesson.slug)} className="btn btn-primary">
              Take the quiz
            </a>
          </div>
        </div>
      </div>
    );
  }

  const coreTotal = lesson.exercises.filter((e) => !e.practice).length;
  const done = lesson.exercises.filter((e) => completed.includes(e.id)).length;
  const last = exIndex === lesson.exercises.length - 1;
  const complete = unfinished === -1 && (last || !replaying);
  const nextIsPractice = !exercise.practice && lesson.exercises[exIndex + 1]?.practice;
  const nextLabel = complete ? "Finish lesson"
    : last ? "Return to first unfinished →"
    : nextIsPractice ? "Start practice →" : "Next exercise →";

  return (
    <div className="page lesson-page">
      <div className="lesson-header">
        <p className="lesson-eyebrow">
          Lesson {String(lesson.order).padStart(2, "0")} · {lesson.category.replace(/-/g, " ")}
        </p>
        <h1>{lesson.title}</h1>
        <p className="lesson-intro"><Instruction text={lesson.intro} /></p>
        <div className="key-row" translate="no">
          {lesson.keys.map((k) => (
            <kbd key={k} className="kbd-lg">
              {k}
            </kbd>
          ))}
        </div>
      </div>

      <ExerciseRunner
        exercise={exercise}
        keys={lesson.keys}
        index={exercise.practice ? exIndex - coreTotal : exIndex}
        total={exercise.practice ? lesson.exercises.length - coreTotal : coreTotal}
        progress={{ done, total: lesson.exercises.length }}
        nextLabel={nextLabel}
        onNext={() => {
          if (complete) setFinished(true);
          else setExIndex(last ? unfinished : exIndex + 1);
        }}
        onPrevious={exIndex > 0 ? () => setExIndex(exIndex - 1) : undefined}
        onSkip={!last ? () => setExIndex(exIndex + 1) : undefined}
      />

      <nav className="lesson-pager" aria-label="Other lessons">
        {prevLesson && (
          <Link to={`/lesson/${prevLesson.slug}`} className="pager-card prev">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
            <span className="pager-text">
              <span className="pager-label">Back</span>
              <span>{prevLesson.title}</span>
            </span>
          </Link>
        )}
        {nextLesson && (
          <Link to={`/lesson/${nextLesson.slug}`} className="pager-card next">
            <span className="pager-text">
              <span className="pager-label">Next</span>
              <span>{nextLesson.title}</span>
            </span>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}
      </nav>
    </div>
  );
}
