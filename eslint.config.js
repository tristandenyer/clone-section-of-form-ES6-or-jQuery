import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";

export default [
  {
    ignores: [
      "node_modules/",
      "test-results/",
      "playwright-report/",
      "coverage/",
      "clone-demo-rollup-js/",
      "**/*.min.js",
    ],
  },
  js.configs.recommended,
  {
    // Scripts that run in the browser as classic <script> files.
    files: ["ES6-JavaScript/**/*.js", "jQuery/js/**/*.js"],
    languageOptions: {
      sourceType: "script",
      globals: { ...globals.browser },
    },
  },
  {
    files: ["jQuery/js/**/*.js"],
    languageOptions: {
      ecmaVersion: 5,
      globals: { ...globals.jquery },
    },
  },
  {
    // Tooling and tests run in Node as ES modules.
    files: ["*.js", "tests/**/*.{js,mjs}"],
    languageOptions: {
      sourceType: "module",
      globals: { ...globals.node, ...globals.browser },
    },
  },
  prettier,
];
