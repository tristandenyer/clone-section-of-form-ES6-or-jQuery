// Browser tests for the 1.0 library, using demo/index.html (built from dist/).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const people = (page) => page.locator("[data-clone-group][data-clone-label=person] > [data-clone-item]");
const phones = (page) => page.locator("[data-clone-group][data-clone-label='phone number'] > [data-clone-item]");
const status = (page, label) => page.locator(`[data-clone-group][data-clone-label='${label}'] [data-clone-status]`);
const submitted = async (page) => {
  await page.getByRole("button", { name: "Show submitted data" }).click();
  return (await page.locator("#submitted").textContent()).split("\n");
};

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("demo/index.html");
  page.errors = errors;
});

test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

test("adds people up to the limit and keeps every item's answers", async ({ page }) => {
  const add = page.getByRole("button", { name: "Add a person" });
  await page.getByLabel("First name").fill("Ann");
  await page.getByRole("radio", { name: "Yes" }).check();

  for (let n = 2; n <= 5; n++) {
    await add.click();
    await expect(people(page)).toHaveCount(n);
    await expect(page.locator(`#first_name-${n}`)).toBeFocused();
  }
  await expect(add).toBeDisabled();
  await expect(status(page, "person")).toHaveText("Added person 5. Maximum of 5 reached.");

  // Person 1's radio is still checked: new items never share its radio group.
  await expect(page.locator("#skate_yes")).toBeChecked();
  await expect(page.locator("#skate_no-5")).toBeChecked();
  await expect(people(page).nth(4).locator("legend").first()).toHaveText("Person 5");

  const data = await submitted(page);
  expect(data).toContain("people[0][first_name] = Ann");
  expect(data).toContain("people[0][skate] = yes");
  expect(data).toContain("people[4][skate] = no");
});

test("removes an item from the middle and renumbers the rest", async ({ page }) => {
  const add = page.getByRole("button", { name: "Add a person" });
  await add.click();
  await add.click();
  await page.locator("#first_name-3").fill("Cy");

  await people(page).nth(1).getByRole("button", { name: "Remove this person" }).click();

  await expect(people(page)).toHaveCount(2);
  await expect(page.locator("#first_name-2")).toHaveValue("Cy");
  await expect(page.locator("#first_name-2")).toBeFocused();
  await expect(people(page).nth(1).locator("legend").first()).toHaveText("Person 2");
  await expect(status(page, "person")).toHaveText("Removed person 2.");
  expect(await submitted(page)).toContain("people[1][first_name] = Cy");
});

test("cannot remove the last person, and labels stay connected", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Remove this person" })).toBeDisabled();
  await page.getByRole("button", { name: "Add a person" }).click();
  // getByLabel only finds a field whose label points to it.
  await expect(page.getByLabel("First name")).toHaveCount(2);
  await expect(page.getByLabel("First name").nth(1)).toHaveAttribute("aria-describedby", "first_name_help-2");
  await expect(page.getByRole("group", { name: "Do they skate?" })).toHaveCount(2);
});

test("phone numbers start empty and come from the <template>", async ({ page }) => {
  await expect(phones(page)).toHaveCount(0);
  const add = page.getByRole("button", { name: "Add a phone number" });
  await add.click();
  await add.click();
  await add.click();
  await expect(add).toBeDisabled();
  await expect(page.getByLabel("Phone 3")).toBeFocused();

  // Remove them all; focus ends on the add button.
  for (let n = 3; n >= 1; n--) {
    await phones(page).last().getByRole("button", { name: "Remove" }).click();
    await expect(phones(page)).toHaveCount(n - 1);
  }
  await expect(add).toBeFocused();
  await expect(status(page, "phone number")).toHaveText("Removed phone number 1.");
});

test("works with the keyboard only", async ({ page }) => {
  await page.getByRole("button", { name: "Add a person" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#first_name-2")).toBeFocused();
  await page.keyboard.type("Bo");
  await page.getByRole("button", { name: "Remove this person" }).nth(1).focus();
  await page.keyboard.press("Space");
  await expect(people(page)).toHaveCount(1);
});

test("has no accessibility violations with several items", async ({ page }) => {
  await page.getByRole("button", { name: "Add a person" }).click();
  await page.getByRole("button", { name: "Add a phone number" }).click();
  await page.getByRole("button", { name: "Add a phone number" }).click();
  await page.waitForTimeout(1300); // let the new-item highlight finish
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

  const duplicateIds = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    return ids.filter((id, i) => ids.indexOf(id) !== i);
  });
  expect(duplicateIds).toEqual([]);
});
