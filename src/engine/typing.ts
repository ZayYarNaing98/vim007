/**
 * Rules of the typing tutor, as pure functions. A wrong key is counted and the
 * cursor waits for the right one, so a finished text is always correct.
 */
export type TypingSession = {
  text: string;
  /** Index of the next character to type. */
  pos: number;
  correct: number;
  /** Wrong keys pressed, by the character that was expected. */
  misses: Record<string, number>;
  /** Positions where at least one wrong key was pressed. */
  missedAt: number[];
  /** The last key was wrong. */
  wrong: boolean;
  /** Time spent typing before the current stretch, without pauses. */
  elapsedMs: number;
  /** When the current stretch began; null while paused or not started. */
  runningSince: number | null;
};

export const TARGET_ACCURACY = 95;

export function startSession(text: string): TypingSession {
  return { text, pos: 0, correct: 0, misses: {}, missedAt: [], wrong: false, elapsedMs: 0, runningSince: null };
}

export function isFinished(s: TypingSession): boolean {
  return s.pos >= s.text.length;
}

export function pause(s: TypingSession, now: number): TypingSession {
  if (s.runningSince === null) return s;
  return { ...s, elapsedMs: s.elapsedMs + now - s.runningSince, runningSince: null };
}

export function typeChar(s: TypingSession, char: string, now: number): TypingSession {
  if (isFinished(s)) return s;
  const running = { ...s, runningSince: s.runningSince ?? now };
  const expected = s.text[s.pos];

  if (char !== expected) {
    return {
      ...running,
      wrong: true,
      misses: { ...s.misses, [expected]: (s.misses[expected] ?? 0) + 1 },
      missedAt: s.missedAt.includes(s.pos) ? s.missedAt : [...s.missedAt, s.pos],
    };
  }

  let pos = s.pos + 1;
  // Like Vim's autoindent: a new line starts at its first character.
  if (char === "\n") while (s.text[pos] === " ") pos += 1;
  const next = { ...running, pos, correct: s.correct + 1, wrong: false };
  return isFinished(next) ? pause(next, now) : next;
}

/** Words per minute (a word is five characters) and the share of keys that were right. */
export function typingStats(s: TypingSession, now: number) {
  const { elapsedMs } = pause(s, now);
  const missed = Object.values(s.misses).reduce((a, b) => a + b, 0);
  const pressed = s.correct + missed;
  return {
    elapsedMs,
    wpm: elapsedMs > 0 ? Math.round(s.correct / 5 / (elapsedMs / 60_000)) : 0,
    // Rounded down, so 100% always means no mistakes.
    accuracy: pressed > 0 ? Math.floor((s.correct / pressed) * 100) : 100,
  };
}

/** Fastest accurate run, so rushing never sets a record; null without one. */
export function bestWpm(results: { wpm: number; accuracy: number }[]): number | null {
  const accurate = results.filter((r) => r.accuracy >= TARGET_ACCURACY);
  return accurate.length ? Math.max(...accurate.map((r) => r.wpm)) : null;
}

/** A drill is passed by one run that is both accurate and as fast as its level asks. */
export function isPassed(results: { wpm: number; accuracy: number }[], goalWpm: number): boolean {
  return (bestWpm(results) ?? 0) >= goalWpm;
}

/** The characters missed most often, worst first. */
export function hardestKeys(s: TypingSession, limit = 5): string[] {
  return Object.entries(s.misses)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([char]) => char);
}
