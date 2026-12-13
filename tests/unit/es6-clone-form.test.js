// Unit tests for ES6-JavaScript/index.js in a simulated browser (jsdom).
// The script runs as soon as it is imported, so each test builds the page first
// and then imports a fresh copy of the script.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const FORM = `
  <form>
    <div id="entry1" class="clonedInput">
      <h2 class="heading-reference">Entry #1</h2>
      <label for="first_name">First name</label>
      <input id="first_name" name="first_name" type="text" aria-describedby="first_name_help">
      <p id="first_name_help">Help</p>

      <label for="email">Email</label>
      <input id="email" name="email" type="email" value="default@example.com">

      <input type="hidden" name="kind" value="person">

      <label for="title">Title</label>
      <select id="title" name="title">
        <option value="" selected>Choose</option>
        <option value="dr">Dr.</option>
      </select>

      <label for="colors">Colors</label>
      <select id="colors" name="colors" multiple>
        <option value="red">Red</option>
        <option value="blue">Blue</option>
      </select>

      <div role="group" aria-labelledby="skate_label">
        <p id="skate_label">Do you skate?</p>
        <input type="radio" id="skate_yes" name="skate" value="yes"><label for="skate_yes">Yes</label>
        <input type="radio" id="skate_no" name="skate" value="no"><label for="skate_no">No</label>
      </div>

      <input type="checkbox" id="terms" name="terms[]" value="ok"><label for="terms">OK</label>

      <label for="notes">Notes</label>
      <textarea id="notes" name="notes"></textarea>
    </div>
    ADD_BUTTON
    <button type="button" id="btnDel">Remove</button>
  </form>`;

async function setup({ addButton = '<button type="button" id="btnAdd">Add person</button>', html } = {}) {
  document.body.innerHTML = html ?? FORM.replace("ADD_BUTTON", addButton);
  vi.resetModules();
  await import("../../ES6-JavaScript/index.js");
  return {
    add: document.getElementById("btnAdd"),
    del: document.getElementById("btnDel"),
    sections: () => document.querySelectorAll(".clonedInput"),
    section: (n) => document.getElementById("entry" + n),
  };
}

beforeEach(() => {
  vi.stubGlobal(
    "confirm",
    vi.fn(() => true),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("start-up", () => {
  it("disables remove and enables add", async () => {
    const { add, del } = await setup();
    expect(add.disabled).toBe(false);
    expect(del.disabled).toBe(true);
  });

  it("does nothing, without throwing, when the markup is missing", async () => {
    await expect(setup({ html: "<p>No form here</p>" })).resolves.toBeDefined();
  });
});

describe("adding a section", () => {
  it("renumbers ids, label targets and names with ID<n>_", async () => {
    const { add, section } = await setup();
    add.click();
    const s = section(2);

    expect(s).not.toBeNull();
    expect(s.querySelector("#ID2_first_name").name).toBe("ID2_first_name");
    expect(s.querySelector('label[for="ID2_first_name"]')).not.toBeNull();
    expect([...s.querySelectorAll("[id]")].every((el) => el.id.startsWith("ID2_"))).toBe(true);
    expect([...s.querySelectorAll("label[for]")].every((l) => s.querySelector("#" + l.htmlFor))).toBe(true);
    expect(s.querySelector("#ID2_terms").name).toBe("ID2_terms[]");
  });

  it("gives each radio its own id and the group a shared new name", async () => {
    const { add, section } = await setup();
    add.click();
    const radios = section(2).querySelectorAll("input[type=radio]");
    expect([...radios].map((r) => r.id)).toEqual(["ID2_skate_yes", "ID2_skate_no"]);
    expect([...radios].map((r) => r.name)).toEqual(["ID2_skate", "ID2_skate"]);
  });

  it("renumbers aria-describedby and aria-labelledby", async () => {
    const { add, section } = await setup();
    add.click();
    const s = section(2);
    expect(s.querySelector("#ID2_first_name").getAttribute("aria-describedby")).toBe("ID2_first_name_help");
    expect(s.querySelector("[role=group]").getAttribute("aria-labelledby")).toBe("ID2_skate_label");
    expect(s.querySelector("#ID2_first_name_help")).not.toBeNull();
  });

  it("updates the section heading", async () => {
    const { add, section } = await setup();
    add.click();
    add.click();
    expect(section(3).querySelector(".heading-reference").textContent).toBe("Entry #3");
  });

  it("clears what the user entered, and keeps author-set values", async () => {
    const { add, section } = await setup();
    const first = section(1);
    first.querySelector("#first_name").value = "Ann";
    first.querySelector("#email").value = "ann@example.com";
    first.querySelector("#title").value = "dr";
    first.querySelector("#colors").options[1].selected = true;
    first.querySelector("#skate_yes").checked = true;
    first.querySelector("#terms").checked = true;
    first.querySelector("#notes").value = "Hello";

    add.click();
    const s = section(2);

    expect(s.querySelector("#ID2_first_name").value).toBe("");
    expect(s.querySelector("#ID2_email").value).toBe("");
    expect(s.querySelector("#ID2_title").value).toBe("");
    expect(s.querySelector("#ID2_colors").selectedOptions).toHaveLength(0);
    expect(s.querySelector("#ID2_skate_yes").checked).toBe(false);
    expect(s.querySelector("#ID2_terms").checked).toBe(false);
    expect(s.querySelector("#ID2_notes").value).toBe("");
    // Values set by the page author stay.
    expect(s.querySelector("#ID2_skate_yes").value).toBe("yes");
    expect(s.querySelector("#ID2_terms").value).toBe("ok");
    expect(s.querySelector("input[type=hidden]").value).toBe("person");
    // Section 1 is untouched.
    expect(first.querySelector("#first_name").value).toBe("Ann");
    expect(first.querySelector("#skate_yes").checked).toBe(true);
  });

  it("copies the first section, not the last", async () => {
    const { add, section } = await setup();
    add.click();
    section(2).querySelector("#ID2_first_name").setAttribute("data-changed", "yes");
    add.click();
    expect(section(3).querySelector("#ID3_first_name").hasAttribute("data-changed")).toBe(false);
  });

  it("inserts the new section after the last one and focuses its first field", async () => {
    const { add, sections } = await setup();
    add.click();
    add.click();
    expect([...sections()].map((s) => s.id)).toEqual(["entry1", "entry2", "entry3"]);
    expect(document.activeElement.id).toBe("ID3_first_name");
  });

  it("leaves no duplicate ids on the page", async () => {
    const { add } = await setup();
    add.click();
    add.click();
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("the limit of 5 sections", () => {
  it.each([
    ["a <button>", '<button type="button" id="btnAdd">Add person</button>', (b) => b.textContent],
    ["an <input type=button>", '<input type="button" id="btnAdd" value="Add person">', (b) => b.value],
  ])("disables add and shows the limit text on %s", async (_, addButton, label) => {
    const { add, del, sections } = await setup({ addButton });
    for (let i = 0; i < 6; i++) add.click();
    expect(sections()).toHaveLength(5);
    expect(add.disabled).toBe(true);
    expect(label(add)).toBe("You've reached the limit");
    expect(del.disabled).toBe(false);

    del.click();
    expect(add.disabled).toBe(false);
    expect(label(add)).toBe("Add person");
  });
});

describe("removing a section", () => {
  it("removes the last section after confirmation", async () => {
    const { add, del, sections } = await setup();
    add.click();
    add.click();
    del.click();
    expect(confirm).toHaveBeenCalledWith("Are you sure you wish to remove Entry #3? This cannot be undone.");
    expect([...sections()].map((s) => s.id)).toEqual(["entry1", "entry2"]);
  });

  it("keeps the section when the user cancels", async () => {
    confirm.mockReturnValue(false);
    const { add, del, sections } = await setup();
    add.click();
    del.click();
    expect(sections()).toHaveLength(2);
  });

  it("disables remove at one section and moves focus to add", async () => {
    const { add, del, sections } = await setup();
    add.click();
    del.focus();
    del.click();
    expect(sections()).toHaveLength(1);
    expect(del.disabled).toBe(true);
    expect(document.activeElement).toBe(add);
  });

  it("keeps focus on remove while more sections remain", async () => {
    const { add, del } = await setup();
    add.click();
    add.click();
    del.click();
    expect(document.activeElement).toBe(del);
  });
});
