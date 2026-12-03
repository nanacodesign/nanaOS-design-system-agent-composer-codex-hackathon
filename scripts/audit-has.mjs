#!/usr/bin/env node
// npm run audit:has [-- --json]
// A `:has()` is written on the element its rule styles. Compiles
// src/index.scss and reports every selector where `:has()` sits on another
// element: an ancestor or a sibling of the styled one, or the root of an
// `@scope`. Any such selector stops the run.
//
// Why: when `:has()` styles another element, Chrome answers every insertion or
// removal under that element by re-checking its whole subtree against every
// such rule in the stylesheet. On an element that holds a page, that is the
// whole page (measured: 87.7 ms for one inserted element at 9,700 elements).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, Logger } from "sass";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

// Runs `onTop` for every character outside parentheses, brackets and strings.
function scanTop(text, onTop) {
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "\\") i += 1;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (depth === 0) onTop(ch, i);
  }
}

/** Splits a selector list at its top-level commas. */
export function splitList(text) {
  const parts = [];
  let from = 0;
  scanTop(text, (ch, i) => {
    if (ch !== ",") return;
    parts.push(text.slice(from, i));
    from = i + 1;
  });
  parts.push(text.slice(from));
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Splits a complex selector into its compounds, left to right. */
export function splitCompounds(text) {
  const compounds = [];
  let from = 0;
  let previous = "";
  scanTop(text, (ch, i) => {
    const combinator = ch === ">" || ch === "+" || ch === "~" || /\s/.test(ch);
    if (combinator) {
      if (i > from) compounds.push(text.slice(from, i));
      from = i + 1;
    }
    previous = ch;
  });
  if (from < text.length) compounds.push(text.slice(from));
  return compounds.map((compound) => compound.trim()).filter(Boolean);
}

/** The functional pseudo-classes written directly on a compound. */
export function functionalPseudos(compound) {
  const found = [];
  let depth = 0;
  let quote = null;
  for (let i = 0; i < compound.length; i += 1) {
    const ch = compound[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "[" || ch === "(") depth += 1;
    else if (ch === "]" || ch === ")") depth -= 1;
    else if (ch === ":" && depth === 0) {
      const match = /^::?([a-zA-Z-]+)\(/.exec(compound.slice(i));
      if (!match) continue;
      const start = i + match[0].length;
      let open = 1;
      let end = start;
      let inner = null;
      for (; end < compound.length && open > 0; end += 1) {
        const c = compound[end];
        if (inner) {
          if (c === "\\") end += 1;
          else if (c === inner) inner = null;
        } else if (c === '"' || c === "'") inner = c;
        else if (c === "(") open += 1;
        else if (c === ")") open -= 1;
      }
      found.push({ name: match[1].toLowerCase(), argument: compound.slice(start, end - 1) });
      i = end - 1;
    }
  }
  return found;
}

/**
 * True when some `:has()` in the complex selector is not on the element the
 * selector styles. `:is()`, `:where()` and `:not()` are followed inward: their
 * last compound is the same element as the compound they are written on.
 */
export function hasStylesAnotherElement(complexSelector, onSubject = true) {
  const compounds = splitCompounds(complexSelector);
  return compounds.some((compound, index) => {
    const subject = onSubject && index === compounds.length - 1;
    return functionalPseudos(compound).some((pseudo) => {
      if (pseudo.name === "has") return !subject;
      if (!["is", "where", "not", "matches"].includes(pseudo.name)) return false;
      return splitList(pseudo.argument).some((branch) => branch.includes(":has(") && hasStylesAnotherElement(branch, subject));
    });
  });
}

/** Every rule prelude and at-rule prelude in a stylesheet that mentions `:has(`. */
export function preludesWithHas(css) {
  const preludes = [];
  let from = 0;
  let quote = null;
  let depth = 0;
  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      const stop = end < 0 ? css.length : end + 2;
      // A comment is not part of the prelude it sits in.
      css = css.slice(0, i) + " ".repeat(stop - i) + css.slice(stop);
      i = stop - 1;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (depth === 0 && (ch === ";" || ch === "}")) from = i + 1;
    else if (depth === 0 && ch === "{") {
      const prelude = css.slice(from, i).replace(/\s+/g, " ").trim();
      if (prelude.includes(":has(")) preludes.push(prelude);
      from = i + 1;
    }
  }
  return preludes;
}

/** The selectors in a stylesheet whose `:has()` styles another element. */
export function findings(css) {
  const found = new Set();
  for (const prelude of preludesWithHas(css)) {
    if (prelude.startsWith("@")) {
      // `@scope (root:has(…))` styles what is inside the root, never the root.
      if (/^@scope\b/.test(prelude)) found.add(prelude);
      continue;
    }
    for (const selector of splitList(prelude)) {
      if (selector.includes(":has(") && hasStylesAnotherElement(selector)) found.add(selector);
    }
  }
  return found;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const current = [...findings(compile(path.join(root, "src/index.scss"), { style: "expanded", sourceMap: false, logger: Logger.silent }).css)].sort();

  if (args.has("--json")) {
    console.log(JSON.stringify({ findings: current }, null, 2));
  } else {
    console.log(`audit:has: ${current.length} selectors where :has() styles another element.`);
    for (const selector of current) console.log(`  ${selector}`);
    if (current.length) {
      console.log("A :has() is written on the element its rule styles. Let the element that owns the fact say it once, as a value on itself or as an attribute its host writes, and let the other rule read that.");
    }
  }
  // Not process.exit(): a long --json answer written to a pipe would be cut.
  process.exitCode = current.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
