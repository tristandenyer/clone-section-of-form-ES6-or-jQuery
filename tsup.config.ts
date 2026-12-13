import { defineConfig } from "tsup";

export default defineConfig([
  {
    // For bundlers and <script type="module">: no side effects on import.
    entry: { "clone-form": "src/index.ts" },
    format: ["esm"],
    target: "es2020",
    sourcemap: true,
  },
  {
    // For a plain <script> tag: sets window.CloneForm and sets up groups on load.
    entry: { "clone-form.iife": "src/browser.ts" },
    format: ["iife"],
    target: "es2020",
    sourcemap: true,
    outExtension: () => ({ js: ".js" }),
  },
  {
    entry: { "clone-form.iife.min": "src/browser.ts" },
    format: ["iife"],
    target: "es2020",
    minify: true,
    sourcemap: true,
    outExtension: () => ({ js: ".js" }),
  },
]);
