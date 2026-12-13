# jQuery version (maintenance only)

`legacy/jquery/js/clone-form-td.js` lets users add and remove repeated sections of a form with jQuery 3.x or 4.x. It gets bug and security fixes only.

**For new projects, use version 1.0 instead:** no jQuery needed, any item can be removed, several groups per page, and setup with `data-` attributes. See the [main README](../../README.md).

## Demos

From the repo root, run `npm run serve`, then open:

| Page                                                       | Shows                                               |
| ---------------------------------------------------------- | --------------------------------------------------- |
| `legacy/jquery/dynamic-form.html`                          | No CSS framework                                    |
| `legacy/jquery/dynamic-form-bootstrap-4-0.html`            | Bootstrap 4.6 CSS                                   |
| `legacy/jquery/dynamic-form-bootstrap-3-0.html`            | Bootstrap 3.4 CSS                                   |
| `legacy/jquery/dynamic-form-bootstrap-4-0-multiple.html`   | Two groups that repeat independently (email, phone) |
| `legacy/jquery/dynamic-form-bootstrap-3-3-4-multiple.html` | Same, Bootstrap 3.4 CSS                             |

## Install

Copy `legacy/jquery/js/clone-form-td.js` into your project and load it after jQuery:

```html
<script
  src="https://code.jquery.com/jquery-4.1.0.min.js"
  integrity="sha384-UGSi5euAzE1p4sK41+yKs3vtdPcidmaW6fY2NUITZkjIPyMVUUYB/BV4A5Oa8uu2"
  crossorigin="anonymous"
></script>
<script src="/js/clone-form-td.js"></script>
```

## Quick start

The script looks for this markup:

```html
<form action="/people" method="post">
  <!-- The section to repeat. Must have id="entry1" and class="clonedInput". -->
  <div id="entry1" class="clonedInput">
    <h2 class="heading-reference">Entry #1</h2>

    <label for="first_name">First name</label>
    <input id="first_name" name="first_name" type="text" aria-describedby="first_name_help" />
    <p id="first_name_help">As it appears on your ID.</p>

    <div role="group" aria-labelledby="skate_label">
      <p id="skate_label">Do you skate?</p>
      <input type="radio" id="skate_yes" name="skate" value="yes" />
      <label for="skate_yes">Yes</label>
      <input type="radio" id="skate_no" name="skate" value="no" />
      <label for="skate_no">No</label>
    </div>
  </div>

  <button type="button" id="btnAdd">Add person</button>
  <button type="button" id="btnDel">Remove last person</button>

  <button type="submit">Save</button>
</form>
```

| Element               | Required | Purpose                                                |
| --------------------- | -------- | ------------------------------------------------------ |
| `#entry1.clonedInput` | yes      | The section that gets copied. Put any fields inside.   |
| `#btnAdd`             | yes      | Adds a section. `<button>` or `<input type="button">`. |
| `#btnDel`             | yes      | Removes the last section, after a confirmation prompt. |
| `.heading-reference`  | no       | Its text becomes "Entry #2", "Entry #3"… in each copy. |

If any required element is missing, the script does nothing and throws no error.

## How it works

When the user clicks **add**:

1. The script copies `#entry1`. It always copies the first section, never the last, so a mistake in one copy is never passed on.
2. The copy gets the id `entry<number>`.
3. Inside the copy, these attributes get the prefix `ID<number>_`:
   `id`, label `for`, `name`, `aria-describedby`, `aria-labelledby`, `aria-controls`.
4. Typed text is cleared, checkboxes and radios are unchecked, and each `<select>` goes back to its default option. The `value` of checkboxes and radios is kept.
5. The copy is inserted after the last section, and keyboard focus moves to its first field.
6. At the limit, **add** is disabled and its text changes to "You've reached the limit".

When the user clicks **remove**, the script asks for confirmation, removes the last section, and moves focus to a button that is still enabled.

Example: in section 2, `<input id="first_name" name="first_name">` becomes `<input id="ID2_first_name" name="ID2_first_name">`, and its `<label for="first_name">` becomes `<label for="ID2_first_name">`.

## Field names on the server

The first section keeps its original names. Section _n_ adds the prefix `ID<n>_`:

| Section | `name` sent to the server     |
| ------- | ----------------------------- |
| 1       | `first_name`, `skate`         |
| 2       | `ID2_first_name`, `ID2_skate` |
| 3       | `ID3_first_name`, `ID3_skate` |

To read all sections, start at 2 and stop at the first number that is missing. Example in Node.js with Express:

```js
app.post("/people", express.urlencoded({ extended: false }), (req, res) => {
  const people = [{ firstName: req.body.first_name, skate: req.body.skate }];
  for (let n = 2; `ID${n}_first_name` in req.body; n++) {
    people.push({
      firstName: req.body[`ID${n}_first_name`],
      skate: req.body[`ID${n}_skate`],
    });
  }
  // ...
});
```

A group of checkboxes that share one `name` sends one value per checked box. Some servers (for example PHP) only read several values if the name ends in `[]`, such as `name="colors[]"`. The prefix is added to the front, so `colors[]` becomes `ID2_colors[]` and still works.

## Settings

Settings are constants at the top of each script. To change them, edit your copy of the file.

| Setting        | Default                      | Meaning                                            |
| -------------- | ---------------------------- | -------------------------------------------------- |
| `MAX_SECTIONS` | `5`                          | The most sections allowed, counting the first one. |
| `LIMIT_LABEL`  | `"You've reached the limit"` | Text of the **add** button at the limit.           |

The text of the **add** button is read from the page at start-up and restored when the user goes back under the limit.

## Supported fields

- `<input>` of any text-like type: text, email, tel, url, number, date, password and others
- checkboxes and radio buttons
- `<select>`, single and multiple
- `<textarea>`
- `<input type="file">` (cleared in the copy)

Hidden inputs, buttons and their `value` are copied unchanged.

## Accessibility

- Every label in a copy points to the input in the same copy, never to section 1.
- References made with `aria-describedby`, `aria-labelledby` and `aria-controls` are renumbered too, so help text and group labels stay connected.
- Focus moves to the first field of a new section, and to an enabled button after a removal.
- The script skips its fade and slide animations when the user has turned on "reduce motion" in their system settings.
- Group checkboxes and radios with `<fieldset>` and `<legend>`, or with `role="group"` and `aria-labelledby`, as in the quick start. The demos show both.

The demo pages are checked with [axe-core](https://github.com/dequelabs/axe-core) against WCAG 2 A and AA.

## Browser support

The browsers that jQuery 3.x or 4.x support.

## Several independent groups

`legacy/jquery/js/clone-form-td-multiple.js` sets up more than one repeating group on a page, each with its own buttons and limit. Each group is one call at the bottom of the file:

```js
cloneGroup({
  sectionClass: "clonedInput_2", // class on every section in the group
  sectionPrefix: "phone", // first section is #phone1
  addButton: "#btnAdd_2",
  delButton: "#btnDel_2",
  max: 5,
  labelSelector: ".label_phone", // optional: element whose text shows the number
  labelText: "Phone #", // optional: becomes "Phone #2:"
  removeMessage: "Are you sure you wish to remove this phone number? This cannot be undone.",
});
```

See `legacy/jquery/dynamic-form-bootstrap-4-0-multiple.html` for the matching markup.

## Known limits

Version 1.0 of the plain JavaScript library has none of these limits:

- Only the last section can be removed.
- Removal uses the browser's `confirm()` dialog.
- Settings require editing the file.
- Adding or removing a section is not announced to screen readers.

## License

[MIT](../../LICENSE) © Tristan Denyer
