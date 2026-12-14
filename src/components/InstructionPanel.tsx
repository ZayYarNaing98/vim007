import { useState } from "react";
import { Instruction } from "./Instruction";
import type { Exercise } from "../lessons/types";

type Props = {
  exercise: Exercise;
  /** Index within the current section (core exercises or practice session). */
  index: number;
  /** Size of the current section. */
  total: number;
  blockedKey: string | null;
  label?: string;
};

export function InstructionPanel({ exercise, index, total, blockedKey, label }: Props) {
  const [showHint, setShowHint] = useState(false);
  const isPractice = !!exercise.practice && !label;

  return (
    <div className={`instruction-panel${isPractice ? " practice" : ""}`}>
      <div className="instruction-header">
        <span className="exercise-counter">
          {isPractice && <span className="practice-badge">Practice</span>}
          {label ?? (isPractice ? "Round" : "Exercise")} {index + 1}{total > 0 && ` / ${total}`}
        </span>
        {exercise.allowedKeys && (
          <span className="allowed-keys">
            keys:{" "}
            {exercise.allowedKeys.map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
            <kbd>Esc</kbd>
          </span>
        )}
      </div>

      {isPractice && index === 0 && (
        <p className="practice-note">
          Put everything from this lesson together. {exercise.allowedKeys ? "Use the keys above." : "All keys are open."}
        </p>
      )}

      <p className="instruction-text"><Instruction text={exercise.instruction} /></p>

      {blockedKey && (
        <p className="blocked-key-warning">
          <kbd>{blockedKey}</kbd> is disabled in this exercise — use the keys above.
        </p>
      )}

      {exercise.hints && exercise.hints.length > 0 && (
        <div className="hint-area">
          {showHint ? (
            <p className="hint-text">💡 <Instruction text={exercise.hints[0]} /></p>
          ) : (
            <button className="btn btn-ghost btn-hint" onClick={(event) => {
              setShowHint(true);
              event.currentTarget.closest(".page")?.querySelector<HTMLElement>(".cm-content")?.focus();
            }}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.9.7 1.5 1.6 1.5 2.6v.5h4v-.5c0-1 .6-1.9 1.5-2.6A6 6 0 0 0 12 3Z" />
              </svg>
              Show hint
            </button>
          )}
        </div>
      )}
    </div>
  );
}
