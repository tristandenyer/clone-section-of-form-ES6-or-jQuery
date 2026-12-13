/*
Author: Tristan Denyer
GitHub repo: https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery/tree/master/ES6-JavaScript
Ver: 0.1.5-alpha

The MIT License (MIT)

Copyright (c) 2018 Tristan Denyer

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

/*
  How it works
  ------------
  Markup needed on the page:
    - the first section:   <div id="entry1" class="clonedInput"> ... </div>
    - an "add" button:     id="btnAdd"
    - a "remove" button:   id="btnDel"

  Every new section is copied from #entry1 (never from the last section, so a
  mistake in one copy is not passed on). Inside the copy, every `id`, label
  `for`, `name`, `aria-describedby`, `aria-labelledby` and `aria-controls` gets
  the prefix "ID<number>_". Example: in section 2, id="first_name" becomes
  id="ID2_first_name" and its <label for="first_name"> becomes
  for="ID2_first_name". You do not need to list your fields in this file.

  All typed values, checked boxes, checked radios and chosen options are cleared
  in the copy.

  An element with the class "heading-reference" gets the text "Entry #<number>".
*/

// The most sections a user can have, counting the first one.
const MAX_SECTIONS = 5;

const SECTION_CLASS = "clonedInput";
const SECTION_ID_PREFIX = "entry";
const LIMIT_LABEL = "You've reached the limit";

// Attributes that hold one or more element IDs, separated by spaces.
const ID_REFERENCE_ATTRIBUTES = ["aria-describedby", "aria-labelledby", "aria-controls"];

// Input types whose `value` is fixed by the page author and must not be cleared.
const KEEP_VALUE_TYPES = ["checkbox", "radio", "hidden", "button", "submit", "reset", "image"];

/** @typedef {HTMLButtonElement | HTMLInputElement} Button */

/**
 * <button> shows its text content; <input type="button"> shows its value.
 * @param {Button} button
 * @returns {string}
 */
function getButtonLabel(button) {
  return button instanceof HTMLInputElement ? button.value : (button.textContent ?? "");
}

/**
 * @param {Button} button
 * @param {string} text
 */
function setButtonLabel(button, text) {
  if (button instanceof HTMLInputElement) {
    button.value = text;
  } else {
    button.textContent = text;
  }
}

/** @returns {HTMLCollectionOf<Element>} every section on the page, in order */
function getSections() {
  return document.getElementsByClassName(SECTION_CLASS);
}

/**
 * Gives the copied section and everything inside it new, unique ids and names.
 * @param {HTMLElement} section
 * @param {number} newNum
 */
function renumberSection(section, newNum) {
  const prefix = `ID${newNum}_`;

  section.setAttribute("id", SECTION_ID_PREFIX + newNum);

  section.querySelectorAll("[id]").forEach((el) => {
    el.id = prefix + el.id;
  });

  section.querySelectorAll("label").forEach((label) => {
    if (!label.htmlFor) return;
    label.htmlFor = prefix + label.htmlFor;
  });

  ID_REFERENCE_ATTRIBUTES.forEach((attr) => {
    section.querySelectorAll(`[${attr}]`).forEach((el) => {
      const ids = (el.getAttribute(attr) ?? "").trim().split(/\s+/);
      el.setAttribute(attr, ids.map((id) => prefix + id).join(" "));
    });
  });

  /** @type {NodeListOf<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement>} */
  const fields = section.querySelectorAll("input[name], select[name], textarea[name], button[name]");
  fields.forEach((field) => {
    field.name = prefix + field.name;
  });

  section.querySelectorAll(".heading-reference").forEach((heading) => {
    heading.textContent = `Entry #${newNum}`;
  });
}

/**
 * Empties what a user could have entered; keeps values set by the page author.
 * @param {HTMLElement} section
 */
function clearSection(section) {
  section.querySelectorAll("input").forEach((input) => {
    const type = input.type.toLowerCase();
    if (type === "checkbox" || type === "radio") {
      input.checked = false;
    } else if (!KEEP_VALUE_TYPES.includes(type)) {
      input.value = "";
    }
  });

  section.querySelectorAll("textarea").forEach((textarea) => {
    textarea.value = "";
  });

  section.querySelectorAll("select").forEach((select) => {
    let hasDefault = false;
    Array.from(select.options).forEach((option) => {
      option.selected = option.defaultSelected;
      if (option.defaultSelected) hasDefault = true;
    });
    if (!hasDefault) select.selectedIndex = select.multiple ? -1 : 0;
  });
}

/** @param {HTMLElement} section */
function focusFirstField(section) {
  /** @type {HTMLElement | null} */
  const field = section.querySelector(
    "input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled])",
  );
  if (field) field.focus();
}

function init() {
  const btnAdd = /** @type {Button | null} */ (document.getElementById("btnAdd"));
  const btnDel = /** @type {Button | null} */ (document.getElementById("btnDel"));
  const firstSection = document.getElementById(SECTION_ID_PREFIX + "1");

  // Do nothing on pages that do not have the expected markup.
  if (!btnAdd || !btnDel || !firstSection) return;

  const addLabel = getButtonLabel(btnAdd);

  function updateButtons() {
    if (!btnAdd || !btnDel) return;
    const num = getSections().length;
    btnDel.disabled = num <= 1;
    if (num >= MAX_SECTIONS) {
      btnAdd.disabled = true;
      setButtonLabel(btnAdd, LIMIT_LABEL);
    } else {
      btnAdd.disabled = false;
      setButtonLabel(btnAdd, addLabel);
    }
  }

  btnAdd.addEventListener("click", () => {
    const sections = getSections();
    const num = sections.length;
    if (num >= MAX_SECTIONS) return;

    const newNum = num + 1;
    const lastSection = sections[num - 1];
    const newSection = /** @type {HTMLElement} */ (firstSection.cloneNode(true));

    renumberSection(newSection, newNum);
    clearSection(newSection);

    lastSection.after(newSection);
    updateButtons();
    focusFirstField(newSection);
  });

  btnDel.addEventListener("click", () => {
    const sections = getSections();
    const num = sections.length;
    if (num <= 1) return;

    if (confirm(`Are you sure you wish to remove Entry #${num}? This cannot be undone.`)) {
      sections[num - 1].remove();
      updateButtons();
      // The remove button may now be disabled, so move focus somewhere usable.
      (btnDel.disabled ? btnAdd : btnDel).focus();
    }
  });

  updateButtons();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
