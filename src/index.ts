/*!
 * clone-form — let users add and remove repeated sections of a form.
 * https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery
 * MIT License, Copyright (c) 2013-2026 Tristan Denyer
 */

/** Texts announced to screen reader users. */
export interface CloneMessages {
  /** After an item is added. `number` is the new item's number, starting at 1. */
  added(number: number, label: string): string;
  /** After an item is removed. `number` is the number the removed item had. */
  removed(number: number, label: string): string;
  /** Added to the "added" message when the group reaches `max`. */
  limit(max: number, label: string): string;
}

export interface CloneGroupOptions {
  /** Fewest items allowed. Remove buttons are disabled at this count. Default 1. */
  min?: number;
  /** Most items allowed. Add buttons are disabled at this count. Default: no limit. */
  max?: number;
  /** What one item is called in announcements, for example "person". Default "item". */
  label?: string;
  /** Move focus after add and remove. Default true. */
  focus?: boolean;
  /**
   * Asked before an item is removed. Return (or resolve to) false to keep it.
   * Example: `confirmRemove: () => confirm("Remove this person?")`.
   */
  confirmRemove?: (item: HTMLElement, index: number) => boolean | Promise<boolean>;
  /** Replace some or all announcement texts. */
  messages?: Partial<CloneMessages>;
  /**
   * Replace the renumbering rule for `id`, `name` and id references.
   * `value` is the attribute's value in the template; `index` starts at 0.
   */
  rename?: (value: string, index: number, attribute: string) => string;
}

export interface CloneGroup {
  /** The `[data-clone-group]` element. */
  readonly element: HTMLElement;
  /** The current items, in page order. */
  readonly items: HTMLElement[];
  /** Adds an item at the end. Returns it, or null at the limit. */
  add(): HTMLElement | null;
  /** Removes an item (element or 0-based index). Resolves to true if it was removed. */
  remove(target: HTMLElement | number): Promise<boolean>;
  /** Removes event listeners and the live region. Items stay on the page. */
  destroy(): void;
}

export interface CloneEventDetail {
  item: HTMLElement;
  /** 0-based position of the item (for "clone:remove", the position it had). */
  index: number;
  group: CloneGroup;
}

declare global {
  interface HTMLElementEventMap {
    "clone:add": CustomEvent<CloneEventDetail>;
    "clone:remove": CustomEvent<CloneEventDetail>;
  }
}

const GROUP = "[data-clone-group]";
const ITEM = "[data-clone-item]";
const TEMPLATE = "template[data-clone-template]";
const ADD = "[data-clone-add]";
const REMOVE = "[data-clone-remove]";
const INDEX = "[data-clone-index]";

/** Attributes whose value is one id, or several separated by spaces. */
const ID_REFERENCES = [
  "for",
  "list",
  "form",
  "aria-activedescendant",
  "aria-controls",
  "aria-describedby",
  "aria-details",
  "aria-errormessage",
  "aria-flowto",
  "aria-labelledby",
  "aria-owns",
];

const FOCUSABLE_FIELD =
  "input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [contenteditable]:not([contenteditable=false])";

const DEFAULT_MESSAGES: CloneMessages = {
  added: (n, label) => `Added ${label} ${n}.`,
  removed: (n, label) => `Removed ${label} ${n}.`,
  limit: (max) => `Maximum of ${max} reached.`,
};

/** Original attribute values of one element, taken from the template. */
type Bases = Map<string, string>;

const instances = new WeakMap<HTMLElement, CloneGroup>();

/** Default renumbering: index 0 keeps the value; index n gets "-<n+1>", or `[n]` replaces the first `[digits]` in a name. */
function defaultRename(value: string, index: number, attribute: string): string {
  if (attribute === "name" && /\[\d+\]/.test(value)) return value.replace(/\[\d+\]/, `[${index}]`);
  return index === 0 ? value : `${value}-${index + 1}`;
}

/** The element itself and all its descendants, in document order. */
function walk(root: Element): Element[] {
  return [root, ...root.querySelectorAll("*")];
}

function numberOption(value: number | undefined, attribute: string | null, fallback: number): number {
  if (value !== undefined) return value;
  if (attribute !== null && attribute.trim() !== "" && !Number.isNaN(Number(attribute))) return Number(attribute);
  return fallback;
}

