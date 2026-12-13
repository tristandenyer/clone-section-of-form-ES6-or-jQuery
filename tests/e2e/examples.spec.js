// Browser tests for demo/bootstrap.html and demo/api.html.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const axeViolations = async (page) =>
  (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && page.errors.push(m.text()));
});

test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

test.describe("Bootstrap 5 example", () => {
  test("adds guests up to 4, removes one from the middle, and sends array names", async ({ page }) => {
    await page.goto("demo/bootstrap.html");
    const add = page.getByRole("button", { name: "Add a guest" });
    const guests = page.locator("[data-clone-item]");

    await page.getByLabel("Name").fill("Ann");
    await add.click();
    await page.getByLabel("Name").nth(1).fill("Bo");
    await add.click();
    await page.getByLabel("Name").nth(2).fill("Cy");
    await page.getByLabel("Meal").nth(2).selectOption("Fish");
    await add.click();
    await expect(guests).toHaveCount(4);
    await expect(add).toBeDisabled();

    await guests.nth(1).getByRole("button", { name: "Remove guest" }).click();
    await expect(guests).toHaveCount(3);
    await expect(guests.nth(1).locator("legend")).toHaveText("Guest 2");
    await expect(page.getByLabel("Name").nth(1)).toHaveValue("Cy");
    await expect(page.getByLabel("Email").nth(1)).toHaveAccessibleDescription("The ticket is sent here.");

    await page.getByRole("button", { name: "Show submitted data" }).click();
    const data = (await page.locator("#submitted").textContent()).split("\n");
    expect(data).toContain("guests[0][name] = Ann");
    expect(data).toContain("guests[1][name] = Cy");
    expect(data).toContain("guests[1][meal] = Fish");

    await page.waitForTimeout(1300); // let the highlight animation finish
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("JavaScript API example", () => {
  test("asks in a dialog before removing, and logs events", async ({ page }) => {
    await page.goto("demo/api.html");
    const tickets = page.locator("#tickets [data-clone-item]");
    const log = page.locator("#event-log li");
    const status = page.locator("#tickets [data-clone-status]");

    await page.getByRole("button", { name: "Add two tickets with group.add()" }).click();
    await expect(tickets).toHaveCount(3);
    await expect(log).toHaveText([/clone:add: index 1/, /clone:add: index 2/]);
    await expect(status).toHaveText("Ticket 3 added. Enter the ticket holder's name.");

    // "Keep it" keeps the ticket.
    await tickets.nth(1).getByRole("button", { name: "Remove ticket" }).click();
    const dialog = page.getByRole("dialog", { name: "Remove ticket 2?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep it" }).click();
    await expect(dialog).toBeHidden();
    await expect(tickets).toHaveCount(3);

    // "Remove" removes it.
    await tickets.nth(1).getByRole("button", { name: "Remove ticket" }).click();
    await dialog.getByRole("button", { name: "Remove" }).click();
    await expect(tickets).toHaveCount(2);
    await expect(log.last()).toHaveText(/clone:remove: index 1, 2 ticket/);
    await expect(status).toHaveText("Ticket 2 removed.");

    // group.remove(0) also asks.
    await page.getByRole("button", { name: "Remove ticket 1 with group.remove(0)" }).click();
    await page.getByRole("dialog", { name: "Remove ticket 1?" }).getByRole("button", { name: "Remove" }).click();
    await expect(tickets).toHaveCount(1);
    await expect(page.getByLabel("Ticket holder")).toHaveAttribute("name", "tickets[0][holder]");

    await page.waitForTimeout(1300);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("stops at the maximum with the custom message", async ({ page }) => {
    await page.goto("demo/api.html");
    await page.getByRole("button", { name: "Add two tickets with group.add()" }).click();
    await page.getByRole("button", { name: "Add a ticket" }).click();
    await expect(page.locator("#tickets [data-clone-item]")).toHaveCount(4);
    await expect(page.getByRole("button", { name: "Add a ticket" })).toBeDisabled();
    await expect(page.locator("#tickets [data-clone-status]")).toHaveText(
      "Ticket 4 added. Enter the ticket holder's name. That is the maximum of 4 tickets per order.",
    );
  });
});
