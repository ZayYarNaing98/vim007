/** Vim Quiz, the companion quiz app: https://github.com/ZayYarNaing98/vim-quiz */
export const QUIZ_URL = "https://quiz.zayarnaing.com";

/** Each quiz's ID on Vim Quiz, with the lessons it covers. */
const QUIZZES = [
  { id: "vim-basics", title: "Vim basics", lessons: ["survival", "insert-append", "undo-redo"] },
  {
    id: "vim-motions",
    title: "Vim motions",
    lessons: [
      "horizontal-motions",
      "vertical-motions",
      "find-till",
      "big-word-motions",
      "matching-pairs",
      "line-starts",
      "backward-word-ends",
      "sentence-motions",
    ],
  },
  {
    id: "vim-editing",
    title: "Vim editing",
    lessons: [
      "operators",
      "counts-repeat",
      "yank-paste",
      "replace-join",
      "indentation",
      "operators-targets",
      "changing-case",
      "quick-edits",
      "replace-mode",
      "increment-numbers",
      "swap-duplicate",
      "join-delete-variants",
    ],
  },
  {
    id: "vim-objects",
    title: "Vim text objects",
    lessons: [
      "visual-mode",
      "text-objects",
      "paragraph-objects",
      "tag-objects",
      "bracket-objects",
      "quote-objects",
      "visual-block",
    ],
  },
  {
    id: "vim-search",
    title: "Vim search and replace",
    lessons: ["search-replace", "ex-line-commands", "global-commands", "sort-lines", "backward-search"],
  },
  { id: "vim-macros", title: "Vim macros and marks", lessons: ["macros", "registers", "marks"] },
];

/** The quiz that covers a lesson, or undefined for a lesson no quiz covers yet. */
export function quizForLesson(slug: string): { title: string; url: string } | undefined {
  const quiz = QUIZZES.find((q) => q.lessons.includes(slug));
  return quiz && { title: quiz.title, url: `${QUIZ_URL}/practice/${quiz.id}` };
}
