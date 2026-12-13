import { afterEach, describe, expect, it, vi } from "vitest";
import { autoInit, cloneGroup, type CloneEventDetail, type CloneGroupOptions } from "../../src/index";

const PERSON = `
  <fieldset data-clone-item>
    <legend>Person <span data-clone-index>1</span></legend>
    <label for="first_name">First name</label>
    <input id="first_name" name="people[0][first_name]" aria-describedby="first_name_help shared_help">
    <p id="first_name_help">As on your ID.</p>

    <label for="country">Country</label>
    <input id="country" name="people[0][country]" value="US" list="countries">
    <datalist id="countries"><option value="US"></option></datalist>

    <label for="email">Email</label>
    <input id="email" name="email" type="email">

    <div role="group" aria-labelledby="skate_label">
      <p id="skate_label">Do you skate?</p>
      <input type="radio" id="skate_yes" name="skate" value="yes"><label for="skate_yes">Yes</label>
      <input type="radio" id="skate_no" name="skate" value="no" checked><label for="skate_no">No</label>
    </div>

    <select id="size" name="size"><option value="s">S</option><option value="m" selected>M</option></select>
    <select id="colors" name="colors" multiple><option>Red</option><option>Blue</option></select>
    <textarea id="notes" name="notes">Default note</textarea>
    <input type="hidden" name="kind" value="person">

    <button type="button" data-clone-remove>Remove</button>
  </fieldset>`;

function mount(html: string, options?: CloneGroupOptions) {
  document.body.innerHTML = `<p id="shared_help">Shared help</p><form>${html}</form>`;
  const element = document.querySelector<HTMLElement>("[data-clone-group]")!;
  const group = cloneGroup(element, options);
  const addButton = element.querySelector<HTMLButtonElement>("[data-clone-add]");
  return {
    element,
    group,
    addButton,
    status: () => element.querySelector("[data-clone-status]")!.textContent,
    removeButton: (n: number) => group.items[n].querySelector<HTMLButtonElement>("[data-clone-remove]")!,
  };
}

const groupHtml = (attrs = "", items = PERSON) =>
  `<div data-clone-group data-clone-label="person" ${attrs}>${items}<button type="button" data-clone-add>Add person</button></div>`;

afterEach(() => {
  document.body.innerHTML = "";
});

describe("renumbering", () => {
  it("keeps item 1 as written and gives item n the suffix -n", () => {
    const { group } = mount(groupHtml());
    group.add();
    group.add();
    const [first, , third] = group.items;
    expect(first.querySelector("input")!.id).toBe("first_name");
    expect(third.querySelector("input")!.id).toBe("first_name-3");
    expect(third.querySelector("label")!.htmlFor).toBe("first_name-3");
  });

  it("replaces the first [n] in names, and suffixes names without one", () => {
    const { group } = mount(groupHtml());
    group.add();
    const second = group.items[1];
    expect(second.querySelector<HTMLInputElement>("#first_name-2")!.name).toBe("people[1][first_name]");
    expect(second.querySelector<HTMLInputElement>("#email-2")!.name).toBe("email-2");
    expect([...second.querySelectorAll<HTMLInputElement>("[type=radio]")].map((r) => r.name)).toEqual([
      "skate-2",
      "skate-2",
    ]);
  });

  it("renumbers id references inside the item and leaves outside ones alone", () => {
    const { group } = mount(groupHtml());
    group.add();
    const second = group.items[1];
    expect(second.querySelector("#first_name-2")!.getAttribute("aria-describedby")).toBe(
      "first_name_help-2 shared_help",
    );
    expect(second.querySelector("[role=group]")!.getAttribute("aria-labelledby")).toBe("skate_label-2");
    expect(second.querySelector("#country-2")!.getAttribute("list")).toBe("countries-2");
  });

  it("writes the item number into [data-clone-index]", () => {
    const { group } = mount(groupHtml());
    group.add();
    group.add();
    expect(group.items.map((i) => i.querySelector("[data-clone-index]")!.textContent)).toEqual(["1", "2", "3"]);
  });

  it("renumbers the remaining items after a removal in the middle", async () => {
    const { group } = mount(groupHtml());
    group.add();
    group.add();
    group.items[2].querySelector<HTMLInputElement>("input")!.value = "third";
    await group.remove(1);
    const second = group.items[1];
    expect(second.querySelector("input")!.id).toBe("first_name-2");
    expect(second.querySelector<HTMLInputElement>("input")!.name).toBe("people[1][first_name]");
    expect(second.querySelector<HTMLInputElement>("input")!.value).toBe("third");
    expect(second.querySelector("[data-clone-index]")!.textContent).toBe("2");
  });

  it("leaves no duplicate ids after adding and removing", async () => {
    const { group } = mount(groupHtml());
    group.add();
    group.add();
    await group.remove(0);
    group.add();
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const label of document.querySelectorAll("label")) {
      expect(label.closest("[data-clone-item]")!.contains(document.getElementById(label.htmlFor))).toBe(true);
    }
  });

  it("uses a custom rename function", () => {
    const { group } = mount(groupHtml(), { rename: (value, index) => `${value}__${index}` });
    group.add();
    expect(group.items[1].querySelector("input")!.id).toBe("first_name__1");
    expect(group.items[0].querySelector("input")!.id).toBe("first_name__0");
  });
});

