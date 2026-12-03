import assert from "node:assert/strict";
import { test } from "node:test";
import { renderConfiguration } from "../src/patterns/configuration/configuration.mjs";

// The region's label is its accessible name, and with showLabel also
// its visible title, which then names the group.

test("by default the label names the group and nothing is shown", () => {
  const markup = renderConfiguration({ label: "Configuration", content: "<n-field></n-field>" });
  assert.match(markup, /role="group" aria-label="Configuration"/);
  assert.doesNotMatch(markup, /configuration__title|aria-labelledby/);
});

test("showLabel renders the label as the first row and names the group by it", () => {
  const markup = renderConfiguration({ label: "Configuration", showLabel: true, titleId: "settings-title", size: "14", content: "<n-field></n-field>" });
  assert.match(markup, /role="group" aria-labelledby="settings-title" data-size="14"/);
  assert.doesNotMatch(markup, /aria-label=/);
  assert.match(markup, /^<div[^>]*>\n<span class="configuration__title" id="settings-title">Configuration<\/span>\n<n-field>/);
});

test("a shown title without an id gets a unique one, and its text is escaped", () => {
  const first = renderConfiguration({ label: "A & B", showLabel: true });
  const second = renderConfiguration({ label: "A & B", showLabel: "true" });
  const id = (markup) => markup.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(id(first) && id(second) && id(first) !== id(second));
  assert.match(first, />A &amp; B<\/span>/);
});
