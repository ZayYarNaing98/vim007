/** Vim Quiz, the companion quiz app: https://github.com/ZayYarNaing98/vim-quiz */
export const QUIZ_URL = "https://quiz.zayarnaing.com";

/** Vim Quiz has a quiz for every lesson, named after its slug. Add it there before adding a lesson here. */
export const quizUrl = (slug: string) => `${QUIZ_URL}/practice/lesson-${slug}`;
