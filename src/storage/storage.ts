export type Attempt = {
  exerciseId: string;
  source?: "daily" | "smart" | "golf" | "refactor" | "speed";
  runId?: string; // Groups attempts from a timed run.
  keystrokesUsed: number;
  durationMs: number;
  success: boolean;
  at: string; // ISO date
};

export type TypingResult = {
  drill: string; // drill slug
  wpm: number;
  accuracy: number; // 0–100
  durationMs: number;
  at: string; // ISO date
};

export type SkillProgress = {
  category: string;
  proficiency: number; // 0–100
  lastPracticedAt: string;
};

/**
 * All persistence goes through this interface. The app only ships a
 * localStorage implementation today; a future backend (API) implementation
 * can replace it without touching editor or lesson code.
 */
export interface ProgressStorage {
  saveAttempt(attempt: Attempt): Promise<void>;
  getAttempts(exerciseId?: string): Promise<Attempt[]>;
  getCompletedExercises(): Promise<string[]>;
  saveTypingResult(result: TypingResult): Promise<void>;
  getTypingResults(): Promise<TypingResult[]>;
}