describe("field values in new items", () => {
  it("start at the defaults written in the HTML, not at what the user typed", () => {
    const { group } = mount(groupHtml());
    const first = group.items[0];
    first.querySelector<HTMLInputElement>("#first_name")!.value = "Ann";
    first.querySelector<HTMLInputElement>("#country")!.value = "CA";
    first.querySelector<HTMLInputElement>("#skate_yes")!.checked = true;
    first.querySelector<HTMLSelectElement>("#size")!.value = "s";
    first.querySelector<HTMLSelectElement>("#colors")!.options[0].selected = true;
    first.querySelector<HTMLTextAreaElement>("#notes")!.value = "Typed";

    const second = group.add()!;
    expect(second.querySelector<HTMLInputElement>("#first_name-2")!.value).toBe("");
    expect(second.querySelector<HTMLInputElement>("#country-2")!.value).toBe("US");
    expect(second.querySelector<HTMLInputElement>("#skate_yes-2")!.checked).toBe(false);
    expect(second.querySelector<HTMLInputElement>("#skate_no-2")!.checked).toBe(true);
    expect(second.querySelector<HTMLSelectElement>("#size-2")!.value).toBe("m");
    expect(second.querySelector<HTMLSelectElement>("#colors-2")!.selectedOptions).toHaveLength(0);
    expect(second.querySelector<HTMLTextAreaElement>("#notes-2")!.value).toBe("Default note");
    expect(second.querySelector<HTMLInputElement>("[type=hidden]")!.value).toBe("person");
    // The user's entries in item 1 are untouched.
    expect(first.querySelector<HTMLInputElement>("#first_name")!.value).toBe("Ann");
  });

  it("do not uncheck radios in other items (new items are renamed before they enter the page)", () => {
    const { group } = mount(groupHtml());
    const first = group.items[0];
    first.querySelector<HTMLInputElement>("#skate_yes")!.checked = true;
    group.add();
    group.add();
    expect(first.querySelector<HTMLInputElement>("#skate_yes")!.checked).toBe(true);
    expect(group.items[1].querySelector<HTMLInputElement>("#skate_no-2")!.checked).toBe(true);
  });

  it("are copied from the page as it loaded, even after the first item is edited", () => {
    const { group } = mount(groupHtml());
    group.items[0].querySelector("#first_name")!.setAttribute("data-edited", "");
    expect(group.add()!.querySelector("#first_name-2")!.hasAttribute("data-edited")).toBe(false);
  });
});

