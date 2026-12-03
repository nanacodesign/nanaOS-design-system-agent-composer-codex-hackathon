import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as sass from "sass";

// A :has() argument in the Surface rule holds compound selectors
// only. When one nests a complex selector (a combinator inside :not(),
// :where() or :is()), WebKit re-checks every anchor on every DOM change:
// typing in a search took 6 s per key on a long page.

const root = new URL("../", import.meta.url);
const css = sass.compile(new URL("src/rules/_surface-elevation.rules.scss", root).pathname, { style: "expanded" }).css;

function hasArguments(text) {
  const found = [];
  for (let at = text.indexOf(":has("); at >= 0; at = text.indexOf(":has(", at + 5)) {
    let depth = 0;
    for (let index = at + 4; index < text.length; index += 1) {
      if (text[index] === "(") depth += 1;
      else if (text[index] === ")" && --depth === 0) { found.push(text.slice(at + 5, index)); break; }
    }
  }
  return found;
}

// A combinator inside parentheses: >, +, ~, or a descendant space that is not
// list punctuation.
function nestedComplex(argument) {
  let depth = 0;
  for (let index = 0; index < argument.length; index += 1) {
    const char = argument[index];
    if (char === "(") depth += 1;
    else if (char === ")") depth -= 1;
    else if (depth > 0 && /[>+~]/.test(char)) return argument.slice(Math.max(0, index - 40), index + 40);
    else if (depth > 0 && char === " " && !/[,(\s]/.test(argument[index - 1]) && !/[,)\s]/.test(argument[index + 1])) return argument.slice(Math.max(0, index - 40), index + 40);
  }
  return null;
}

test("every :has() argument in the Surface rule nests no complex selector", () => {
  const selectors = css.match(/[^{}]+(?=\{)/g).filter(selector => selector.includes(":has("));
  const ladder = selectors.filter(selector => selector.includes("[data-surface-part]"));
  assert.ok(ladder.length >= 14, `the Light ladder compiles (7 depths outside and inside @scope), found ${ladder.length}`);
  for (const selector of selectors) {
    for (const argument of hasArguments(selector)) {
      assert.equal(nestedComplex(argument), null, `complex selector nested in :has(${argument.slice(0, 80)}...)`);
    }
  }
});

// An engine sorts a rule by a simple selector of its subject. A
// ladder subject that is only a :where() list sorts under nothing, so the rule
// is tested on every element, and WebKit resolves a rule's @scope for each
// element it tests: two thirds of a style recalculation on a long page.
function subject(selector) {
  let depth = 0;
  let start = 0;
  for (let index = 0; index < selector.length; index += 1) {
    const char = selector[index];
    if (char === "(" || char === "[") depth += 1;
    else if (char === ")" || char === "]") depth -= 1;
    else if (depth === 0 && /[\s>+~]/.test(char)) start = index + 1;
  }
  return selector.slice(start);
}

function selectorList(text) {
  const selectors = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === "(" || char === "[") depth += 1;
    else if (char === ")" || char === "]") depth -= 1;
    else if (char === "," && depth === 0) { selectors.push(text.slice(start, index).trim()); start = index + 1; }
  }
  selectors.push(text.slice(start).trim());
  return selectors;
}

test("every scoped rule names a key on its subject, and each ladder rule carries all four", () => {
  const parse = text => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(match => ({ selectors: selectorList(match[1].trim()), body: match[2] }));
  const key = selector => subject(selector).match(/^(\[data-surface\]|n-card|n-code|n-accordion|n-tag|\.tag)(?=[:\[.]|$)/)?.[1];

  // The ladder: a base and 7 Light and 7 Dark depths, outside and inside @scope.
  const depths = parse(css).filter(rule => /--nanaos-internal-surface-(light|dark):/.test(rule.body) && rule.selectors.some(selector => selector.includes("[data-surface-part]")));
  const ladder = depths.filter(rule => rule.selectors.map(key).join(" ") === "[data-surface] n-card n-code n-accordion");
  assert.equal(ladder.length, 30, "the keyed ladder compiles to 15 rules outside @scope and 15 inside");
  // The one rule left is the shared base on every surface, which is not scoped.
  assert.equal(depths.length - ladder.length, 1, "no ladder depth is left without its four keys");

  // Inside @scope every rule is keyed: WebKit resolves the scope per element tested.
  const at = css.indexOf("@scope (");
  assert.ok(at > 0, "the local ladder is scoped");
  let depth = 0;
  let end = at;
  for (let index = css.indexOf("{", at); index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    else if (css[index] === "}" && --depth === 0) { end = index; break; }
  }
  const scoped = parse(css.slice(css.indexOf("{", at) + 1, end));
  assert.equal(scoped.length, 18, "15 ladder rules, the two paint rules and Tag paint");
  for (const rule of scoped) {
    for (const selector of rule.selectors) assert.ok(key(selector), `a scoped subject without a key: ${subject(selector).slice(0, 80)}`);
  }
});

test("Card, Code and Accordion mark the root they render as a surface part", () => {
  for (const [slug, root] of [["card", "<article"], ["code", '<div class="code"'], ["accordion", '<div class="accordion"']]) {
    const recipe = readFileSync(new URL(`src/components/${slug}/${slug}.recipe.ts`, import.meta.url.replace("/scripts/", "/")), "utf8");
    const render = recipe.slice(recipe.indexOf(`html\`${root}`));
    assert.match(render.slice(0, render.indexOf(">")), /data-surface-part=""/, `${slug} renders data-surface-part on its root`);
  }
});
