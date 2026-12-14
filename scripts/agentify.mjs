// Post-build step: make the SPA readable to AI agents and no-JS crawlers.
// Generates dist/llms.txt and dist/sitemap.xml from the lesson data, and
// injects JSON-LD plus a static, crawlable snapshot of the Home page into
// dist/index.html (React's createRoot replaces it on mount).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readLessons } from "./lesson-data.ts";
import { modes } from "../src/practice/modes.ts";
import { commands } from "../src/lessons/commands.ts";
import { createHash } from "node:crypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const SITE = "https://vim.zayarnaing.com";

const { lessons, totalExercises } = readLessons(root);
const sessions = Object.entries(modes);
const { levels, drills } = JSON.parse(readFileSync(join(root, "src/typing/drills.json"), "utf8"));

const description = `Learn Vim in your browser with a real editor: ${lessons.length} lessons and ${totalExercises} hands-on exercises with instant feedback, keystroke-efficiency ranks, and progress tracking. Free, no signup, no backend.`;

/* ---------- sitemap.xml ---------- */
const urls = [
  "/",
  "/typing",
  "/progress",
  "/practice",
  "/cheat-sheet",
  ...sessions.map(([mode]) => `/practice/${mode}`),
  ...lessons.map((l) => `/lesson/${l.slug}`),
  ...drills.map((d) => `/typing/${d.slug}`),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join("\n")}
</urlset>
`;
writeFileSync(join(dist, "sitemap.xml"), sitemap);

/* ---------- llms.txt ---------- */
const llms = `# Vim TypeTutor

> ${description}

Vim TypeTutor is a single-page web app (React + CodeMirror 6 with full Vim
emulation). Each exercise drops the user into a real editor with a small task —
move the cursor somewhere, transform the buffer — and validates the outcome,
not the keystroke sequence, so any valid Vim solution counts. Solutions are
ranked S/A/B/C by keystroke count against par. Every lesson ends with a review
session. Progress is stored locally in the browser (no accounts).

## Curriculum (${lessons.length} lessons, ${totalExercises} exercises)

${lessons
  .map(
    (l) =>
      `- [Lesson ${l.order}: ${l.title}](${SITE}/lesson/${l.slug}): ${l.summary} Teaches: ${l.keys.join(", ")}. ${l.exercises.length} exercises.`
  )
  .join("\n")}

## Pages

- [Home](${SITE}/): lesson list with completion status
- [Typing tutor](${SITE}/typing): ${drills.length} touch-typing drills in ${levels.length} levels, from the home row to Vim commands, shell lines and code
- [Practice](${SITE}/practice): daily and adaptive sessions, speed, golf, refactoring and free editing
- [Cheat sheet](${SITE}/cheat-sheet): searchable Vim commands and interactive examples
- [Progress](${SITE}/progress): activity, streaks, proficiency and practice suggestions
- [Vim Quiz](https://quiz.zayarnaing.com): companion app with free public quizzes on these lessons

## Agent interface (all public, read-only, no auth)

- JSON API: [/api/lessons](${SITE}/api/lessons) and /api/lessons/{slug} — spec at [/openapi.json](${SITE}/openapi.json)
- MCP server (streamable HTTP): ${SITE}/mcp — tools \`list_lessons\`, \`get_lesson\`; card at [/.well-known/mcp/server-card.json](${SITE}/.well-known/mcp/server-card.json)
- Markdown negotiation: request any page with \`Accept: text/markdown\`
- Agent skill: [/.well-known/agent-skills/index.json](${SITE}/.well-known/agent-skills/index.json)
- Capability manifest (ARD): [/.well-known/ai-catalog.json](${SITE}/.well-known/ai-catalog.json)

## Source

- [GitHub repository](https://github.com/ZayYarNaing98/vim007)
`;
writeFileSync(join(dist, "llms.txt"), llms);

/* ---------- markdown for content negotiation (Accept: text/markdown) ---------- */
mkdirSync(join(dist, "md/lesson"), { recursive: true });
writeFileSync(join(dist, "md/index.md"), llms);
writeFileSync(
  join(dist, "md/progress.md"),
  `# Vim TypeTutor — Progress\n\nProgress is stored locally in the visitor's browser (localStorage); there is no server-side account. The Progress page shows activity, streaks, skill proficiency and a link to Smart Practice.\n\n[Open the app](${SITE}/progress)\n`
);
mkdirSync(join(dist, "md/practice"), { recursive: true });
const practiceLinks = sessions.map(([mode, { title, description }]) => {
  const url = `${SITE}/practice/${mode}`;
  writeFileSync(join(dist, "md/practice", `${mode}.md`),
    `# ${title}\n\n${description}\n\n[Start practice](${url})\n`);
  return `- [${title}](${url}) — ${description}`;
});
writeFileSync(join(dist, "md/practice.md"), `# Practice\n\n${practiceLinks.join("\n")}\n`);
const examples = commands.map(([keys, description, id]) => {
  const lesson = lessons.find((l) => l.exercises.some((e) => e.id === id));
  return `- \`\` ${keys} \`\` — ${description}. [Try](${SITE}/lesson/${lesson.slug}?exercise=${id})`;
});
writeFileSync(join(dist, "md/cheat-sheet.md"), `# Vim cheat sheet\n\n${examples.join("\n")}\n`);
mkdirSync(join(dist, "md/typing"), { recursive: true });
writeFileSync(
  join(dist, "md/typing.md"),
  `# Vim TypeTutor — Typing tutor\n\nTouch-typing drills that measure words per minute and accuracy. Press i to type and Esc to pause, as in Vim.\n\nTo pass a drill, reach its level's speed with at least 95% accuracy.\n\n${levels
    .map(
      (l, i) =>
        `## Level ${i + 1}: ${l.title} (${l.goalWpm} WPM)\n\n${l.summary}\n\n${drills
          .filter((d) => d.level === l.id)
          .map((d) => `- [${d.title}](${SITE}/typing/${d.slug}): ${d.summary}`)
          .join("\n")}`
    )
    .join("\n\n")}\n`
);
for (const d of drills) {
  writeFileSync(
    join(dist, "md/typing", `${d.slug}.md`),
    `# Typing drill: ${d.title}\n\n> ${d.summary}\n\nLevel: ${levels.find((l) => l.id === d.level).title}. Each run picks ${d.count} of these at random:\n\n\`\`\`text\n${d.items.join("\n")}\n\`\`\`\n\n[Type this drill](${SITE}/typing/${d.slug})\n`
  );
}
for (const l of lessons) {
  const core = l.exercises.filter((e) => !e.practice);
  const practice = l.exercises.filter((e) => e.practice);
  const md = `# Lesson ${l.order}: ${l.title}

> ${l.summary}

${l.intro}

Teaches: ${l.keys.map((k) => `\`${k}\``).join(", ")} · Category: ${l.category}