describe("<template data-clone-template>", () => {
  const withTemplate = (attrs = "") =>
    `<div data-clone-group ${attrs}>
       <template data-clone-template><div class="row"><label for="phone">Phone</label><input id="phone" name="phones[0]"><button type="button" data-clone-remove>Remove</button></div></template>
       <button type="button" data-clone-add>Add phone</button>
     </div>`;

  it("adds min items from the template at start-up", () => {
    const { group } = mount(withTemplate('data-clone-min="2"'));
    expect(group.items).toHaveLength(2);
    expect(group.items[1].querySelector("input")!.name).toBe("phones[1]");
    expect(group.items[0].hasAttribute("data-clone-item")).toBe(true);
  });

  it("starts empty with min 0 and puts new items where the template is", () => {
    const { group, element } = mount(withTemplate('data-clone-min="0"'));
    expect(group.items).toHaveLength(0);
    const item = group.add()!;
    expect(item.nextElementSibling).toBe(element.querySelector("template"));
    expect(item.querySelector("input")!.id).toBe("phone");
  });

  it("does not move focus or announce while filling up to min at start-up", () => {
    const before = document.activeElement;
    const { status } = mount(withTemplate('data-clone-min="3"'));
    expect(document.activeElement).toBe(before);
    expect(status()).toBe("");
  });
});

describe("limits", () => {
  it("disables add at max and remove at min", async () => {
    const { group, addButton, removeButton } = mount(groupHtml('data-clone-max="3"'));
    expect(removeButton(0).disabled).toBe(true);
    group.add();
    group.add();
    expect(addButton!.disabled).toBe(true);
    expect(group.add()).toBeNull();
    expect(group.items).toHaveLength(3);
    expect(removeButton(0).disabled).toBe(false);
    await group.remove(0);
    expect(addButton!.disabled).toBe(false);
  });

  it("refuses to remove below min", async () => {
    const { group } = mount(groupHtml());
    expect(await group.remove(0)).toBe(false);
    expect(group.items).toHaveLength(1);
  });

  it("lets options override data attributes", () => {
    const { group } = mount(groupHtml('data-clone-max="2"'), { max: 4 });
    group.add();
    group.add();
    group.add();
    expect(group.items).toHaveLength(4);
  });

  it("sets data-clone-count for CSS", () => {
    const { group, element } = mount(groupHtml());
    group.add();
    expect(element.getAttribute("data-clone-count")).toBe("2");
  });
});

describe("buttons", () => {
  it("add an item when [data-clone-add] is clicked, without submitting the form", () => {
    const { group, addButton } = mount(groupHtml());
    const submit = vi.fn((e: Event) => e.preventDefault());
    document.querySelector("form")!.addEventListener("submit", submit);
    addButton!.click();
    expect(group.items).toHaveLength(2);
    expect(submit).not.toHaveBeenCalled();
  });

  it("remove the item that contains the clicked [data-clone-remove]", async () => {
    const { group, removeButton } = mount(groupHtml());
    group.add();
    group.add();
    const middle = group.items[1];
    removeButton(1).click();
    await vi.waitFor(() => expect(group.items).toHaveLength(2));
    expect(group.items).not.toContain(middle);
  });

  it("ignore buttons that belong to a nested group", () => {
    const nested = `<div data-clone-group><div data-clone-item><input id="x" name="x"></div><button type="button" data-clone-add>Inner</button></div>`;
    const { group, element } = mount(groupHtml("", PERSON.replace("</fieldset>", `${nested}</fieldset>`)));
    element.querySelector<HTMLButtonElement>("[data-clone-group] [data-clone-group] [data-clone-add]")!.click();
    expect(group.items).toHaveLength(1);
  });
});

describe("confirmRemove", () => {
  it("keeps the item when it returns false", async () => {
    const confirmRemove = vi.fn(() => false);
    const { group } = mount(groupHtml(), { confirmRemove });
    group.add();
    expect(await group.remove(1)).toBe(false);
    expect(confirmRemove).toHaveBeenCalledWith(group.items[1], 1);
    expect(group.items).toHaveLength(2);
  });

  it("waits for a promise", async () => {
    const { group } = mount(groupHtml(), { confirmRemove: () => Promise.resolve(true) });
    group.add();
    expect(await group.remove(1)).toBe(true);
    expect(group.items).toHaveLength(1);
  });
});

