# clone-form: let users add and remove repeated sections of a form

[![npm](https://img.shields.io/npm/v/@tristandenyer/clone-form)](https://www.npmjs.com/package/@tristandenyer/clone-form)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Many forms need a part that repeats: "add another person", "add another phone number". This script adds an **add** button and a **remove** button to such a form. Each new section is an empty copy of the first one, and every `id`, `name` and label in it is renumbered, so:

- each label stays connected to its own input, and screen readers read the right label;
- the server receives each section's fields under different names.

Two versions do the same job:

| Version                                                         | Dependencies      | Status                                         |
| --------------------------------------------------------------- | ----------------- | ---------------------------------------------- |
| [Plain JavaScript](ES6-JavaScript/) (`ES6-JavaScript/index.js`) | none              | Active. On npm as `@tristandenyer/clone-form`. |
| [jQuery](jQuery/) (`jQuery/js/clone-form-td.js`)                | jQuery 3.x or 4.x | Maintenance only: bug and security fixes.      |

## Contents

- [Demos](#demos)
- [Install](#install)
- [Quick start](#quick-start)
- [How it works](#how-it-works)
- [Field names on the server](#field-names-on-the-server)
- [Settings](#settings)
- [Supported fields](#supported-fields)
- [Accessibility](#accessibility)
- [Browser support](#browser-support)
- [Several independent groups (jQuery)](#several-independent-groups-jquery)
- [Known limits](#known-limits)
- [Roadmap](#roadmap)
- [Contributing and support](#contributing-and-support)

## Demos

Clone the repo and serve it with any static web server, for example:

```sh
git clone https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery.git
cd clone-section-of-form-ES6-or-jQuery
python3 -m http.server 8080
```

Then open:

| Page                                                                                                     | Shows                                                       |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [`ES6-JavaScript/demo.html`](ES6-JavaScript/demo.html)                                                   | Plain JavaScript, Bootstrap 4.6 CSS                         |
| [`jQuery/dynamic-form.html`](jQuery/dynamic-form.html)                                                   | jQuery, no CSS framework                                    |
| [`jQuery/dynamic-form-bootstrap-4-0.html`](jQuery/dynamic-form-bootstrap-4-0.html)                       | jQuery, Bootstrap 4.6 CSS                                   |
| [`jQuery/dynamic-form-bootstrap-3-0.html`](jQuery/dynamic-form-bootstrap-3-0.html)                       | jQuery, Bootstrap 3.4 CSS                                   |
| [`jQuery/dynamic-form-bootstrap-4-0-multiple.html`](jQuery/dynamic-form-bootstrap-4-0-multiple.html)     | jQuery, two groups that repeat independently (email, phone) |
| [`jQuery/dynamic-form-bootstrap-3-3-4-multiple.html`](jQuery/dynamic-form-bootstrap-3-3-4-multiple.html) | Same as above, Bootstrap 3.4 CSS                            |

Opening the files directly from disk (`file://`) also works.

## Install

### Plain JavaScript, from npm

```sh
npm install @tristandenyer/clone-form
```

```js
// Runs once on import and connects to the markup described below.
import "@tristandenyer/clone-form";
```

The package has no exports. Importing it is enough.

### Plain JavaScript, with a `<script>` tag

Copy `ES6-JavaScript/index.js` into your project and load it at the end of `<body>`:

```html
<script src="/js/clone-form.js"></script>
```

### jQuery

Copy `jQuery/js/clone-form-td.js` into your project and load it after jQuery:

```html
<script
  src="https://code.jquery.com/jquery-4.1.0.min.js"
  integrity="sha384-UGSi5euAzE1p4sK41+yKs3vtdPcidmaW6fY2NUITZkjIPyMVUUYB/BV4A5Oa8uu2"
  crossorigin="anonymous"
></script>
<script src="/js/clone-form-td.js"></script>
```

## Quick start

Both versions look for the same markup:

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

The plain JavaScript file also has `SECTION_CLASS` (`"clonedInput"`) and `SECTION_ID_PREFIX` (`"entry"`).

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
- The jQuery version skips its fade and slide animations when the user has turned on "reduce motion" in their system settings.
- Group checkboxes and radios with `<fieldset>` and `<legend>`, or with `role="group"` and `aria-labelledby`, as in the quick start. The demos show both.

The demo pages are checked with [axe-core](https://github.com/dequelabs/axe-core) against WCAG 2 A and AA.

## Browser support

- Plain JavaScript: current versions of Chrome, Edge, Firefox and Safari. Internet Explorer is not supported.
- jQuery: the browsers that jQuery 3.x or 4.x support.

## Several independent groups (jQuery)

`jQuery/js/clone-form-td-multiple.js` sets up more than one repeating group on a page, each with its own buttons and limit. Each group is one call at the bottom of the file:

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

See `jQuery/dynamic-form-bootstrap-4-0-multiple.html` for the matching markup.

## Known limits

These are planned for version 1.0 (see [Roadmap](#roadmap)):

- Only the last section can be removed.
- Removal uses the browser's `confirm()` dialog.
- One group per page in the plain JavaScript version.
- Settings require editing the file; the npm package cannot be configured.
- Adding or removing a section is not announced to screen readers.

## Roadmap

Version 1.0 of the plain JavaScript version will be a configurable library: `cloneGroup(element, options)`, settings in `data-` attributes, removal of any section, array-style field names (`people[1][first_name]`), events, screen reader announcements, and TypeScript types. The full plan is in [MODERNIZATION_PLAN.md](MODERNIZATION_PLAN.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Contributing and support

Bug reports and pull requests are welcome in [GitHub Issues](https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery/issues).

### Development

Requires Node.js 22.13 or later (`.nvmrc` pins 26).

```sh
npm install
npx playwright install   # first time only: downloads the test browsers
npm run serve            # demos at http://127.0.0.1:4173/ES6-JavaScript/demo.html
```

| Command             | What it does                                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`          | Unit tests for the plain JavaScript version (Vitest, simulated browser). About 1 second.                                               |
| `npm run test:e2e`  | Every demo page in Chrome, Firefox and WebKit (Playwright), with an accessibility check (axe-core, WCAG 2 A and AA). About 45 seconds. |
| `npm run lint`      | Finds code errors (ESLint).                                                                                                            |
| `npm run format`    | Formats code and Markdown (Prettier). `npm run format:check` only reports.                                                             |
| `npm run typecheck` | Type-checks `ES6-JavaScript/index.js` from its JSDoc comments (TypeScript).                                                            |
| `npm run check`     | All of the above. GitHub runs the same checks on every pull request.                                                                   |

The `package.json` at the root is only for these tools and is never published. The npm package is `ES6-JavaScript/`.

## Credits

Based on Charlie Griefer's [original jQuery clone plugin](https://web.archive.org/web/20190131144125/http://charlie.griefer.com/blog/2009/09/17/jquery-dynamically-adding-form-elements/) (2009). Thanks to Dan, Jay and Christiaan for fixes over the years (see [CHANGELOG.md](CHANGELOG.md)).

## License

[MIT](LICENSE) © Tristan Denyer
