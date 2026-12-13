// Checks that every local href and src in _site/ points to a file that exists.
// External links (http, https, mailto) and same-page anchors are skipped.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

const ROOT = "_site";
const pages = readdirSync(ROOT, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith(".html"));

const broken = [];
for (const page of pages) {
  const html = readFileSync(join(ROOT, page), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  for (const [, url] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    if (/^(?:[a-z]+:|\/\/|#)/i.test(url)) continue;
    const path = url.split(/[?#]/)[0];
    let target = normalize(path.startsWith("/") ? join(ROOT, path) : join(ROOT, dirname(page), path));
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, "index.html");
    if (!existsSync(target)) broken.push(`${page}: ${url}`);
  }
}

if (broken.length) {
  console.error(`Broken links in ${ROOT}/:\n  ${broken.join("\n  ")}`);
  process.exit(1);
}
console.log(`Checked ${pages.length} pages in ${ROOT}/: no broken local links.`);
