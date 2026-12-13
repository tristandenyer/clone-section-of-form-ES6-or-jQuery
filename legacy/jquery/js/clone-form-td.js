/*
Author: Tristan Denyer (based on Charlie Griefer's original clone code, and some great help from Dan - see his comments in blog post)
GitHub repo: https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery/tree/master/legacy/jquery
Ver: 0.9.6.0
Last updated: Dec 13, 2026

The MIT License (MIT)

Copyright (c) 2011 Tristan Denyer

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
  Every new section is copied from the first one (#entry1), never from the last
  section, so a mistake in one copy is not passed on. Inside the copy, every
  `id`, label `for`, `name`, `aria-describedby`, `aria-labelledby` and
  `aria-controls` gets the prefix "ID<number>_". Example: in section 2,
  id="first_name" becomes id="ID2_first_name", and its <label for="first_name">
  becomes for="ID2_first_name". You do not need to list your fields here.

  All typed values, checked boxes, checked radios and chosen options are cleared.
  An element with the class "heading-reference" gets the text "Entry #<number>".

  Works with jQuery 3.x and 4.x.
*/
$(function () {
  // The most sections a user can have, counting the first one.
  var MAX_SECTIONS = 5;
  var LIMIT_LABEL = "You've reached the limit";
  var ID_REFERENCE_ATTRIBUTES = ["aria-describedby", "aria-labelledby", "aria-controls"];
  // Input types whose `value` is set by the page author and must not be cleared.
  var KEEP_VALUE_TYPES = ["checkbox", "radio", "hidden", "button", "submit", "reset", "image"];

  var $btnAdd = $("#btnAdd");
  var $btnDel = $("#btnDel");
  var $firstSection = $("#entry1");
  if (!$btnAdd.length || !$btnDel.length || !$firstSection.length) return;

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var speed = reduceMotion ? 0 : "slow";

  // <button> shows its text; <input type="button"> shows its value.
  function getButtonLabel($button) {
    return $button.is("input") ? $button.val() : $button.text();
  }
  function setButtonLabel($button, text) {
    if ($button.is("input")) {
      $button.val(text);
    } else {
      $button.text(text);
    }
  }
  var addLabel = getButtonLabel($btnAdd);

  function countSections() {
    return $(".clonedInput").length;
  }

  function renumberSection($section, newNum) {
    var prefix = "ID" + newNum + "_";
    $section.attr("id", "entry" + newNum);
    $section.find("[id]").each(function () {
      this.id = prefix + this.id;
    });
    $section.find("label[for]").each(function () {
      this.htmlFor = prefix + this.htmlFor;
    });
    $.each(ID_REFERENCE_ATTRIBUTES, function (_, attr) {
      $section.find("[" + attr + "]").each(function () {
        var ids = String($(this).attr(attr)).trim().split(/\s+/);
        $(this).attr(
          attr,
          $.map(ids, function (id) {
            return prefix + id;
          }).join(" ")
        );
      });
    });
    $section.find("input[name], select[name], textarea[name], button[name]").each(function () {
      this.name = prefix + this.name;
    });
    $section.find(".heading-reference").text("Entry #" + newNum);
  }

  function clearSection($section) {
    $section.find("input").each(function () {
      var type = (this.type || "").toLowerCase();
      if (type === "checkbox" || type === "radio") {
        this.checked = false;
      } else if ($.inArray(type, KEEP_VALUE_TYPES) === -1) {
        this.value = "";
      }
    });
    $section.find("textarea").val("");
    $section.find("select").each(function () {
      var hasDefault = false;
      $.each(this.options, function (_, option) {
        option.selected = option.defaultSelected;
        if (option.defaultSelected) hasDefault = true;
      });
      if (!hasDefault) this.selectedIndex = this.multiple ? -1 : 0;
    });
  }

  function updateButtons(num) {
    $btnDel.prop("disabled", num <= 1);
    if (num >= MAX_SECTIONS) {
      $btnAdd.prop("disabled", true);
      setButtonLabel($btnAdd, LIMIT_LABEL);
    } else {
      $btnAdd.prop("disabled", false);
      setButtonLabel($btnAdd, addLabel);
    }
  }

  $btnAdd.on("click", function () {
    var num = countSections();
    if (num >= MAX_SECTIONS) return;
    var newNum = num + 1;
    var $newSection = $firstSection.clone();

    renumberSection($newSection, newNum);
    clearSection($newSection);

    $newSection.hide();
    $("#entry" + num).after($newSection);
    $newSection.fadeIn(speed);
    updateButtons(newNum);
    $newSection.find("input:not([type=hidden]), select, textarea").not(":disabled").first().trigger("focus");
  });

  $btnDel.on("click", function () {
    var num = countSections();
    if (num <= 1) return false;
    if (confirm("Are you sure you wish to remove Entry #" + num + "? This cannot be undone.")) {
      $("#entry" + num).slideUp(speed, function () {
        $(this).remove();
        updateButtons(num - 1);
        // The remove button may now be disabled, so move focus somewhere usable.
        ($btnDel.prop("disabled") ? $btnAdd : $btnDel).trigger("focus");
      });
    }
    return false;
  });

  updateButtons(countSections());
});
