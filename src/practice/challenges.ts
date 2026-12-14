import type { Exercise } from "../lessons/types";

export type Challenge = Exercise & { title: string };

function challenge(
  id: string, title: string, instruction: string, initialCode: string,
  target: string, parKeystrokes: number, hint: string, line = 0, ch = 0
): Challenge {
  return {
    id, title, instruction, initialCode, initialCursor: { line, ch },
    goal: { buffer: target, mode: "normal" }, type: "edit", parKeystrokes, hints: [hint],
  };
}

export const golf = [
  challenge("golf-swap", "Two crossed letters", "Correct the spelling of `return`.",
    "retrun total;", "return total;", 2, "Delete the misplaced letter and put it after the next one.", 0, 3),
  challenge("golf-cut", "Cut the noise", "Keep only the first and last steps.",
    "read();\ntrace();\ndebug();\nlog();\nwrite();", "read();\nwrite();", 3,
    "Give a count to `dd`.", 1),
  challenge("golf-join", "Broken address", "Repair the split address without adding any spaces.",
    "https://\nexample.org\n/docs", "https://example.org/docs", 3,
    "Try `gJ` with a count that includes the current line."),
  challenge("golf-empty", "No arguments", "Remove both arguments, keeping the parentheses.",
    "refresh(cache, true);", "refresh();", 3, "Use a text object inside the parentheses.", 0, 8),
  challenge("golf-order", "Out of order", "Run setup before rendering. Keep the cleanup step.",
    "render();\nsetup();\ncleanup();", "setup();\nrender();\ncleanup();", 3,
    "Cut the first line, then paste it below the second."),
  challenge("golf-dedupe", "Unique tags", "Sort the tags and remove repeats.",
    "vim\neditor\ncode\nvim\ncode", "code\neditor\nvim", 8,
    "The `u` flag makes `:sort` keep only unique lines."),
];

export const refactor = [
  challenge("refactor-rename", "Rename a parameter", "Rename `qty` to `units` in the function signature and calculation.",
    "function cost(qty, price) {\n  return qty * price;\n}",
    "function cost(units, price) {\n  return units * price;\n}", 16,
    "A single `:%s/qty/units/g` substitution can update the whole buffer."),
  challenge("refactor-debug", "Remove debug logs", "Remove the console calls while preserving the fetch and return statements.",
    "async function load(id) {\n  console.log(id);\n  const user = await getUser(id);\n  console.log(user);\n  return user;\n}",
    "async function load(id) {\n  const user = await getUser(id);\n  return user;\n}", 13,
    "Use `:g/console/d` to remove matching lines."),
  challenge("refactor-guard", "Move a guard clause", "Move the empty-input check above the call to `trim`.",
    "function label(name) {\n  const text = name.trim();\n  if (!name) return 'Guest';\n  return text;\n}",
    "function label(name) {\n  if (!name) return 'Guest';\n  const text = name.trim();\n  return text;\n}", 3,
    "Use `dd` and `p` to switch the two lines.", 1),
  challenge("refactor-config", "Update an endpoint", "Change only the endpoint string to `/v2/items`. Keep the method and headers intact.",
    "request('/v1/items', {\n  method: 'GET',\n  headers,\n});",
    "request('/v2/items', {\n  method: 'GET',\n  headers,\n});", 4,
    "Find the digit with `f1`, then replace just that character."),
  challenge("refactor-imports", "Organize imports", "Alphabetize the import block. Leave the header and application code in place.",
    "// Dashboard\nimport Table from './Table';\nimport Avatar from './Avatar';\nimport Filter from './Filter';\n\nrender();",
    "// Dashboard\nimport Avatar from './Avatar';\nimport Filter from './Filter';\nimport Table from './Table';\n\nrender();", 9,
    "Give `:sort` a line range, starting on line 2."),
  challenge("refactor-const", "Modernize declarations", "Convert the three immutable declarations from `var` to `const` without touching the comment.",
    "// Replace var only in declarations\nvar host = 'localhost';\nvar port = 3000;\nvar url = host + ':' + port;",
    "// Replace var only in declarations\nconst host = 'localhost';\nconst port = 3000;\nconst url = host + ':' + port;", 17,
    "Anchor the substitution to the start of a line with `^var`."),
];
