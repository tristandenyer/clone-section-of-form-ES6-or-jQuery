# @tristandenyer/clone-form 0.x (legacy)

[![npm](https://img.shields.io/npm/v/@tristandenyer/clone-form)](https://www.npmjs.com/package/@tristandenyer/clone-form)

Let users add and remove repeated sections of a form ("add another person"), with no dependencies. Each new section is an empty copy of the first one, and every `id`, `name`, label `for` and `aria-*` reference in it is renumbered, so labels stay connected to their own inputs and the server receives each section separately.

> **This is the 0.x script.** Version 1.0 replaces it with a configurable library: any item can be removed, several groups per page, setup with `data-` attributes, TypeScript types. See the [main README](https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery#readme). 0.x gets bug fixes only and is published under the npm tag `legacy`.

## Install

```sh
npm install @tristandenyer/clone-form@legacy
```

```js
// Runs once on import and connects to the markup below. The package has no exports.
import "@tristandenyer/clone-form";
```

Or copy `index.js` into your project and load it at the end of `<body>`.

## Markup

```html
<form action="/people" method="post">
  <div id="entry1" class="clonedInput">
    <h2 class="heading-reference">Entry #1</h2>
    <label for="first_name">First name</label>
    <input id="first_name" name="first_name" type="text" />
  </div>

  <button type="button" id="btnAdd">Add person</button>
  <button type="button" id="btnDel">Remove last person</button>
</form>
```

- `#entry1.clonedInput`: the section to copy. Put any fields inside.
- `#btnAdd`, `#btnDel`: the add and remove buttons.
- `.heading-reference` (optional): becomes "Entry #2", "Entry #3"… in each copy.

If any of the required elements is missing, the script does nothing.

## What the user gets

- Section 2 has `id="ID2_first_name"`, `name="ID2_first_name"` and `<label for="ID2_first_name">`. Section 1 keeps its original names.
- New sections are empty: text cleared, checkboxes and radios unchecked, `<select>` back to its default.
- Focus moves to the first field of a new section.
- At 5 sections (`MAX_SECTIONS` at the top of `index.js`) the add button is disabled and reads "You've reached the limit".
- Remove asks for confirmation, then removes the last section.

## Browser support

Current Chrome, Edge, Firefox and Safari. Internet Explorer is not supported.

## Moving to 1.0

See "Migrating from 0.x" in the [main README](https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery#migrating-from-0x).

## License

MIT © Tristan Denyer
