import { create } from "zustand";
import type { Attempt, SkillProgress, TypingResult } from "../storage/storage";
import { localProgressStorage } from "../storage/localStorage";
import { computeSkillProgress } from "../engine/scoring";

const storage = localProgressStorage;

type AppState = {
  completed: string[];
  skills: SkillProgress[];
  totalAttempts: number;
  typingResults: TypingResult[];
  refresh: () => Promise<void>;
  recordAttempt: (attempt: Attempt) => Promise<void>;
  recordTyping: (result: TypingResult) => Promise<void>;
};

export const useAppStore = create<AppState>((set, get) => ({
  completed: [],
  skills: [],
  totalAttempts: 0,
  typingResults: [],

  refresh: async () => {
    const [completed, attempts, typingResults] = await Promise.all([
      storage.getCompletedExercises(),
      storage.getAttempts(),
      storage.getTypingResults(),
    ]);
    set({
      completed,
      skills: computeSkillProgress(attempts),
      totalAttempts: attempts.length,
      typingResults,
    });
  },

  recordAttempt: async (attempt) => {
    await storage.saveAttempt(attempt);
    await get().refresh();
  },

  recordTyping: async (result) => {
    await storage.saveTypingResult(result);
    await get().refresh();
  },
}));
