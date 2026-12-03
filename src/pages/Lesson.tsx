import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getLesson, lessons } from "../lessons";
import type { CursorPos } from "../lessons/types";
import { checkGoal } from "../engine/goalChecker";
import { quizForLesson } from "../quiz";
import { useAppStore } from "../store/useAppStore";
import { VimEditor, type VimMode } from "../components/VimEditor";
import { VimStatusBar } from "../components/VimStatusBar";
import { InstructionPanel, renderInstruction } from "../components/InstructionPanel";
import { FeedbackOverlay } from "../components/FeedbackOverlay";

export function LessonPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const recordAttempt = useAppStore((s) => s.recordAttempt);

  const lesson = slug ? getLesson(slug) : undefined;

  const [exIndex, setExIndex] = useState(0);
  const [attemptNo, setAttemptNo] = useState(0);
  const [keystrokes, setKeystrokes] = useState(0);
  const [solved, setSolved] = useState(false);
  const [finished, setFinished] = useState(false);
  const [mode, setMode] = useState<VimMode>("normal");
  const [blockedKey, setBlockedKey] = useState<string | null>(null);

  // Refs mirror state for use inside editor callbacks (avoids stale closures).
  const keystrokesRef = useRef(0);
  const solvedRef = useRef(false);
  const startTimeRef = useRef<number | null>(null);
  const blockedTimerRef = useRef<number | undefined>(undefined);
  const modeRef = useRef<VimMode>("normal");
  const lastStateRef = useRef<{ buffer: string; cursor: CursorPos } | null>(null);

  const exercise = lesson?.exercises[exIndex];
  const lessonIndex = lesson ? lessons.indexOf(lesson) : -1;
  const prevLesson = lessonIndex > 0 ? lessons[lessonIndex - 1] : undefined;
  const nextLesson = lessonIndex >= 0 ? lessons[lessonIndex + 1] : undefined;

  const resetExercise = useCallback(() => {
    keystrokesRef.current = 0;
    solvedRef.current = false;
    startTimeRef.current = null;
    setKeystrokes(0);
    setSolved(false);
    modeRef.current = "normal";
    lastStateRef.current = null;
    setMode("normal");
    setBlockedKey(null);
    setAttemptNo((n) => n + 1);
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(blockedTimerRef.current);
  }, []);

  const handleKeystroke = useCallback(() => {
    if (solvedRef.current) return;
    startTimeRef.current ??= Date.now();
    keystrokesRef.current += 1;
    setKeystrokes(keystrokesRef.current);
    setBlockedKey(null);
  }, []);

  const handleBlockedKey = useCallback((key: string) => {
    setBlockedKey(key);
    window.clearTimeout(blockedTimerRef.current);
    blockedTimerRef.current = window.setTimeout(() => setBlockedKey(null), 1800);
  }, []);

  const trySolve = useCallback(() => {
    const last = lastStateRef.current;
    if (!exercise || !last || solvedRef.current || keystrokesRef.current === 0) return;
    if (!checkGoal(exercise.goal, last.buffer, last.cursor, modeRef.current)) return;

    solvedRef.current = true;
    setSolved(true);
    void recordAttempt({
      exerciseId: exercise.id,
      keystrokesUsed: keystrokesRef.current,
      durationMs: startTimeRef.current ? Date.now() - startTimeRef.current : 0,
      success: true,
      at: new Date().toISOString(),
    });
  }, [exercise, recordAttempt]);

  const handleStateChange = useCallback(
    (buffer: string, cursor: CursorPos) => {
      lastStateRef.current = { buffer, cursor };
      trySolve();
    },
    [trySolve]
  );

  // Esc produces no document update, so mode changes must also re-check the goal.
  const handleModeChange = useCallback(
    (newMode: VimMode) => {
      modeRef.current = newMode;
      setMode(newMode);
      trySolve();
    },
    [trySolve]
  );

  const handleNext = useCallback(() => {
    if (!lesson) return;
    if (exIndex + 1 >= lesson.exercises.length) {
      setFinished(true);
      return;
    }
    setExIndex((i) => i + 1);
    resetExercise();
  }, [lesson, exIndex, resetExercise]);

  // Free navigation between exercises (does not record attempts or finish the lesson).
  const goTo = useCallback(
    (index: number) => {
      setExIndex(index);
      resetExercise();
    },
    [resetExercise]
  );

  // Core exercises come first in the array; practice exercises are appended after them.
  const coreTotal = lesson ? lesson.exercises.filter((e) => !e.practice).length : 0;
  const practiceTotal = lesson ? lesson.exercises.length - coreTotal : 0;
  const isPractice = !!exercise?.practice;
  const nextIsPractice =
    !!lesson &&
    !isPractice &&
    exIndex + 1 < lesson.exercises.length &&
    !!lesson.exercises[exIndex + 1].practice;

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
    const quiz = quizForLesson(lesson.slug);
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
                resetExercise();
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
          {quiz && (
            <div className="quiz-card">
              <div>
                <h2>Remember it without the hints?</h2>
                <p>Take the 10-question {quiz.title} quiz.</p>
              </div>
              <a href={quiz.url} className="btn btn-primary">
                Take the quiz
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page lesson-page">
      <div className="lesson-header">
        <p className="lesson-eyebrow">
          Lesson {String(lesson.order).padStart(2, "0")} · {lesson.category.replace(/-/g, " ")}
        </p>
        <h1>{lesson.title}</h1>
        <p className="lesson-intro">{renderInstruction(lesson.intro)}</p>
        <div className="key-row" translate="no">
          {lesson.keys.map((k) => (
            <kbd key={k} className="kbd-lg">
              {k}
            </kbd>
          ))}
        </div>
      </div>

      <InstructionPanel
        exercise={exercise}
        index={isPractice ? exIndex - coreTotal : exIndex}
        total={isPractice ? practiceTotal : coreTotal}
        blockedKey={blockedKey}
      />

      <div className="editor-wrap">
        <div
          className="exercise-progress"
          role="progressbar"
          aria-label="Lesson progress"
          aria-valuemin={0}
          aria-valuemax={lesson.exercises.length}
          aria-valuenow={exIndex + (solved ? 1 : 0)}
        >
          <div
            className="exercise-progress-fill"
            style={{ width: `${((exIndex + (solved ? 1 : 0)) / lesson.exercises.length) * 100}%` }}
          />
        </div>
        <VimEditor
          key={`${exercise.id}-${attemptNo}`}
          initialCode={exercise.initialCode}
          initialCursor={exercise.initialCursor}
          allowedKeys={exercise.allowedKeys}
          disabled={solved}
          touchKeys={["Esc", ...lesson.keys.filter((k) => /^Ctrl-[a-z]$/.test(k))]}
          onStateChange={handleStateChange}
          onKeystroke={handleKeystroke}
          onModeChange={handleModeChange}
          onBlockedKey={handleBlockedKey}
        />
        <VimStatusBar mode={mode} keystrokes={keystrokes} par={exercise.parKeystrokes} />

        {solved && (
          <FeedbackOverlay
            keystrokes={keystrokes}
            par={exercise.parKeystrokes}
            isLastExercise={exIndex + 1 >= lesson.exercises.length}
            nextIsPractice={nextIsPractice}
            onRetry={resetExercise}
            onNext={handleNext}
          />
        )}
      </div>

      <div className="exercise-nav">
        <button
          className="btn btn-ghost"
          disabled={exIndex === 0}
          onClick={() => goTo(exIndex - 1)}
        >
          ‹ Previous
        </button>
        <button
          className="btn btn-primary"
          disabled={exIndex + 1 >= lesson.exercises.length}
          onClick={() => goTo(exIndex + 1)}
        >
          Next exercise ›
        </button>
      </div>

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