/** Sets every field back to the value written in the HTML. */
function resetFields(root: Element): void {
  for (const el of walk(root)) {
    if (el instanceof HTMLInputElement) {
      if (el.type === "checkbox" || el.type === "radio") el.checked = el.defaultChecked;
      else if (el.type === "file") el.value = "";
      else el.value = el.defaultValue;
    } else if (el instanceof HTMLTextAreaElement) {
      el.value = el.defaultValue;
    } else if (el instanceof HTMLSelectElement) {
      let hasDefault = false;
      for (const option of el.options) {
        option.selected = option.defaultSelected;
        if (option.defaultSelected) hasDefault = true;
      }
      if (!hasDefault) el.selectedIndex = el.multiple ? -1 : 0;
    }
  }
}

/**
 * Sets up one repeating group. Calling it again on the same element returns
 * the existing group.
 */
export function cloneGroup(element: HTMLElement, options: CloneGroupOptions = {}): CloneGroup {
  const existing = instances.get(element);
  if (existing) return existing;
  // Items and buttons belong to the nearest [data-clone-group], so mark the element as one.
  if (!element.hasAttribute("data-clone-group")) element.setAttribute("data-clone-group", "");

  const min = Math.max(0, numberOption(options.min, element.getAttribute("data-clone-min"), 1));
  const max = Math.max(min, numberOption(options.max, element.getAttribute("data-clone-max"), Infinity));
  const label = options.label ?? element.getAttribute("data-clone-label") ?? "item";
  const moveFocus = options.focus ?? true;
  const messages: CloneMessages = { ...DEFAULT_MESSAGES, ...options.messages };
  const rename = options.rename ?? defaultRename;

  const owns = (el: Element) => el.closest(GROUP) === element;
  const getItems = () => [...element.querySelectorAll<HTMLElement>(ITEM)].filter(owns);

  // The template: a <template data-clone-template>, or a copy of the first item.
  const templateElement = [...element.querySelectorAll<HTMLTemplateElement>(TEMPLATE)].find(owns);
  const initialItems = getItems();
  let template: HTMLElement;
  if (templateElement) {
    const first = templateElement.content.firstElementChild;
    if (!(first instanceof HTMLElement)) throw new Error("clone-form: <template data-clone-template> is empty.");
    template = first.cloneNode(true) as HTMLElement;
    template.setAttribute("data-clone-item", "");
  } else if (initialItems[0]) {
    template = initialItems[0].cloneNode(true) as HTMLElement;
  } else {
    throw new Error("clone-form: a [data-clone-group] needs a [data-clone-item] or a <template data-clone-template>.");
  }
  resetFields(template);

  // Ids defined inside the template. Only references to these are renumbered.
  const templateNodes = walk(template);
  const localIds = new Set(templateNodes.map((el) => el.id).filter(Boolean));

  // Where new items go when the group is empty.
  const anchor = document.createComment(" clone-form ");
  const lastInitial = initialItems[initialItems.length - 1];
  if (lastInitial) lastInitial.after(anchor);
  else (templateElement as HTMLTemplateElement).before(anchor);

  // Template values for each element of an item, so items can be renumbered any number of times.
  const bases = new WeakMap<Element, Bases>();
  const templateBases: Bases[] = templateNodes.map((el) => {
    const map: Bases = new Map();
    for (const attr of ["id", "name", ...ID_REFERENCES]) {
      const value = el.getAttribute(attr);
      if (value !== null) map.set(attr, value);
    }
    return map;
  });
  const linkToTemplate = (item: HTMLElement) => {
    const nodes = walk(item);
    // Items rendered by the server must have the same structure as the template.
    if (nodes.length !== templateNodes.length) return;
    nodes.forEach((el, i) => {
      if (templateNodes[i].tagName === el.tagName) bases.set(el, templateBases[i]);
    });
  };
  initialItems.forEach(linkToTemplate);

  // Live region for announcements.
  const status = document.createElement("div");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("data-clone-status", "");
  status.style.cssText =
    "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";
  element.append(status);
  const announce = (text: string) => {
    status.textContent = text;
  };

  function renumber(item: HTMLElement, index: number): void {
    for (const el of walk(item)) {
      const map = bases.get(el);
      if (map) {
        for (const [attr, value] of map) {
          let next: string;
          if (attr === "id" || attr === "name") {
            next = rename(value, index, attr);
          } else {
            next = value
              .split(/\s+/)
              .map((id) => (localIds.has(id) ? rename(id, index, "id") : id))
              .join(" ");
          }
          el.setAttribute(attr, next);
        }
      }
      if (el.matches(INDEX)) el.textContent = String(index + 1);
    }
  }

  function update(): HTMLElement[] {
    const items = getItems();
    items.forEach(renumber);
    const count = items.length;
    for (const button of element.querySelectorAll<HTMLButtonElement>(ADD)) {
      if (owns(button)) button.disabled = count >= max;
    }
    for (const button of element.querySelectorAll<HTMLButtonElement>(REMOVE)) {
      if (owns(button)) button.disabled = count <= min;
    }
    element.setAttribute("data-clone-count", String(count));
    return items;
  }

  function focusIn(item: HTMLElement | undefined): boolean {
    if (!item) return false;
    const target =
      item.querySelector<HTMLElement>(FOCUSABLE_FIELD) ??
      [...item.querySelectorAll<HTMLButtonElement>(REMOVE)].find((b) => !b.disabled);
    target?.focus();
    return !!target;
  }

  function focusAddButton(): void {
    [...element.querySelectorAll<HTMLButtonElement>(ADD)].find((b) => owns(b) && !b.disabled)?.focus();
  }

  /** Inserts a new item after the last one. No focus change, announcement or event. */
  function insertItem(): { item: HTMLElement; items: HTMLElement[] } | null {
    const items = getItems();
    if (items.length >= max) return null;

    const item = template.cloneNode(true) as HTMLElement;
    walk(item).forEach((el, i) => bases.set(el, templateBases[i]));
    // Rename before the item enters the page. Otherwise a checked radio in it
    // briefly shares a name with item 1's radios, and the browser unchecks those.
    renumber(item, items.length);
    resetFields(item);

    const last = items[items.length - 1];
    if (last) last.after(item);
    else anchor.before(item);
    return { item, items: update() };
  }

  const group: CloneGroup = {
    element,
    get items() {
      return getItems();
    },

    add() {
      const inserted = insertItem();
      if (!inserted) return null;
      const { item, items: updated } = inserted;
      const index = updated.indexOf(item);
      if (moveFocus) focusIn(item);
      announce(messages.added(index + 1, label) + (updated.length >= max ? ` ${messages.limit(max, label)}` : ""));
      element.dispatchEvent(
        new CustomEvent<CloneEventDetail>("clone:add", { bubbles: true, detail: { item, index, group } }),
      );
      return item;
    },

    async remove(target) {
      const items = getItems();
      const item = typeof target === "number" ? items[target] : target;
      const index = item ? items.indexOf(item) : -1;
      if (!item || index === -1 || items.length <= min) return false;
      if (options.confirmRemove && !(await options.confirmRemove(item, index))) return false;
      // The page may have changed while waiting for confirmation.
      if (!item.isConnected || getItems().length <= min) return false;

      const hadFocus = item.contains(document.activeElement);
      item.remove();
      const updated = update();
      // Also move focus when it would otherwise be lost. Safari does not focus
      // a button on mouse click, so focus is often on <body> here.
      const focusLost = !document.activeElement || document.activeElement === document.body;
      if (moveFocus && (hadFocus || focusLost)) {
        if (!focusIn(updated[index] ?? updated[index - 1])) focusAddButton();
      }
      announce(messages.removed(index + 1, label));
      element.dispatchEvent(
        new CustomEvent<CloneEventDetail>("clone:remove", { bubbles: true, detail: { item, index, group } }),
      );
      return true;
    },

    destroy() {
      element.removeEventListener("click", onClick);
      status.remove();
      anchor.remove();
      element.removeAttribute("data-clone-count");
      instances.delete(element);
    },
  };

  function onClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest<HTMLElement>(`${ADD}, ${REMOVE}`);
    if (!button || !owns(button)) return;
    event.preventDefault();
    if (button.matches(ADD)) {
      group.add();
    } else {
      const item = button.closest<HTMLElement>(ITEM);
      if (item) void group.remove(item);
    }
  }
  element.addEventListener("click", onClick);

  instances.set(element, group);

  // Bring the group up to `min` items, then number everything.
  while (getItems().length < min && insertItem()) {
    /* keep adding */
  }
  update();
  return group;
}

/** Sets up every `[data-clone-group]` inside `root` that is not set up yet. */
export function autoInit(root: ParentNode = document, options: CloneGroupOptions = {}): CloneGroup[] {
  return [...root.querySelectorAll<HTMLElement>(GROUP)].map((el) => cloneGroup(el, options));
}