describe("focus and announcements", () => {
  it("focuses the first field of a new item and announces it", () => {
    const { group, status } = mount(groupHtml());
    group.add();
    expect(document.activeElement!.id).toBe("first_name-2");
    expect(status()).toBe("Added person 2.");
  });

  it("announces the limit", () => {
    const { group, status } = mount(groupHtml('data-clone-max="2"'));
    group.add();
    expect(status()).toBe("Added person 2. Maximum of 2 reached.");
  });

  it("after removing a focused item, focuses the next item, or the previous one", async () => {
    const { group, removeButton, status } = mount(groupHtml());
    group.add();
    group.add();
    removeButton(1).focus();
    await group.remove(1);
    expect(document.activeElement!.id).toBe("first_name-2");
    expect(status()).toBe("Removed person 2.");

    removeButton(1).focus();
    await group.remove(1);
    expect(document.activeElement!.id).toBe("first_name");
  });

  it("focuses the add button when the last item is removed", async () => {
    const { group, addButton, removeButton } = mount(groupHtml(), { min: 0 });
    removeButton(0).focus();
    await group.remove(0);
    expect(document.activeElement).toBe(addButton);
  });

  it("moves focus when it would otherwise be lost (Safari does not focus clicked buttons)", async () => {
    const { group } = mount(groupHtml());
    group.add();
    group.add();
    (document.activeElement as HTMLElement).blur();
    await group.remove(1);
    expect(document.activeElement!.id).toBe("first_name-2");
  });

  it("does not move focus when the removed item did not have it", async () => {
    const { group, addButton } = mount(groupHtml());
    group.add();
    addButton!.focus();
    await group.remove(0);
    expect(document.activeElement).toBe(addButton);
  });

  it("can be turned off", () => {
    const { group, addButton } = mount(groupHtml(), { focus: false });
    addButton!.focus();
    group.add();
    expect(document.activeElement).toBe(addButton);
  });

  it("uses custom messages", () => {
    const { group, status } = mount(groupHtml(), { messages: { added: (n) => `Person ${n} added` } });
    group.add();
    expect(status()).toBe("Person 2 added");
  });
});

describe("events", () => {
  it("fires clone:add and clone:remove with the item and index", async () => {
    const { group, element } = mount(groupHtml());
    const added = vi.fn<(e: CustomEvent<CloneEventDetail>) => void>();
    const removed = vi.fn<(e: CustomEvent<CloneEventDetail>) => void>();
    element.addEventListener("clone:add", added);
    document.addEventListener("clone:remove", removed as unknown as EventListener);

    const item = group.add()!;
    expect(added.mock.calls[0][0].detail).toMatchObject({ item, index: 1, group });
    await group.remove(item);
    expect(removed.mock.calls[0][0].detail).toMatchObject({ item, index: 1 });
  });
});

describe("setup", () => {
  it("returns the same group when called twice on one element", () => {
    const { group, element } = mount(groupHtml());
    expect(cloneGroup(element)).toBe(group);
  });

  it("works on an element without the data-clone-group attribute", () => {
    document.body.innerHTML = `<div id="people">${PERSON}<button type="button" data-clone-add>Add</button></div>`;
    const element = document.getElementById("people")!;
    const group = cloneGroup(element);
    expect(group.items).toHaveLength(1);
    element.querySelector<HTMLButtonElement>("[data-clone-add]")!.click();
    expect(group.items).toHaveLength(2);
    expect(element.hasAttribute("data-clone-group")).toBe(true);
  });

  it("throws a clear error without an item or template", () => {
    document.body.innerHTML = "<div data-clone-group></div>";
    expect(() => cloneGroup(document.querySelector("div")!)).toThrow(/needs a \[data-clone-item\]/);
  });

  it("autoInit sets up every group on the page", () => {
    document.body.innerHTML = groupHtml() + groupHtml();
    const groups = autoInit();
    expect(groups).toHaveLength(2);
    expect(autoInit()).toEqual(groups);
  });

  it("destroy removes listeners and the live region, and keeps items", () => {
    const { group, element, addButton } = mount(groupHtml());
    group.add();
    group.destroy();
    addButton!.click();
    expect(element.querySelectorAll("[data-clone-item]")).toHaveLength(2);
    expect(element.querySelector("[data-clone-status]")).toBeNull();
    expect(cloneGroup(element)).not.toBe(group);
  });

  it("renumbers items that the server already rendered", () => {
    const second = PERSON.replace(/first_name/g, "fn_wrong");
    const { group } = mount(groupHtml("", PERSON + second));
    expect(group.items[1].querySelector("input")!.id).toBe("first_name-2");
  });
});
