# Vim TypeTutor (vim007)

**Live:** [vim.zayarnaing.com](https://vim.zayarnaing.com) · 38 lessons / 246 exercises, each ending in a practice session.

Built from the implementation guide in `../documents/vim-typetutor-implementation.md`.

## Stack

- **React 19 + TypeScript + Vite**
- **CodeMirror 6** with [`@replit/codemirror-vim`](https://github.com/replit/codemirror-vim) for full Vim emulation
- **Zustand** for app state, **react-router-dom** for routing
- Progress persistence behind a `ProgressStorage` interface (`src/storage/`) — swap in an API implementation later without touching editor or lesson code

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm test         # typing tutor tests
```

## How it works

1. Each **lesson** (`src/lessons/*.json`) contains exercises with an initial buffer, initial cursor, a **goal** (target cursor position and/or buffer content), allowed keys, and a par keystroke count.
2. The `VimEditor` component intercepts every keystroke, blocks keys not allowed in the exercise, and reports buffer/cursor changes.
3. `checkGoal()` (`src/engine/goalChecker.ts`) runs on every editor update — outcomes are validated, not keystroke sequences, so any valid Vim solution counts.
4. On success you get a rank (S/A/B/C) based on keystrokes vs par, and the attempt is saved.
5. The Progress page shows per-skill proficiency (with daily decay), and suggests what to practice next.

## Project structure

```
src/
├── components/   VimEditor, VimStatusBar, InstructionPanel, FeedbackOverlay
├── engine/       goalChecker, scoring (ranks + proficiency)
├── lessons/      lesson JSON files + types + index
├── storage/      ProgressStorage interface + localStorage implementation
├── store/        Zustand store
├── typing/       typing drills
└── pages/        Home (lesson list), Lesson (the tutor), Typing, Progress
```

## Phones

Touch screens get buttons under the editor for keys a phone keyboard lacks: `Esc`, and any `Ctrl` key the lesson teaches. Android keyboards do not name the key in `keydown`, so `VimEditor` also filters and counts text input.

## Typing tutor

`/typing` has touch-typing drills, from the home row to Vim commands, shell lines and code. `i` starts and `Esc` pauses, as in Vim. A wrong key is counted and the cursor waits for the right one. Only runs with at least 95% accuracy set a best speed.

| Level | Text | Goal | On-screen keyboard |
| --- | --- | --- | --- |
| Beginner | Keyboard rows, short words | 15 WPM | Always |
| Intermediate | Sentences, symbols, Vim commands | 25 WPM | After a wrong key |
| Advanced | Shell, code, patterns, paragraphs | 40 WPM | Never |

A drill is passed by one run that reaches the goal with at least 95% accuracy. All levels are open from the start.

The levels and drills are in `src/typing/drills.json` and the rules in `src/engine/typing.ts`, tested with `npm test` (Node 22.18 or later). The on-screen keyboard shows the US layout.

## Vim Quiz

[Vim Quiz](https://quiz.zayarnaing.com) ([source](https://github.com/ZayYarNaing98/vim-quiz)) is the companion quiz app. Finishing a lesson links to the quiz that covers it, and wrong answers there link back to `/lesson/<slug>`. The links are in `src/quiz.ts`, so add each new lesson to a quiz there, and don't change a lesson's slug without updating `packs.ts` in Vim Quiz.

## Adding a lesson

Create `src/lessons/NN-name.json` following the schema in `src/lessons/types.ts`, then register it in `src/lessons/index.ts`. Verify `goal.cursor` positions by playing the exercise yourself — Vim's normal-mode cursor sits *on* a character.

## Pull requests

`main` only accepts pull requests, and the check "Test, lint and build" (`.github/workflows/ci.yml`) must pass first.

## Deploy

Pushing a `production-*` tag deploys to Cloudflare Workers via GitHub Actions (`.github/workflows/deploy.yml`). The app is served at `https://vim.zayarnaing.com` (a Workers custom domain); the `workers.dev` URL stays on and redirects its pages there.

## Roadmap

- [ ] Drill mode with randomized exercise templates
- [ ] Speed drills with timers
- [ ] Optional backend (accounts, sync) via a second `ProgressStorage` implementation

## License

[MIT](LICENSE)
