// Browser tests for every demo page: add sections up to the limit, check that
// each copy is renumbered and empty, remove them all, then run an accessibility
// check (axe-core, WCAG 2 A and AA).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const LIMIT_LABEL = "You've reached the limit";
const MAX = 5;

const single = { add: "#btnAdd", del: "#btnDel", cls: "clonedInput", prefix: "entry" };
const PAGES = [
  { file: "legacy/es6/demo.html", groups: [single] },
  { file: "legacy/jquery/dynamic-form.html", groups: [single] },
  { file: "legacy/jquery/dynamic-form-bootstrap-3-0.html", groups: [single] },
  { file: "legacy/jquery/dynamic-form-bootstrap-4-0.html", groups: [single] },
  ...[
    "legacy/jquery/dynamic-form-bootstrap-3-3-4-multiple.html",
    "legacy/jquery/dynamic-form-bootstrap-4-0-multiple.html",
  ].map((file) => ({
    file,
    groups: [
      { add: "#btnAdd_1", del: "#btnDel_1", cls: "clonedInput_1", prefix: "entry" },
      { add: "#btnAdd_2", del: "#btnDel_2", cls: "clonedInput_2", prefix: "phone" },
    ],
  })),
];

/** Visible text of a <button>, or the value of an <input type="button">. */
const buttonLabel = (locator) =>
  locator.evaluate((b) => (b instanceof HTMLInputElement ? b.value : b.textContent).trim());

/** Every problem found in sections 2..last of a group, as readable strings. */
function findSectionProblems({ prefix, last }) {
  const problems = [];
  for (let n = 2; n <= last; n++) {
    const section = document.getElementById(prefix + n);
    if (!section) {
      problems.push(`#${prefix}${n} is missing`);
      continue;
    }
    for (const input of section.querySelectorAll("input")) {
      if (input.type === "checkbox" || input.type === "radio") {
        if (input.checked) problems.push(`${input.id} is still checked`);
        if (!input.value) problems.push(`${input.id} lost its value attribute`);
      } else if (input.value) {
        problems.push(`${input.id} was not cleared ("${input.value}")`);
      }
      if (input.name && !input.name.startsWith(`ID${n}_`)) problems.push(`name "${input.name}" was not renumbered`);
    }
    for (const select of section.querySelectorAll("select")) {
      if (select.selectedIndex !== 0) problems.push(`${select.id} was not reset`);
    }
    for (const label of section.querySelectorAll("label[for]")) {
      const target = document.getElementById(label.htmlFor);
      if (!target || !section.contains(target))
        problems.push(`label for="${label.htmlFor}" points outside its section`);
    }
    for (const el of section.querySelectorAll("[aria-labelledby], [aria-describedby]")) {
      const ids = `${el.getAttribute("aria-labelledby") || ""} ${el.getAttribute("aria-describedby") || ""}`;
      for (const id of ids.trim().split(/\s+/)) {
        const target = document.getElementById(id);
        if (!target || !section.contains(target)) problems.push(`aria reference "${id}" is broken`);
      }
    }
    const heading = section.querySelector(".heading-reference");
    if (heading && heading.textContent.trim() !== `Entry #${n}`)
      problems.push(`heading reads "${heading.textContent}"`);
  }
  return problems;
}

for (const motion of ["reduce", "no-preference"]) {
  test.describe(`reduced motion: ${motion}`, () => {
    test.use({ reducedMotion: motion });

    for (const { file, groups } of PAGES) {
      test(file, async ({ page }) => {
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("dialog", (d) => d.accept());
        await page.goto(file);

        for (const g of groups) {
          const add = page.locator(g.add);
          const del = page.locator(g.del);
          const sections = page.locator("." + g.cls);
          const addLabel = await buttonLabel(add);

          await expect(del).toBeDisabled();
          await expect(add).toBeEnabled();

          // Fill every field in section 1, so we can check copies start empty.
          await page.evaluate((id) => {
            const s = document.getElementById(id);
            for (const i of s.querySelectorAll("input")) {
              if (i.type === "checkbox" || i.type === "radio") i.checked = true;
              else if (i.type !== "hidden") i.value = "typed";
            }
            for (const sel of s.querySelectorAll("select")) sel.selectedIndex = 2;
          }, g.prefix + "1");

          for (let n = 2; n <= MAX; n++) {
            await add.click();
            await expect(sections).toHaveCount(n);
            await expect(page.locator(`#${g.prefix}${n}`)).toBeVisible();
            // Focus moves into the new section.
            await expect
              .poll(() => page.evaluate((id) => !!document.activeElement?.closest(`#${id}`), g.prefix + n))
              .toBe(true);
          }

          await expect(add).toBeDisabled();
          expect(await buttonLabel(add)).toBe(LIMIT_LABEL);
          await expect(del).toBeEnabled();
          expect(await page.evaluate(findSectionProblems, { prefix: g.prefix, last: MAX })).toEqual([]);

          // Section 1 keeps what the user typed.
          await expect(
            page.locator(`#${g.prefix}1 input[type=text], #${g.prefix}1 input[type=tel]`).first(),
          ).toHaveValue("typed");

          for (let n = MAX - 1; n >= 1; n--) {
            await del.click();
            await expect(sections).toHaveCount(n);
            await expect(add).toBeEnabled();
            expect(await buttonLabel(add)).toBe(addLabel);
          }
          await expect(del).toBeDisabled();
          // Focus is on a button the user can still use.
          await expect(page.locator(":focus")).toBeEnabled();

          // Leave two copies on the page for the checks below.
          for (let n = 2; n <= 3; n++) {
            await add.click();
            await expect(sections).toHaveCount(n);
          }
        }

        const duplicateIds = await page.evaluate(() => {
          const counts = {};
          for (const el of document.querySelectorAll("[id]")) counts[el.id] = (counts[el.id] || 0) + 1;
          return Object.keys(counts).filter((id) => counts[id] > 1);
        });
        expect(duplicateIds).toEqual([]);

        // Wait for any fade-in to finish so contrast is measured at full opacity.
        await page.waitForFunction(() =>
          [...document.querySelectorAll("[class^=clonedInput]")].every((el) => getComputedStyle(el).opacity === "1"),
        );
        await page.waitForTimeout(motion === "reduce" ? 0 : 1300); // new-section highlight animation
        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
        expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

        expect(errors).toEqual([]);
      });
    }
  });
}
