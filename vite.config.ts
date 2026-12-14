import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readLessons } from "./scripts/lesson-data.ts";

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        // Keep the core editor cacheable separately from lessons and Vim bindings.
        codeSplitting: {
          groups: [{ name: "editor-core", test: /node_modules[\\/]@codemirror[\\/](state|view)[\\/]/ }],
        },
      },
    },
  },
  plugins: [
    react(),
    {
      name: "curriculum-metadata",
      transformIndexHtml(html) {
        const { lessons, totalExercises } = readLessons(process.cwd());
        return html.replaceAll("__LESSONS__", String(lessons.length))
          .replaceAll("__EXERCISES__", String(totalExercises));
      },
    },
  ],
});
