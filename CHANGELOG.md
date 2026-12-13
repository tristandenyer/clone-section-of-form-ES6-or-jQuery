# Changelog

## Unreleased

- CI and release workflows retry the browser install up to 3 times, so a short outage of the runner's package servers no longer fails the run.
- Security: GitHub Actions pinned to commit hashes; workflows no longer keep the git token after checkout; the release workflow installs an exact npm version; `SECURITY.md` explains how to report a vulnerability privately.

## 1.0.0 (2026-12-13)

A new library that replaces the 0.x script. See "Migrating from 0.x" in the README: markup and field names change.

### Added

- Set up with `data-` attributes (`data-clone-group`, `data-clone-item`, `data-clone-add`, `data-clone-remove`, `data-clone-index`) or with `cloneGroup(element, options)`. Any number of groups per page.
- Remove any item, not only the last one. The items after it are renumbered and keep what the user typed.
- Array-style names: `people[0][first_name]` becomes `people[1][first_name]`, which PHP, Rails and Express read as a list.
- Optional `<template data-clone-template>`, `min` (including 0) and `max`.
- New items start with the default values written in the HTML.
- Screen reader announcements in a live region; focus moves to the new item, and after a removal to the next item.
- `clone:add` and `clone:remove` events; `confirmRemove`, `messages`, `rename` and `focus` options.
- ESM build with no side effects, `<script>` build that sets up groups by itself, TypeScript types. About 2 KB compressed.
- Release workflow that publishes to npm with provenance.

### Fixed

- `cloneGroup()` failed on an element that did not have the `data-clone-group` attribute.

### Changed

- The repo root is now the npm package. The 0.x script in `ES6-JavaScript/` is published under the npm tag `legacy`.
- New demos in `demo/`: a basic form, a Bootstrap 5 example and a JavaScript API example.
- Removed `clone-demo-rollup-js/`, which used Rollup 1 and plugins that are no longer maintained.
- Moved the older versions: `jQuery/` is now `legacy/jquery/`, and `ES6-JavaScript/` is now `legacy/es6/`.

## ES6 0.1.5-alpha and jQuery 0.9.6.0 (2026-12-13)

### Fixed

- Radio buttons in a copied section all got the same `id`, so their labels pointed at the wrong button. Each radio now gets its own `id`.
- Checkbox labels in a copied section still pointed at the checkboxes in section 1 (ES6 version). Clicking "Apple" in section 2 toggled the box in section 1.
- The Twitter field in a copied section kept its original `id` and `name` and kept the typed value (ES6 version).
- In the "multiple" demos, both groups gave their labels the same `id` (`ID2_reference`).
- "You've reached the limit" never showed on `<button>` elements; the scripts set `value`, which a `<button>` does not display.
- After removing a section, keyboard focus was left on a disabled button.
- The ES6 script threw an error when the page did not have `#btnAdd`, `#btnDel` or `#entry1`. It now does nothing on such pages.

### Changed

- Both scripts now renumber every `id`, `for`, `name`, `aria-describedby`, `aria-labelledby` and `aria-controls` inside a copied section. You no longer list each field in the script. Field names come out the same as before (`ID2_first_name`).
- New sections are copied from the first section, not the last one.
- Focus moves to the first field of a new section.
- The jQuery scripts work with jQuery 3.x and 4.x, and skip animations when the user has turned on "reduce motion".

### Security

- Demo pages now load jQuery 4.1.0 (was 1.11.2 and 3.2.1, both with known cross-site scripting flaws). The bundled `jquery-1.11.2.min.js` and the `document.write` fallback are removed.
- Demo pages no longer load Bootstrap's JavaScript (Bootstrap 3.3.4 and 4.0.0 have known cross-site scripting flaws; the demos never used it). Bootstrap CSS is now 3.4.1 or 4.6.2.
- Every CDN file is loaded with an `integrity` hash.

### Demo pages

- Fixed invalid HTML: `<h2>` closed with `</h1>`, `name` on `<h2>`, `<legend>` outside a `<fieldset>`, a `<fieldset>` that crossed the section boundary, duplicate `id`s.
- Checkbox and radio groups now have a group label that screen readers announce.
- Text color contrast now meets WCAG AA (4.5:1). Pages declare `lang="en"`.
- Dead links point to archived copies; `http://` links changed to `https://`.
- New look for all demo pages, from one shared stylesheet (`css/demo.css`). It replaces the inline styles and `css/styles.css`, which pointed to a background image that was not in the repo.
- The ES6 demo's "see other demo" link pointed to a file that does not exist in its folder.

## Earlier jQuery versions (2012–2015)

Moved here from the no-framework demo page.

### jQuery 0.9.4.3

- Library: jQuery 1.11.2
- Added support for cloning multiple form elements independently. [See demo.](jQuery/dynamic-form-bootstrap-3-3-4-multiple.html)

### jQuery 0.9.4.1

- added MIT License
- Ran QUnit, all tests passed

### jQuery 0.9.4

- Comments cleanup: updated comments to make more sense
- fixed 'Unreachable "$" after "return" error on line 74

### jQuery 0.9.3

- Library: jQuery 1.9.1
- Code cleanup: Removed divs from form and moved their IDs to the input/select. (thanks, Dan!)
- Above code cleanup also removed the issue of having duplicated unique IDs by using class instead.
- Added checkboxes to the demo.
- Added a unique scalable header to each section (thanks, Dan!)
- General CSS cleanup.

### jQuery 0.9.2

- Library: jQuery 1.9.1
- Converted .val('') to use .val([]) as per Dan's comment/suggestion.
- Added .val([]) to the radio buttons so that they don't show pre-selected.
- Restyled the demo form. The CSS styling is still broken up (commented) into 'necessary' and 'unnecessary' styles so you can easily and quickly remove my styles and import the basic form into your project.
- Added Retina (hi-res) media queries for background image. Just for fun.
- Added HTML5 placeholder/watermark to email textarea.
- Changed demo to allow for pinch to zoom out/in on mobile devices.

### jQuery 0.9.1

- Library: jQuery 1.8.3
- Fixed 'add' button bug found by Jay. The bug was: if you added sections until it maxed out, then removed one or all, the 'add' button would not return to enabled state.
- Added the .prop() method to the 'add' button to switch the value when maxed out, Demo says "You've reached the limit" when you add 4 sections to reach the max. Removing a section converts value back to "add section".

### jQuery 0.9

- Library: jQuery 1.8.2
- Cleaned up the JS (a little) using JSLint
- Now using HTML5
- No more tables! Basic form structure from [pea.rs](https://pea.rs/)
- Added 2 animations: fadeIn (on Add click event) and slideUp (on Remove click event)
- Added confirmation alert for Remove click event (Raw version. I recommend using a good jQuery modal/dialog box for this.)
- Added radio buttons.
- Added two form elements outside the duplicating area: 'notes' and the agreement checkbox.
- The form is responsive - breakpoint is at 600px.
- Changed "email_address_officer" to "email_address"
- You don't need any of the included CSS for the form to work, but I did add HTML5 Boilerplate 'form reset' CSS to make things behave/render better.
- HTML + JS tested: IE7+, Firefox, Safari, Chrome. (Obviously the responsive part of the form does not work in IE.)

### jQuery 0.8

- Library: jQuery 1.8.0
- Tested - no known issues.

### jQuery 0.7

- Library: jQuery 1.7.1
- Issue with "remove" button staying grayed out is fixed thanks to Christiaan.

### jQuery 0.6

- Updated to use jQuery 1.5.2, but anything above this version breaks the "remove" button (it remains greyed out.)
