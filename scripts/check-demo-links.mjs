// Checks that every local href and src in the demo pages points to a file
// that exists. Run "npm run build" first, because the 1.0 demos load dist/.
// External links (http, https, mailto) and same-page anchors are skipped.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

const FOLDERS = ["demo", "legacy/es6", "legacy/jquery"];
const pages = FOLDERS.flatMap((folder) =>
  readdirSync(folder, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".html"))
    .map((f) => join(folder, f)),
);

const broken = [];
for (const page of pages) {
  const html = readFileSync(page, "utf8").replace(/<!--[\s\S]*?-->/g, "");
  for (const [, url] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    if (/^(?:[a-z]+:|\/\/|#)/i.test(url)) continue;
    let target = normalize(join(dirname(page), url.split(/[?#]/)[0]));
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, "index.html");
    if (!existsSync(target)) broken.push(`${page}: ${url}`);
  }
}

if (broken.length) {
  console.error(`Broken links in the demo pages:\n  ${broken.join("\n  ")}`);
  process.exit(1);
}
console.log(`Checked ${pages.length} demo pages: no broken local links.`);
