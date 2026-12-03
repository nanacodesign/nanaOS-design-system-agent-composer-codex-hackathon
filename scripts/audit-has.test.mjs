// node --test scripts/audit-has.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { findings, hasStylesAnotherElement, preludesWithHas, splitCompounds, splitList } from "./audit-has.mjs";

test("a :has() on the styled element passes", () => {
  for (const selector of [
    ".card:has(> .card__media)",
    ".card:has(> .card__media)::before",
    ".tree > .tree__item:has(:focus-visible)",
    ".card > :not(.card__media, :has(~ :not(.card__media)))",
    ":where(.chip):not(n-chip):has(> .chip__end-icon)",
    ".field:is(:has(> .field__error), [data-invalid])",
    '.card[data-click-area="card"]:has([data-card-primary-action]:focus-visible)',
  ]) {
    assert.equal(hasStylesAnotherElement(selector), false, selector);
  }
});

test("a :has() on an ancestor or a sibling of the styled element is a finding", () => {
  for (const selector of [
    ".card:has(> .card__leading) > .card__leading",
    ".card:has(> .card__leading) > :not(.card__media)",
    ":root:has(.dialog-popup[data-open]) .table-of-contents",
    ".section:has(> .block:last-child) + .section",
    ".list > n-hover-card:has(> .list__item:focus-visible) ~ .list__item",
    ".content-layout > .content-layout__section:is([data-section], :has(> .content-layout__block)) > *",
    ":is(.card > .card__content:has(> .card__list) > :not(.card__list), .card .card__row)",
    ".field:not(:has(> .field__label)) > .field__control",
    ".header__nav:has(.button:hover)::before .x",
  ]) {
    assert.equal(hasStylesAnotherElement(selector), true, selector);
  }
});

test("selector lists and compounds split at the top level only", () => {
  assert.deepEqual(splitList('.a:is(.b, .c), .d[data-x="1,2"], .e'), ['.a:is(.b, .c)', '.d[data-x="1,2"]', ".e"]);
  assert.deepEqual(splitCompounds(".a > .b:has(> .c .d) + .e ~ .f .g"), [".a", ".b:has(> .c .d)", ".e", ".f", ".g"]);
});

test("preludes are read inside at-rules, without comments or declarations", () => {
  const css = `
    /* .x:has(.y) .z in a comment */
    .a { color: red; }
    @media (min-width: 10px) {
      .b:has(> .c) > .d, .e:has(.f) { content: ":has(nothing) {"; }
    }
    @container style(--size-context: 16) { .g:has(.h)::after { top: 0; } }
    @scope (.i:has(.j)) { .k { top: 0; } }
  `;
  assert.deepEqual(preludesWithHas(css), [".b:has(> .c) > .d, .e:has(.f)", ".g:has(.h)::after", "@scope (.i:has(.j))"]);
  assert.deepEqual([...findings(css)], [".b:has(> .c) > .d", "@scope (.i:has(.j))"]);
});