## Exercises (${core.length})

${core.map((e, i) => `${i + 1}. ${e.instruction} (par: ${e.parKeystrokes} keystrokes)`).join("\n")}

## Practice session (${practice.length})

${practice.map((e, i) => `${i + 1}. ${e.instruction} (par: ${e.parKeystrokes} keystrokes)`).join("\n")}

[Do this lesson interactively](${SITE}/lesson/${l.slug})
`;
  writeFileSync(join(dist, "md/lesson", `${l.slug}.md`), md);
}

/* ---------- read-only JSON API (served via worker at /api/...) ---------- */
mkdirSync(join(dist, "api/lessons"), { recursive: true });
const lessonIndex = lessons.map((l) => ({
  slug: l.slug,
  title: l.title,
  order: l.order,
  category: l.category,
  summary: l.summary,
  keys: l.keys,
  coreExercises: l.exercises.filter((e) => !e.practice).length,
  practiceExercises: l.exercises.filter((e) => e.practice).length,
  url: `${SITE}/lesson/${l.slug}`,
  api: `${SITE}/api/lessons/${l.slug}`,
}));
writeFileSync(
  join(dist, "api/lessons.json"),
  JSON.stringify({ total: lessons.length, totalExercises, lessons: lessonIndex }, null, 2)
);
for (const l of lessons) {
  writeFileSync(
    join(dist, "api/lessons", `${l.slug}.json`),
    JSON.stringify({ ...l, url: `${SITE}/lesson/${l.slug}` }, null, 2)
  );
}

/* ---------- openapi.json ---------- */
const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Vim TypeTutor API",
    version: "1.0.0",
    description:
      "Read-only access to the Vim TypeTutor curriculum. No authentication required.",
  },
  servers: [{ url: SITE }],
  paths: {
    "/api/lessons": {
      get: {
        operationId: "listLessons",
        summary: "List all lessons",
        responses: {
          200: {
            description: "Lesson index with slugs, titles, categories, and exercise counts",
            content: { "application/json": {} },
          },
        },
      },
    },
    "/api/lessons/{slug}": {
      get: {
        operationId: "getLesson",
        summary: "Get one lesson including all exercises",
        parameters: [
          { name: "slug", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          200: { description: "Full lesson", content: { "application/json": {} } },
          404: { description: "Unknown slug" },
        },
      },
    },
  },
};
writeFileSync(join(dist, "openapi.json"), JSON.stringify(openapi, null, 2));

/* ---------- auth.md (honest: everything is public) ---------- */
writeFileSync(
  join(dist, "auth.md"),
  `# Auth.md

