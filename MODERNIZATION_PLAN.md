# Modernization plan: clone-section-of-form

Status: Phase 1 merged (PR #26), Phase 2 merged (PR #27), Phase 3 merged (PR #28), Phase 4 merged (PR #29), Phase 5 merged (PR #30), 1.0.0 published, launch hardening done, 2026-12-13. Before this work, the last code change was 2019-09-29.

## 1. What the repo is today

A copy-and-edit script that lets a user add and remove repeated sections of a form
(for example "add another person"). Each new section gets fresh, empty fields with
unique `id`, `name` and label `for` values, so labels stay connected to their inputs.

Three parts:

| Folder                  | What it is                                                                 | State                                              |
| ----------------------- | -------------------------------------------------------------------------- | -------------------------------------------------- |
| `jQuery/`               | Original script (2013), 5 demo pages for Bootstrap 3.0, 3.3.4, 4.0         | Works, but every field is hard-coded by class name |
| `ES6-JavaScript/`       | Plain JS port, published to npm as `@tristandenyer/clone-form@0.1.4-alpha` | Alpha, has bugs listed below                       |
| `clone-demo-rollup-js/` | Rollup 1 starter that imports the npm package                              | Build tools from 2019, no lockfile                 |

Core limit of the design: the script only works with the demo form. Every field
(title, first name, last name, checkboxes 0–2, radio, email) is named in the code.
To use it on your own form you must rewrite the script. The npm package exports
nothing; importing it runs code immediately against fixed IDs (`btnAdd`, `btnDel`,
`entry1`) and throws `TypeError: null` if those elements are not on the page yet.

## 2. Bugs found

ES6 version (`ES6-JavaScript/index.js`):

1. All radio buttons in a cloned section get the same `id` (`ID2_radioitem`). Duplicate IDs; the "Yes"/"No" labels point at the wrong input. (`index.js:104-112`)
2. Checkbox labels (`.checkboxitem-0` etc.) are not updated, so clicking "Apple" in section 2 toggles the checkbox in section 1. (`index.js:80-95`)
3. The Twitter field is not updated: the clone keeps `id="twitter_handle"` (duplicate ID) and keeps the typed value.
4. ~~The `<select>` keeps the value chosen in the section it was copied from.~~ Not a real bug: browser test showed Chrome resets it. The new code resets it anyway.
5. "You've reached the limit" never shows: the buttons are `<button>` elements, and `setAttribute("value")` does not change a button's text. Same bug in the jQuery version (`.prop("value")`).
6. Each clone copies the previous section, not the original, so any bug above compounds.
7. Max of 5 sections and all IDs are hard-coded.

Demo markup (all demo pages):

8. `<h2>…</h1>` mismatched tag; `name` attribute on `<h2>` (not valid HTML).
9. Checkbox and radio groups use a `<label for>` that points at no element. They should be a `<fieldset>` with a `<legend>`.
10. `<legend>` is used outside a `<fieldset>`.
11. Adding or removing a section is not announced to screen readers, and focus is not moved to the removed section's neighbor.
12. ES6 demo page loads jQuery even though it does not use it, plus a `document.write` fallback.

## 3. Security problems

| Item                                                 | Where                   | Known issues                                                                         |
| ---------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------ |
| jQuery 1.11.2 (bundled file + Google CDN)            | `jQuery/js/`, 3 pages   | CVE-2015-9251, CVE-2019-11358, CVE-2020-11022, CVE-2020-11023 (cross-site scripting) |
| jQuery 3.2.1 (CDN)                                   | 3 pages                 | CVE-2019-11358, CVE-2020-11022, CVE-2020-11023                                       |
| Bootstrap 3.3.4 JS                                   | 2 pages                 | CVE-2018-14040/14041/14042, CVE-2019-8331 (cross-site scripting)                     |
| Bootstrap 4.0.0-beta.3 / 4.0.0 JS                    | 3 pages                 | CVE-2018-14041/14042, CVE-2019-8331                                                  |
| Rollup 1, `rollup-plugin-*` (deprecated), `serve` 11 | `clone-demo-rollup-js/` | Unmaintained; transitive advisories. No lockfile, so installs are not reproducible   |
| `http://` links, `document.write` script loading     | demo pages              | Mixed content; `document.write` is blocked in some browsers                          |

The script itself does not insert user input as HTML, so the script has no
cross-site scripting problem of its own. The risk is the old libraries the demos load.

## 4. Target: what "useful today" means

One small, dependency-free library that works on **any** form with no code changes:

```html
<div data-clone-group data-clone-max="5">
  <fieldset data-clone-item>
    <legend>Person <span data-clone-index></span></legend>
    <label for="first_name">First name</label>
    <input id="first_name" name="people[0][first_name]" />
    <button type="button" data-clone-remove>Remove</button>
  </fieldset>
  <button type="button" data-clone-add>Add person</button>
</div>
```

```js
import { cloneGroup } from "@tristandenyer/clone-form";
const group = cloneGroup(el, { max: 5, onAdd, onRemove });
```

Behavior:

- Copies from a clean template (the first section, captured at startup, or a `<template>` element), never from the last section.
- Rewrites every `id`, `for`, `name`, `aria-describedby`, `aria-labelledby`, `aria-controls` in the section automatically. No per-field code.
- `name` uses array format (`people[1][first_name]`), which PHP, Rails, Django, Express and `FormData` all read as a list.
- Re-numbers sections after a removal, so there are no gaps.
- Remove any section, not only the last. Confirmation is optional (`confirmRemove` callback), not a `confirm()` popup by default.
- Moves focus to the new section on add; to the next section on remove. Announces changes in an `aria-live` region.
- Clears all field types: text, email, select (single and multiple), checkbox, radio, textarea, file, date.
- Fires `clone:add` / `clone:remove` DOM events; exposes `add()`, `remove(i)`, `destroy()`.
- Works without a framework. Ships ESM, a `<script>` build (IIFE), and TypeScript types.

## 5. Plan, in order

Each phase ends with something that works. Times assume one person.

### Phase 1 — Fix and make safe — DONE (PR #26)

1. Bugs 1–3, 5, 6 fixed in the ES6 script and both jQuery scripts. All three now renumber every `id`/`for`/`name`/`aria-*` in a copied section, so no per-field code is needed.
2. Demo pages: jQuery 4.1.0 with `integrity` hash; jQuery 1.11.2 file and `document.write` fallback deleted; Bootstrap JS removed (never used); Bootstrap CSS 3.4.1 / 4.6.2. Bootstrap 5.3 moves to Phase 4 because it needs new markup.
3. Markup bugs 8–10 fixed, plus duplicate `id`s, missing `lang`, and color contrast. Dead links point to web.archive.org.
4. Browser test (Playwright + axe-core, kept outside the repo for now) passes on all 6 pages, with and without animation. Phase 2 moves it into the repo.
5. Still to do by you: `npm publish` from `ES6-JavaScript/` for `0.1.5-alpha`.

Not fixed in Phase 1: `clone-demo-rollup-js/` still uses Rollup 1 and plugins that are no longer maintained. Phase 4 deletes the folder.

Dead links found on tristandenyer.com (all return 404): the blog post about this script, `/demos/dynamic-form-*.html`, and `/contact/`.

### Phase 2 — Tooling — DONE (PR #27)

1. Root `package.json` (private, tools only), lockfile, `.nvmrc` (Node 26; Node 22.13+ supported). No npm workspaces: the only published package is `ES6-JavaScript/`, and the Rollup demo is deleted in Phase 4.
2. ESLint 10 flat config, Prettier 3, TypeScript 7 type-checking `ES6-JavaScript/index.js` from JSDoc comments. The jQuery scripts are linted but not type-checked (maintenance only).
3. Vitest + jsdom: 16 unit tests for the ES6 script. Playwright + axe-core: every demo page in Chrome, Firefox and WebKit, with and without reduced motion (36 tests).
4. GitHub Actions: lint, format, types and unit tests on Node 22 and 26; browser tests on Node 26. Dependabot for npm and GitHub Actions, weekly.

Moved to Phase 3: tsup build (ESM + IIFE + `.d.ts`). There is no `src/` to build until the 1.0 rewrite.

### Phase 3 — New library, `v1.0.0` — DONE (PR #28, not released)

1. Write `src/` (TypeScript) per the design below, test first.
2. Accessibility test: every label still points at exactly one input after add, remove, add.
3. The repo root becomes the published package `@tristandenyer/clone-form` 1.0.0: ESM build, `<script>` build that sets up groups by itself, type definitions. `ES6-JavaScript/` stays as the 0.x script.
4. Release workflow: publish from GitHub Actions with npm provenance when a GitHub release is created.

Result: `src/index.ts` (about 2 KB compressed), 36 unit tests, 18 browser tests on `demo/index.html` in 3 browsers, release workflow. Found and fixed during testing: a new item briefly shared radio names with item 1, which unchecked item 1's radio; Safari left focus nowhere after a mouse click on Remove. Not done: nested groups.

Tooling notes: TypeScript is pinned to 6.0, because TypeScript 7 (the Go rewrite) has no JavaScript API, and `typescript-eslint` needs one. Type files are built with `tsc`, JavaScript with tsup 9.

#### 1.0 design

Markup (no ids or classes required):

| Attribute                       | On                  | Meaning                                                                                    |
| ------------------------------- | ------------------- | ------------------------------------------------------------------------------------------ |
| `data-clone-group`              | container           | One repeating group. Optional `data-clone-min`, `data-clone-max`, `data-clone-label`.      |
| `data-clone-item`               | each item           | One repeated section.                                                                      |
| `template[data-clone-template]` | optional            | Source for new items. Without it, the first item is copied as it was when the page loaded. |
| `data-clone-add`                | button in the group | Adds an item. Disabled at `max`.                                                           |
| `data-clone-remove`             | button in an item   | Removes that item (any item, not only the last). Disabled at `min`.                        |
| `data-clone-index`              | element in an item  | Its text becomes the item's number (1, 2, 3…).                                             |

Renumbering, for item number _n_ (1-based), recomputed for every item after each add or remove:

- `id` and attributes that point to ids inside the item (`for`, `list`, `aria-describedby`, `aria-labelledby`, `aria-controls` and the other `aria-*` id references): item 1 keeps the original; item _n_ gets `-n` added (`first_name`, `first_name-2`). References to ids outside the item are left alone.
- `name`: if it contains an index like `[0]`, the first one becomes `[n-1]` (`people[0][first_name]` → `people[1][first_name]`). Otherwise the same `-n` rule as ids.
- A `rename(value, index, attribute)` option replaces both rules.

New items start with the page's default values (`value`, `checked` and `selected` attributes), not empty strings, so an author-set default such as a country is kept.

JavaScript API:

```js
import { cloneGroup, autoInit } from "@tristandenyer/clone-form";
const group = cloneGroup(element, { min, max, label, confirmRemove, messages, rename, focus });
group.add();
await group.remove(itemOrIndex);
group.items;
group.destroy();
element.addEventListener("clone:add", (e) => e.detail.item); // also "clone:remove"
autoInit(); // sets up every [data-clone-group] on the page
```

The `<script>` build calls `autoInit()` when the page loads and exposes `window.CloneForm`. Importing the ESM build has no side effects.

Accessibility: focus moves to the first field of a new item; after a removal, to the next item (or the previous one, or the add button). A polite live region announces "Added person 3", "Removed person 2" and "Maximum of 5 reached".

### Phase 4 — Demos and docs — DONE (PR #29)

1. No GitHub Pages site: decided against it. The demos run locally with `npm run serve`. `scripts/check-demo-links.mjs` checks every local link in the demo pages, in CI and in `npm run check`.
2. Pages: `demo/index.html` (two groups, `data-` attributes), `demo/bootstrap.html` (Bootstrap 5.3), `demo/api.html` (`cloneGroup()` with a `<dialog>` confirmation, custom messages, event log). The 0.x and jQuery demos are linked as older versions. Each page has browser tests with an accessibility check.
3. `clone-demo-rollup-js/` deleted. The README covers bundler use (`import { autoInit }`).
4. Found while building the API demo: `cloneGroup()` failed on an element without `data-clone-group`. Fixed, with a unit test.

### Phase 5 — Older versions — DONE

1. `jQuery/` moved to `legacy/jquery/` and `ES6-JavaScript/` to `legacy/es6/`, with their demos, tests and docs updated. Both get bug and security fixes only.
2. A short README stays at each old path and points to the new one, because GitHub does not redirect moved folders and older pages link to them.

### Phase 6 — Release 1.0.0 — DONE (published 2026-12-13, with provenance)

Decided: release as `1.0.0` (not a pre-release). Do not publish `0.1.5-alpha`: npm ranges such as `^0.1.4-alpha` never match a pre-release with a different patch number, so nobody would receive it.

1. You, on npmjs.com: package `@tristandenyer/clone-form` → Settings → Trusted publishing → GitHub Actions. Owner `tristandenyer`, repository `clone-section-of-form-ES6-or-jQuery`, workflow `release.yml`.
2. You, on GitHub: publish a release with tag `v1.0.0`. The release workflow checks the tag against `package.json`, runs every test, and publishes with provenance.
3. Claude: confirm `latest` is `1.0.0`, the provenance badge shows on npmjs.com, a clean project can install and import it, and the jsDelivr link in the README serves the file.
4. You (needs your npm login): `npm deprecate @tristandenyer/clone-form@"<1.0.0" "Use 1.0. Migration guide: https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery#migrating-from-0x"`.

### Phase 7 — Launch hardening — DONE

1. GitHub Actions pinned to commit hashes (Dependabot updates them); `persist-credentials: false` on checkout; the release workflow installs an exact npm version.
2. `SECURITY.md` and GitHub private vulnerability reporting.
3. Rulesets: `master` needs a pull request and the 3 CI checks, and cannot be force-pushed or deleted. Tags matching `v*` (which trigger an npm publish) can only be created, moved or deleted by a repo admin.
4. Repo description, website and topics updated. Old branch `vanilla-js-version` deleted (its commits were all in `master`; last commit `6f40b73`).
5. Still to do by you: `npm deprecate` for 0.x (needs your npm login).

## 6. Decisions made

1. Keep the npm name `@tristandenyer/clone-form`.
2. Keep the jQuery version, in maintenance mode (now in `legacy/jquery/`).
3. Keep the GitHub repo name.
4. Do not publish `0.1.5-alpha` (first planned, then dropped; see Phase 6). Deprecate 0.x after 1.0 is out.
5. No GitHub Pages site; the demos run locally.
6. Release as `1.0.0`, not a pre-release.
