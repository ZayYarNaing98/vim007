import { useEffect, useRef, useState, type ReactNode } from "react";
import { checkGoal } from "../engine/goalChecker";
import type { CursorPos, Exercise } from "../lessons/types";
import type { Attempt } from "../storage/storage";
import { useAppStore } from "../store/useAppStore";
import { FeedbackOverlay } from "./FeedbackOverlay";
import { InstructionPanel } from "./InstructionPanel";
import { VimEditor, type VimMode } from "./VimEditor";
import { VimStatusBar } from "./VimStatusBar";

type Props = {
  exercise: Exercise;
  keys: string[];
  index: number;
  total: number;
  label?: string;
  source?: Attempt["source"];
  deadline?: number;
  runId?: string;
  best?: number;
  progress?: { done: number; total: number };
  nextLabel: string;
  onNext: () => void;
  onSolved?: () => void;
  onSkip?: () => void;
  onPrevious?: () => void;
  children?: ReactNode;
};

// Remount the editor, hint, and all attempt state together on retry or navigation.
export function ExerciseRunner(props: Props) {
  const [retry, setRetry] = useState(0);
  return (
    <ExerciseAttempt
      key={`${props.exercise.id}-${retry}`}
      {...props}
      onRetry={() => setRetry((n) => n + 1)}
    />
  );
}

function ExerciseAttempt({
  exercise, keys, index, total, label, source, deadline, runId, best, progress,
  nextLabel, onNext, onSolved, onRetry, onSkip, onPrevious, children,
}: Props & { onRetry: () => void }) {
  const recordAttempt = useAppStore((s) => s.recordAttempt);
  const [keystrokes, setKeystrokes] = useState(0);
  const [solved, setSolved] = useState(false);
  const [mode, setMode] = useState<VimMode>("normal");
  const [blockedKey, setBlockedKey] = useState<string | null>(null);
  const blockedTimer = useRef<number | undefined>(undefined);
  // CodeMirror can emit several changes before React renders the next frame.
  const state = useRef({
    count: 0, start: 0, finished: false, mode: "normal" as VimMode,
    buffer: exercise.initialCode, cursor: exercise.initialCursor,
    // Marks and reverse searches must leave their starting position before returning.
    leftGoal: !checkGoal(exercise.goal, exercise.initialCode, exercise.initialCursor, "normal"),
  });

  useEffect(() => () => window.clearTimeout(blockedTimer.current), []);

  function record(success: boolean) {
    const s = state.current;
    if (!s.count || s.finished || (deadline && Date.now() >= deadline)) return false;
    s.finished = true;
    void recordAttempt({
      exerciseId: exercise.id, keystrokesUsed: s.count, durationMs: Date.now() - s.start,
      success, at: new Date().toISOString(), source, runId,
    });
    return true;
  }

  function check() {
    const s = state.current;
    if (!s.count || s.finished) return;
    if (!checkGoal(exercise.goal, s.buffer, s.cursor, s.mode)) {
      s.leftGoal = true;
    } else if (s.leftGoal && record(true)) {
      setSolved(true);
      onSolved?.();
      if (source === "speed") onNext();
    }
  }

  function leave(action: () => void) {
    record(false);
    action();
  }

  return (
    <>
      <InstructionPanel
        exercise={exercise} index={index} total={total} blockedKey={blockedKey} label={label}
      />
      {children}
      <div className="editor-wrap">
        {progress && (
          <div
            className="exercise-progress" role="progressbar" aria-label="Lesson progress"
            aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}
          >
            <div className="exercise-progress-fill" style={{ width: `${progress.done / progress.total * 100}%` }} />
          </div>
        )}
        <VimEditor
          initialCode={exercise.initialCode}
          initialCursor={exercise.initialCursor}
          allowedKeys={exercise.allowedKeys}
          disabled={solved}
          touchKeys={["Esc", ...keys.filter((k) => /^Ctrl-[a-z]$/.test(k))]}
          onStateChange={(buffer: string, cursor: CursorPos) => {
            state.current.buffer = buffer;
            state.current.cursor = cursor;
            check();
          }}
          onKeystroke={() => {
            const s = state.current;
            if (s.finished) return;
            if (!s.count) s.start = Date.now();
            setKeystrokes(++s.count);
            setBlockedKey(null);
          }}
          onModeChange={(newMode) => {
            state.current.mode = newMode;
            setMode(newMode);
            check();
          }}
          onBlockedKey={(key) => {
            setBlockedKey(key);
            window.clearTimeout(blockedTimer.current);
            blockedTimer.current = window.setTimeout(() => setBlockedKey(null), 1800);
          }}
        />
        <VimStatusBar mode={mode} keystrokes={keystrokes} par={exercise.parKeystrokes} />
        {solved && source !== "speed" && (
          <FeedbackOverlay
            keystrokes={keystrokes} par={exercise.parKeystrokes} best={best}
            nextLabel={nextLabel} onRetry={onRetry} onNext={onNext}
          />
        )}
      </div>
      {!solved && (
        <div className="exercise-nav">
          {onPrevious && <button className="btn btn-ghost" onClick={() => leave(onPrevious)}>‹ Previous</button>}
          <button className="btn btn-ghost" onClick={() => leave(onRetry)}>Reset exercise</button>
          {onSkip && (
            <button className="btn btn-ghost" onClick={() => leave(onSkip)}>
              {source ? "Skip" : "Next exercise ›"}
            </button>
          )}
        </div>
      )}
    </>
  );
}