## Vim TypeTutor — Agent Access

No authentication or registration is required. Every endpoint on this site is
public and read-only:

- \`GET /api/lessons\` and \`GET /api/lessons/{slug}\` — JSON curriculum API (see [/openapi.json](${SITE}/openapi.json))
- \`POST /mcp\` — MCP server (streamable HTTP, tools: \`list_lessons\`, \`get_lesson\`)
- Any page with \`Accept: text/markdown\` — Markdown rendition

There are no protected resources, no tokens, and no rate keys. User progress
lives only in the visitor's own browser (localStorage) and is not accessible
server-side.

## Agent registration

- **Audience:** any AI agent or client. No allow-list.
- **Registration:** not required. There is no registration or provisioning
  endpoint, because there is nothing to register for.
- **Supported methods:** anonymous only. Send requests without credentials.
- **Credentials:** none. Do not send an \`Authorization\` header; no API keys,
  OAuth tokens or client IDs are issued or checked.
- **OAuth metadata:** none is published (no \`/.well-known/oauth-protected-resource\`
  or \`/.well-known/oauth-authorization-server\`), since no resource is protected.

## Discovery

- Capability manifest (ARD): [/.well-known/ai-catalog.json](${SITE}/.well-known/ai-catalog.json)
- MCP server card: [/.well-known/mcp/server-card.json](${SITE}/.well-known/mcp/server-card.json)
- API catalog: [/.well-known/api-catalog](${SITE}/.well-known/api-catalog)
`
);

/* ---------- .well-known: api-catalog, MCP server card, agent skills ---------- */
mkdirSync(join(dist, ".well-known/mcp"), { recursive: true });
mkdirSync(join(dist, ".well-known/agent-skills/vim-typetutor"), { recursive: true });

writeFileSync(
  join(dist, ".well-known/api-catalog.json"),
  JSON.stringify(
    {
      linkset: [
        {
          anchor: `${SITE}/api/lessons`,
          "service-desc": [{ href: `${SITE}/openapi.json`, type: "application/json" }],
          "service-doc": [{ href: `${SITE}/llms.txt`, type: "text/markdown" }],
          status: [{ href: `${SITE}/api/lessons` }],
        },
      ],
    },
    null,
    2
  )
);

writeFileSync(
  join(dist, ".well-known/mcp/server-card.json"),
  JSON.stringify(
    {
      serverInfo: {
        name: "vim007",
        title: "Vim TypeTutor",
        version: "1.0.0",
        description:
          "Read-only MCP server exposing the Vim TypeTutor curriculum: list lessons and fetch full exercise details.",
      },
      protocolVersion: "2025-06-18",
      transport: { type: "streamable-http", url: `${SITE}/mcp` },
      capabilities: { tools: { listChanged: false } },
      authentication: { required: false },
    },
    null,
    2
  )
);

const skillMd = `---
name: vim-typetutor
description: Query the Vim TypeTutor curriculum (${lessons.length} Vim lessons, ${totalExercises} exercises) via its JSON API, MCP server, or Markdown content negotiation.
---

# Using Vim TypeTutor as an agent

Vim TypeTutor (${SITE}) is a free browser-based Vim trainer. All access is
public and read-only; no authentication.

## JSON API

- \`GET ${SITE}/api/lessons\` — lesson index (slug, title, category, summary, keys, exercise counts)
- \`GET ${SITE}/api/lessons/{slug}\` — full lesson: intro plus every exercise's instruction, initial code, goal state, and par keystroke count
- Spec: \`${SITE}/openapi.json\`

## MCP server

Streamable-HTTP MCP endpoint at \`${SITE}/mcp\` with tools \`list_lessons\` and
\`get_lesson\`. Server card: \`${SITE}/.well-known/mcp/server-card.json\`.

## Markdown content negotiation

Request any page (\`/\`, \`/progress\`, \`/lesson/{slug}\`, \`/typing\`, \`/typing/{slug}\`) with
\`Accept: text/markdown\` to receive a Markdown rendition instead of the HTML
SPA. A site overview also lives at \`${SITE}/llms.txt\`.

## Notes

- Exercise goals describe outcomes (buffer/cursor/mode), not keystroke sequences.
- User progress is stored only in the visitor's browser; there is no server-side state to query.
`;
writeFileSync(join(dist, ".well-known/agent-skills/vim-typetutor/SKILL.md"), skillMd);

