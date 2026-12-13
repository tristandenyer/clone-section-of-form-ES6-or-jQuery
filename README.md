# clone-form: let users add and remove repeated sections of a form

[![npm](https://img.shields.io/npm/v/@tristandenyer/clone-form)](https://www.npmjs.com/package/@tristandenyer/clone-form)
[![CI](https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery/actions/workflows/ci.yml/badge.svg)](https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery/actions/workflows/ci.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Many forms have a part that repeats: "add another person", "add another phone number". clone-form adds and removes those items and renumbers every `id`, `name`, label and ARIA reference in them, so that:

- every label stays connected to its own field, and screen readers read the right one;
- the server receives each item under its own name, such as `people[1][first_name]`.

It has no dependencies, is about 2 KB compressed, and is set up with `data-` attributes or one function call.

**[Live demos](https://tristandenyer.github.io/clone-section-of-form-ES6-or-jQuery/demo/)**: basic form, Bootstrap 5, and the JavaScript API.

## Contents

- [Quick start](#quick-start)
- [Install](#install)
- [Markup](#markup)
- [How renumbering works](#how-renumbering-works)
- [Reading the data on the server](#reading-the-data-on-the-server)
- [JavaScript API](#javascript-api)
- [Accessibility](#accessibility)
- [Styling](#styling)
- [Browser support](#browser-support)
- [Migrating from 0.x](#migrating-from-0x)
- [Older versions](#older-versions)
- [Development](#development)

## Quick start

```html
<form action="/people" method="post">
  <div data-clone-group data-clone-max="5" data-clone-label="person">
    <fieldset data-clone-item>
      <legend>Person <span data-clone-index>1</span></legend>

      <label for="first_name">First name</label>
      <input id="first_name" name="people[0][first_name]" />

      <button type="button" data-clone-remove>Remove this person</button>
    </fieldset>

    <button type="button" data-clone-add>Add a person</button>
  </div>

  <button type="submit">Save</button>
</form>

<script src="https://cdn.jsdelivr.net/npm/@tristandenyer/clone-form@1/dist/clone-form.iife.min.js"></script>
```

No other code is needed. The script sets up every `[data-clone-group]` on the page when it loads.

[Try it in the live demo](https://tristandenyer.github.io/clone-section-of-form-ES6-or-jQuery/demo/), or locally: `npm install`, `npm run build`, `npm run serve`, then open http://127.0.0.1:4173/demo/.

## Install

**npm**, for projects with a bundler (Vite, webpack, esbuild and others):

```sh
npm install @tristandenyer/clone-form
```

```js
import { autoInit } from "@tristandenyer/clone-form";

autoInit(); // sets up every [data-clone-group] on the page
```

Importing the package does nothing by itself, so it is safe to import anywhere. Type definitions are included.

**`<script>` tag**, no build step:

```html
<script src="https://cdn.jsdelivr.net/npm/@tristandenyer/clone-form@1/dist/clone-form.iife.min.js"></script>
```

This sets up every group when the page loads and adds `window.CloneForm` (`CloneForm.cloneGroup`, `CloneForm.autoInit`). For production, pin an exact version (for example `@1.0.0`) and add an `integrity` hash, or host the file yourself.

## Markup

| Attribute                       | Put it on                                    | What it does                                                                                                     |
| ------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `data-clone-group`              | The element that holds the items and buttons | One repeating group. A page can have any number.                                                                 |
| `data-clone-item`               | Each repeated item                           | One item. Without a `<template>`, the first item is the template for new items, as it was when the page loaded.  |
| `data-clone-add`                | A button inside the group                    | Adds an item at the end. Disabled at the maximum.                                                                |
| `data-clone-remove`             | A button inside an item                      | Removes that item, wherever it is. Disabled at the minimum.                                                      |
| `data-clone-index`              | Any element inside an item                   | Its text becomes the item's number: 1, 2, 3…                                                                     |
| `template[data-clone-template]` | Optional, inside the group                   | The template for new items. Use it to start with zero items, or when new items should differ from the first one. |
| `data-clone-min`                | The group                                    | Fewest items. Default `1`. The group is filled up to this number when the page loads.                            |
| `data-clone-max`                | The group                                    | Most items. Default: no limit.                                                                                   |
| `data-clone-label`              | The group                                    | What one item is called in screen reader announcements, such as `person`. Default `item`.                        |

The script stops add and remove buttons from submitting the form. Give them `type="button"` anyway, so they also don't submit the form if the script fails to load.

Starting with no items, from a `<template>`:

```html
<div data-clone-group data-clone-min="0" data-clone-max="3" data-clone-label="phone number">
  <template data-clone-template>
    <div data-clone-item>
      <label for="phone">Phone <span data-clone-index>1</span></label>
      <input id="phone" name="phones[0]" type="tel" />
      <button type="button" data-clone-remove>Remove</button>
    </div>
  </template>
  <button type="button" data-clone-add>Add a phone number</button>
</div>
```

New items are inserted after the last item, or where the `<template>` is when the group is empty.

Items that the server already rendered (for example after a validation error) are renumbered on page load, as long as they have the same structure as the template.

Nested groups (a group inside an item of another group) are not supported yet.

## How renumbering works

After every add and remove, each item is renumbered from the template. For item number _n_:

| In the template                                                           | Item 1                  | Item 2                  | Item 3                  |
| ------------------------------------------------------------------------- | ----------------------- | ----------------------- | ----------------------- |
| `id="first_name"`                                                         | `first_name`            | `first_name-2`          | `first_name-3`          |
| `for`, `list`, `aria-describedby`, `aria-labelledby`, other id references | follow the `id`         | follow the `id`         | follow the `id`         |
| `name="people[0][first_name]"` (has an index)                             | `people[0][first_name]` | `people[1][first_name]` | `people[2][first_name]` |
| `name="email"` (no index)                                                 | `email`                 | `email-2`               | `email-3`               |
| `<span data-clone-index>`                                                 | `1`                     | `2`                     | `3`                     |

- Only the first `[number]` in a name changes, so `people[0][phones][0]` becomes `people[1][phones][0]`.
- References to ids **outside** the item, such as a shared help text, are left as they are.
- When an item in the middle is removed, the items after it move up: item 3 becomes item 2, with all its names and ids, and keeps what the user typed.
- To use different names, pass a [`rename`](#options) function.

New items start with the values written in the HTML (`value`, `checked`, `selected`), not with what the user typed into item 1. If a field has `value="United States"`, every new item starts with it.

## Reading the data on the server

With names like `people[0][first_name]`, most servers build a list for you:

| Server                                                | What you get                                                                                              |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| PHP                                                   | `$_POST['people']` is an array of arrays.                                                                 |
| Ruby on Rails                                         | `params[:people]` is a hash with keys `"0"`, `"1"`…; use `params[:people].values`.                        |
| Express with `express.urlencoded({ extended: true })` | `req.body.people` is an array of objects.                                                                 |
| Django, Flask, ASP.NET Core and others                | Read the keys yourself, or use names without an index (`email`, `email-2`) and loop until one is missing. |

Example with Express:

```js
app.post("/people", express.urlencoded({ extended: true }), (req, res) => {
  for (const person of req.body.people ?? []) {
    console.log(person.first_name, person.country);
  }
  res.redirect("/people");
});
```

## JavaScript API

```ts
import { cloneGroup, autoInit } from "@tristandenyer/clone-form";

const element = document.querySelector("#people");
const group = cloneGroup(element, {
  max: 5,
  label: "person",
  confirmRemove: (item, index) => confirm(`Remove person ${index + 1}?`),
});

group.add(); // adds an item; returns it, or null at the maximum
await group.remove(0); // removes item 1; resolves to true if it was removed
group.items; // the current items, in order
group.destroy(); // stops listening; the items stay on the page

element.addEventListener("clone:add", (event) => {
  const { item, index } = event.detail;
  item.querySelector("input")?.setAttribute("data-new", "");
});
```

### Options

Options override the matching `data-` attributes.

| Option          | Type                                           | Default       | Meaning                                                                                                    |
| --------------- | ---------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `min`           | `number`                                       | `1`           | Fewest items.                                                                                              |
| `max`           | `number`                                       | no limit      | Most items.                                                                                                |
| `label`         | `string`                                       | `"item"`      | Name of one item in announcements.                                                                         |
| `focus`         | `boolean`                                      | `true`        | Move keyboard focus after adding and removing.                                                             |
| `confirmRemove` | `(item, index) => boolean \| Promise<boolean>` | none          | Asked before removing. Return `false` to keep the item. Works with a custom dialog that returns a promise. |
| `messages`      | `{ added?, removed?, limit? }`                 | English texts | Functions that return the announcement texts, for other languages.                                         |
| `rename`        | `(value, index, attribute) => string`          | see above     | Replaces the renumbering rule. `index` starts at 0; `attribute` is `"id"` or `"name"`.                     |

`autoInit(root?, options?)` sets up every `[data-clone-group]` inside `root` (default: `document`) and returns the groups. Calling `cloneGroup` again on an element that is already set up returns the same group.

### Events

Both events bubble, so you can listen on the group, the form or `document`.

| Event          | When                     | `event.detail`                                          |
| -------------- | ------------------------ | ------------------------------------------------------- |
| `clone:add`    | After an item is added   | `{ item, index, group }`                                |
| `clone:remove` | After an item is removed | `{ item, index, group }`; `index` is where the item was |

Items added at page load to reach `min` do not fire `clone:add`.

## Accessibility

- Labels, `aria-describedby`, `aria-labelledby` and the other id references are renumbered with the ids they point to, so every field keeps its label and help text.
- After **add**, focus moves to the first field of the new item.
- After **remove**, focus moves to the first field of the item that took its place, or of the previous item, or to the add button. Focus is only moved if it was inside the removed item or would otherwise be lost.
- A hidden live region announces "Added person 3.", "Removed person 2." and "Maximum of 5 reached." to screen reader users. Change the texts with `messages`.
- Add and remove buttons are real `disabled` buttons at the limits.
- Put each item in a `<fieldset>` with a `<legend>` that contains `data-clone-index`, so screen readers say "Person 2" when entering it.

The demo is tested with [axe-core](https://github.com/dequelabs/axe-core) (WCAG 2 A and AA) in Chrome, Firefox and WebKit on every change.

## Styling

clone-form adds no visible styles. Hooks you can use:

- `[data-clone-group][data-clone-count="3"]`: the current number of items.
- `[data-clone-add]:disabled`, `[data-clone-remove]:disabled`: buttons at the limits.
- `[data-clone-item] + [data-clone-item]`: every item after the first. A CSS animation on this selector runs when an item is added.

`demo/index.html` with `css/demo.css`, and `demo/bootstrap.html` with Bootstrap 5, show two ways to style it.

## Browser support

Browsers released since 2020: Chrome and Edge 80+, Firefox 74+, Safari 14+. Internet Explorer is not supported.

## Migrating from 0.x

| 0.x                                                     | 1.0                                                                                |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `<div id="entry1" class="clonedInput">`                 | `<div data-clone-item>` inside a `<div data-clone-group>`                          |
| `id="btnAdd"`, `id="btnDel"`                            | `data-clone-add`, and `data-clone-remove` in each item                             |
| `class="heading-reference"` with text "Entry #2"        | `<span data-clone-index>` inside your own heading                                  |
| `MAX_SECTIONS` in the file                              | `data-clone-max` or the `max` option                                               |
| Only the last section can be removed, after `confirm()` | Any item can be removed; `confirmRemove` is optional                               |
| Names `first_name`, `ID2_first_name`, `ID3_first_name`  | `people[0][first_name]`, `people[1][first_name]`… or `first_name`, `first_name-2`… |
| Ids `first_name`, `ID2_first_name`                      | `first_name`, `first_name-2`                                                       |

Update the server code that reads the fields: the names are different.

## Older versions

- [`ES6-JavaScript/`](ES6-JavaScript/): the 0.x plain JavaScript script. Bug fixes only. `npm install @tristandenyer/clone-form@legacy`.
- [`jQuery/`](jQuery/): the jQuery version, for jQuery 3.x and 4.x. Bug fixes only.

Each folder's README lists its demo pages. Changes are in [CHANGELOG.md](CHANGELOG.md).

## Development

Requires Node.js 22.13 or later (`.nvmrc` pins 26).

```sh
npm install
npx playwright install   # first time only: downloads the test browsers
npm run build
npm run serve            # http://127.0.0.1:4173/demo/index.html
```

| Command                 | What it does                                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm run build`         | Builds `dist/`: ESM, `<script>` build (plain and minified), type definitions.                                        |
| `npm test`              | Unit tests (Vitest, simulated browser). About 2 seconds.                                                             |
| `npm run test:e2e`      | Builds, then runs every demo page in Chrome, Firefox and WebKit (Playwright) with an accessibility check (axe-core). |
| `npm run lint`          | Finds code errors (ESLint, typescript-eslint).                                                                       |
| `npm run format`        | Formats code and Markdown (Prettier). `npm run format:check` only reports.                                           |
| `npm run typecheck`     | Type-checks the library, the tests and the 0.x script (TypeScript 6.0).                                              |
| `npm run check:package` | Checks the package's exports and types (publint, Are the Types Wrong).                                               |
| `npm run size`          | Fails if a build grows past 3 KB compressed (size-limit).                                                            |
| `npm run site`          | Builds the demo site in `_site/` and checks that every local link works. GitHub Pages deploys it from `master`.      |
| `npm run check`         | All of the above. GitHub runs the same checks on every pull request.                                                 |

Releases: create a GitHub release whose tag matches `package.json` (for example `v1.0.0`). The release workflow runs every check and publishes to npm with provenance.

Bug reports and pull requests are welcome in [GitHub Issues](https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery/issues).

## Credits

Based on Charlie Griefer's [original jQuery clone plugin](https://web.archive.org/web/20190131144125/http://charlie.griefer.com/blog/2009/09/17/jquery-dynamically-adding-form-elements/) (2009). Thanks to Dan, Jay and Christiaan for fixes over the years (see [CHANGELOG.md](CHANGELOG.md)).

## License

[MIT](LICENSE) © Tristan Denyer
