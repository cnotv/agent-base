---
name: ui
description: >-
  Use when adding or changing user interface — "add a checkbox", "add a toggle",
  "label this option", "add a hint", "add a tooltip", "build a settings panel", "tidy this
  form", "shorten the text". Covers the wording and length of control labels, explanations in
  tooltips, folded sections and the colour of popup arrows.
---

# UI

Interface text is read at a glance. Keep controls short and move explanation out of the way.

## Explanations go in tooltips

- **No walls of text.** A sentence that explains, warns or hints goes in a tooltip behind an icon
  (an info or alert icon beside the title or control it is about), never as a paragraph in a
  panel, sidebar, toolbar or form. This covers empty states, demo notices and reasons why an
  action is unavailable.
- What must be reachable from the explanation, such as a documentation link, is the icon itself,
  so it works by keyboard too.
- **Secondary sections start folded** and show how many entries they hold on their title.
- Before finishing, look at the screenshot: any paragraph of interface text moves into a tooltip.

## Popup arrows

- Colour a tooltip, popover or menu arrow the way its body is coloured: the same background
  class on an HTML element (for Radix and Reka, the arrow `as-child` with a `span`), never an SVG
  `fill`. Dark mode browser extensions recolour a fill differently from a background.

## Checkboxes

- **A checkbox label is at most 12 characters.** "Auto apply", not "Auto apply the code to the
  editor".
- Longer explanation goes in a tooltip on the label or in a collapsed section, never beside the
  control.
- Go past 12 only when no shorter word keeps the meaning, and say so in the pull request.