writeFileSync(
  join(dist, ".well-known/agent-skills/index.json"),
  JSON.stringify(
    {
      $schema: "https://agentskills.io/schemas/index/v0.2.0.json",
      version: "0.2.0",
      skills: [
        {
          name: "vim-typetutor",
          type: "skill",
          description:
            `Query the Vim TypeTutor curriculum (${lessons.length} Vim lessons, ${totalExercises} exercises) via its JSON API, MCP server, or Markdown content negotiation.`,
          url: `${SITE}/.well-known/agent-skills/vim-typetutor/SKILL.md`,
          sha256: createHash("sha256").update(skillMd).digest("hex"),
        },
      ],
    },
    null,
    2
  )
);

/* ---------- ARD capability manifest (/.well-known/ai-catalog.json) ---------- */
// Agentic Resource Discovery: one entry per agent-facing capability. CORS and
// the JSON content type are set in public/_headers.
const HOST = new URL(SITE).hostname;
writeFileSync(
  join(dist, ".well-known/ai-catalog.json"),
  JSON.stringify(
    {
      specVersion: "1.0",
      host: {
        displayName: "Vim TypeTutor",
        identifier: `did:web:${HOST}`,
        url: SITE,
      },
      entries: [
        {
          identifier: `urn:air:${HOST}:mcp:vim-typetutor`,
          displayName: "Vim TypeTutor MCP server",
          description:
            "Read-only MCP server (streamable HTTP) with tools list_lessons and get_lesson. No authentication.",
          type: "application/mcp-server-card+json",
          url: `${SITE}/.well-known/mcp/server-card.json`,
          representativeQueries: [
            "List the Vim lessons for beginners",
            "Get the exercises for the Vim visual block lesson",
            "Which Vim lesson teaches text objects like ci\"?",
          ],
        },
        {
          identifier: `urn:air:${HOST}:api:lessons`,
          displayName: "Vim TypeTutor lessons API",
          description: `Public read-only JSON API for ${lessons.length} Vim lessons and ${totalExercises} exercises.`,
          type: "application/vnd.oai.openapi+json",
          url: `${SITE}/openapi.json`,
          representativeQueries: [
            "Fetch a Vim lesson curriculum as JSON",
            "Get the goal state and par keystrokes for a Vim exercise",
            "List all Vim lesson slugs and categories",
          ],
        },
        {
          identifier: `urn:air:${HOST}:skill:vim-typetutor`,
          displayName: "Vim TypeTutor agent skill",
          description: "How an agent can query the curriculum via the JSON API, MCP server or Markdown pages.",
          type: "text/markdown",
          url: `${SITE}/.well-known/agent-skills/vim-typetutor/SKILL.md`,
          representativeQueries: [
            "How do I use the Vim TypeTutor API as an agent?",
            "Learn Vim motions with interactive exercises",
          ],
        },
      ],
    },
    null,
    2
  )
);

/* ---------- index.html: JSON-LD + static snapshot ---------- */
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Vim TypeTutor",
  url: SITE,
  description,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  hasPart: lessons.map((l) => ({
    "@type": "LearningResource",
    name: `Lesson ${l.order}: ${l.title}`,
    url: `${SITE}/lesson/${l.slug}`,
    description: l.summary,
  })),
};

const staticHome = `<div class="page static-snapshot">
      <div class="hero">
        <p class="hero-eyebrow">Learn by doing</p>
        <h1>Master Vim, one motion at a time</h1>
        <p class="hero-sub">A real editor, real keybindings, instant feedback. Pick a lesson and build the muscle memory that makes editing feel effortless. ${lessons.length} lessons, ${totalExercises} exercises, free and no signup.</p>
      </div>
      <ul>
${lessons
  .map(
    (l) =>
      `        <li><a href="/lesson/${l.slug}">Lesson ${l.order}: ${esc(l.title)}</a> — ${esc(l.summary)} (${esc(l.keys.join(" "))})</li>`
  )
  .join("\n")}
      </ul>
      <p><a href="/practice">Practice</a> · <a href="/cheat-sheet">Cheat sheet</a> · <a href="/typing">Typing tutor</a> · <a href="/progress">Your progress</a> · <a href="https://github.com/ZayYarNaing98/vim007">Source on GitHub</a></p>
    </div>`;

const indexPath = join(dist, "index.html");
let html = readFileSync(indexPath, "utf8");
html = html.replace(
  "</head>",
  `  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n  </head>`
);
const marker = '<div id="root"></div>';
if (!html.includes(marker)) throw new Error("agentify: #root marker not found in dist/index.html");
html = html.replace(marker, `<div id="root">${staticHome}</div>`);
writeFileSync(indexPath, html);

console.log(
  `agentify: sitemap.xml (${urls.length} urls), llms.txt, ${urls.length} markdown pages, JSON-LD + static home injected`
);
