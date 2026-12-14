import { create } from "zustand";
import type { Attempt, SkillProgress, TypingResult } from "../storage/storage";
import { localProgressStorage } from "../storage/localStorage";
import { computeSkillProgress } from "../engine/scoring";
import { byExercise } from "../lessons";

const storage = localProgressStorage;

type AppState = {
  completed: string[];
  skills: SkillProgress[];
  attempts: Attempt[];
  ready: boolean;
  typingResults: TypingResult[];
  refresh: () => Promise<void>;
  recordAttempt: (attempt: Attempt) => Promise<void>;
  recordTyping: (result: TypingResult) => Promise<void>;
};

export const useAppStore = create<AppState>((set, get) => ({
  completed: [],
  skills: [],
  attempts: [],
  ready: false,
  typingResults: [],

  refresh: async () => {
    const [completed, attempts, typingResults] = await Promise.all([
      storage.getCompletedExercises(),
      storage.getAttempts(),
      storage.getTypingResults(),
    ]);
    set({
      completed: completed.filter((id) => byExercise.has(id)),
      skills: computeSkillProgress(attempts, byExercise),
      attempts,
      ready: true,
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
