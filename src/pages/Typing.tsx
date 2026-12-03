import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { KeyboardGuide } from "../components/KeyboardGuide";
import {
  TARGET_ACCURACY,
  hardestKeys,
  isFinished,
  pause,
  startSession,
  typeChar,
  typingStats,
} from "../engine/typing";
import { useAppStore } from "../store/useAppStore";
import { type Drill, drillGroups, drillText, drills, getDrill } from "../typing";

export function TypingPage() {
  const results = useAppStore((s) => s.typingResults);
  const refresh = useAppStore((s) => s.refresh);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="page">
      <div className="hero">
        <h1>Typing tutor</h1>
        <p className="hero-sub">
          Vim rewards fingers that know the keyboard. Start with the rows, then type real Vim
          commands, shell lines and code. Reach {TARGET_ACCURACY}% accuracy before you chase speed.
        </p>
      </div>
      {drillGroups.map((group) => (
        <section key={group} className="drill-group">
          <h2>{group}</h2>
          <div className="lesson-grid">
            {drills
              .filter((d) => d.group === group)
              .map((d) => {
                const best = bestWpm(results.filter((r) => r.drill === d.slug));
                return (
                  <Link key={d.slug} to={`/typing/${d.slug}`} className="lesson-card">
                    <h3>{d.title}</h3>
                    <p className="lesson-summary">{d.summary}</p>
                    <p className={`drill-best${best === null ? "" : " done"}`}>
                      {best === null ? "No result yet" : `Best: ${best} WPM`}
                    </p>
                  </Link>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Only accurate runs count, so rushing never sets a record. */
function bestWpm(results: { wpm: number; accuracy: number }[]): number | null {
  const accurate = results.filter((r) => r.accuracy >= TARGET_ACCURACY);
  return accurate.length ? Math.max(...accurate.map((r) => r.wpm)) : null;
}

export function TypingDrillPage() {
  const { slug } = useParams<{ slug: string }>();
  const drill = slug ? getDrill(slug) : undefined;
  const [run, setRun] = useState(0);

  if (!drill) {
    return (
      <div className="page">
        <p>Typing drill not found.</p>
        <Link to="/typing" className="btn btn-primary">
          All typing drills
        </Link>
      </div>
    );
  }
  // Remounting gives every run a new text and a clean session.
  return (
    <DrillRun key={`${drill.slug}-${run}`} drill={drill} onRestart={() => setRun((r) => r + 1)} />
  );
}

type RunProps = { drill: Drill; onRestart: () => void };

function DrillRun({ drill, onRestart }: RunProps) {
  const recordTyping = useAppStore((s) => s.recordTyping);
  const [session, setSession] = useState(() => startSession(drillText(drill)));
  const [stats, setStats] = useState(() => typingStats(session, 0));
  const [mode, setMode] = useState<"normal" | "insert">("normal");
  // The newest session, for several characters arriving in one input event.
  const sessionRef = useRef(session);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const finished = isFinished(session);
  const nextDrill = drills[drills.indexOf(drill) + 1];

  // Before paint, so a key pressed as soon as the drill appears is not lost.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const commit = (next: typeof session, now: number) => {
    sessionRef.current = next;
    setSession(next);
    setStats(typingStats(next, now));
  };

  const toNormal = () => {
    const now = performance.now();
    commit(pause(sessionRef.current, now), now);
    setMode("normal");
  };

  const toInsert = () => {
    setMode("insert");
    inputRef.current?.focus();
  };

  const readInput = (el: HTMLTextAreaElement) => {
    // Phone keyboards may turn straight quotes into curly ones.
    const typed = el.value.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
    el.value = "";
    if (mode !== "insert" || isFinished(sessionRef.current)) return;
    const now = performance.now();
    let next = sessionRef.current;
    for (const char of typed) next = typeChar(next, char, now);
    commit(next, now);
    if (isFinished(next)) {
      setMode("normal");
      const { wpm, accuracy, elapsedMs } = typingStats(next, now);
      void recordTyping({
        drill: drill.slug,
        wpm,
        accuracy,
        durationMs: Math.round(elapsedMs),
        at: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="page typing-page">
      <p className="lesson-eyebrow">
        <Link to="/typing">Typing tutor</Link>
      </p>
      <h1>{drill.title}</h1>
      <p className="typing-help">
        Press <kbd>i</kbd> to start typing and <kbd>Esc</kbd> to pause. After a wrong key, just press
        the right one.
      </p>

      <div className={`editor-wrap typing-editor ${mode}`}>
        <div className="exercise-progress">
          <div className="exercise-progress-fill" style={{ width: `${(session.pos / session.text.length) * 100}%` }} />
        </div>
        <pre className="typing-text" aria-hidden="true" translate="no">
          {[...session.text].map((char, i) => {
            const state =
              i === session.pos
                ? `cursor${session.wrong ? " wrong" : ""}`
                : i < session.pos
                  ? session.missedAt.includes(i)
                    ? "typed missed"
                    : "typed"
                  : undefined;
            return (
              <span key={i} className={state}>
                {char === "\n" ? <span className="line-end">↵{"\n"}</span> : char}
              </span>
            );
          })}
        </pre>
        <textarea
          ref={inputRef}
          className="typing-input"
          aria-label={`Type this text: ${session.text}`}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={finished}
          onKeyDown={(e) => {
            if (mode === "insert" && (e.key === "Escape" || (e.ctrlKey && e.key === "["))) {
              e.preventDefault();
              toNormal();
            } else if (mode === "normal" && e.key === "i" && !e.ctrlKey && !e.metaKey && !e.altKey) {
              e.preventDefault();
              toInsert();
            }
          }}
          onInput={(e) => {
            // Wait for accents and dead keys to settle; phone keyboards compose every word, so read those at once.
            const composing = (e.nativeEvent as InputEvent).isComposing;
            if (!composing || matchMedia("(pointer: coarse)").matches) readInput(e.currentTarget);
          }}
          onCompositionEnd={(e) => readInput(e.currentTarget)}
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          onBlur={() => {
            if (!isFinished(sessionRef.current)) toNormal();
          }}
        />
        <div className="vim-status-bar">
          <span className={`vim-mode vim-mode-${mode}`}>{mode.toUpperCase()}</span>
          <span className="vim-keystrokes">
            <strong>{stats.wpm}</strong> WPM · <strong>{stats.accuracy}%</strong> accuracy
          </span>
        </div>
      </div>

      {finished ? (
        <div className="typing-result" role="status">
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-value">{stats.wpm}</div>
              <div className="stat-label">words per minute</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.accuracy}%</div>
              <div className="stat-label">accuracy</div>
            </div>
          </div>
          <p>
            {stats.accuracy >= TARGET_ACCURACY
              ? "Accurate. Now try it a little faster."
              : `Slow down a little: aim for ${TARGET_ACCURACY}% accuracy first.`}
          </p>
          {stats.accuracy < 100 && (
            <p>
              Keys to practise:{" "}
              {hardestKeys(session).map((char) => (
                <kbd key={char}>{char === " " ? "Space" : char === "\n" ? "Enter" : char}</kbd>
              ))}
            </p>
          )}
          <div className="feedback-actions">
            <button className="btn btn-primary" onClick={onRestart} autoFocus>
              Type another
            </button>
            <Link to={nextDrill ? `/typing/${nextDrill.slug}` : "/typing"} className="btn btn-ghost">
              {nextDrill ? `Next: ${nextDrill.title}` : "All typing drills"}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="typing-actions">
            {mode === "normal" && (
              <button className="btn btn-primary" onClick={toInsert}>
                {session.pos > 0 ? "Continue" : "Start typing"}
              </button>
            )}
            <button className="btn btn-ghost" onClick={onRestart}>
              New text
            </button>
          </div>
          <KeyboardGuide next={session.text[session.pos]} />
        </>
      )}
    </div>
  );
}
