export const modes = {
  daily: {
    title: "Daily Challenge", icon: "counts-repeat",
    description: "Five exercises picked for today. Come back tomorrow for a fresh mix.",
  },
  smart: {
    title: "Smart Practice", icon: "matching-pairs",
    description: "Revisit missed exercises, extra keystrokes and skills due for review.",
  },
  speed: {
    title: "Speed Challenge", icon: "horizontal-motions",
    description: "Race the clock. Solve as many short exercises as you can in 60 seconds.",
  },
  golf: {
    title: "Vim Golf", icon: "marks",
    description: "Transform the text in as few keystrokes as possible. Beat your personal best.",
  },
  refactor: {
    title: "Refactoring", icon: "bracket-objects",
    description: "Clean up real code patterns, from guard clauses to bulk renames.",
  },
  playground: {
    title: "Vim Playground", icon: "insert-append",
    description: "Try any command in a scratch buffer with no timer or scoring.",
  },
};

export type PracticeMode = keyof typeof modes;
