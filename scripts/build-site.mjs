// Builds the GitHub Pages site in _site/ from the repo, keeping the same
// folder layout so the pages' relative links (../css, ../dist) still work.
// Run "npm run build" first; dist/ must exist.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const OUT = "_site";
const COPY = [
  "demo",
  "dist",
  "css",
  "ES6-JavaScript/demo.html",
  "ES6-JavaScript/index.js",
  "jQuery/js",
  "jQuery/dynamic-form.html",
  "jQuery/dynamic-form-bootstrap-3-0.html",
  "jQuery/dynamic-form-bootstrap-4-0.html",
  "jQuery/dynamic-form-bootstrap-3-3-4-multiple.html",
  "jQuery/dynamic-form-bootstrap-4-0-multiple.html",
];

if (!existsSync("dist/clone-form.iife.min.js")) {
  console.error("dist/ is missing. Run `npm run build` first.");
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const path of COPY) cpSync(path, `${OUT}/${path}`, { recursive: true });

// The site's front page sends visitors to the demo.
writeFileSync(
  `${OUT}/index.html`,
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>clone-form demos</title>
    <meta http-equiv="refresh" content="0; url=demo/" />
    <link rel="canonical" href="demo/" />
  </head>
  <body>
    <p><a href="demo/">Go to the clone-form demos</a>.</p>
  </body>
</html>
`,
);
// Serve files as they are; GitHub Pages would otherwise run Jekyll on them.
writeFileSync(`${OUT}/.nojekyll`, "");

console.log(`Built ${OUT}/ (${COPY.length} paths copied).`);
