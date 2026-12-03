import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createSearchIndex } from "../src/patterns/search-dialog/search-dialog-match.mjs";

// Results rank by tier before score. A title equal to the query
// leads, then a title starting with it, then every word in the title, then
// the latest field in ranking order that any word needed. Within a tier the better
// match leads, then the match nearer the start of its field, then the shorter
// title, then authored order.

const titles = (index, query, options) => index.search(query, options).results.map(({ item }) => item.title);

// The pattern's own example rows, read the way the results runtime reads them.
function fixtureRows() {
  const html = readFileSync(new URL("../src/patterns/search-dialog/examples/search-dialog.html", import.meta.url), "utf8");
  const strip = (value = "") => value.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  return [...html.matchAll(/<a class="list__item search-dialog-result[^"]*"([^>]*)>([\s\S]*?)<\/a>/g)].map(([, attributes, body]) => ({
    title: strip(body.match(/search-dialog-result__title[^>]*>([\s\S]*?)<\/(?:strong|span)>/)?.[1]),
    keywords: attributes.match(/data-keywords="([^"]*)"/)?.[1] ?? "",
    path: strip(body.match(/search-dialog-result__path[^>]*>([\s\S]*?)<\/span>/)?.[1]),
    snippet: strip(body.match(/search-dialog-result__snippet[^>]*>([\s\S]*?)<\/span>/)?.[1]),
  }));
}

test("snippet matches order by where the word sits, not by title length", () => {
  const index = createSearchIndex(fixtureRows(), { fields: { title: 1, keywords: 0.9, path: 0.4, snippet: 0.3 } });
  assert.deepEqual(titles(index, "button"), [
    "Button",
    "Toggle", // A pressed Button
    "Header", // Place a menu button: the fourth word, and the shortest title there
    "Subscribe", // Pair Input and Button
    "Typography",
    "Color semantics",
    "Search Dialog",
    "Calendar",
    "Lightbox",
    "Drawer", // ... an optional close button
  ]);
});

test("the title tiers lead, then keywords, then the snippet", () => {
  const index = createSearchIndex([
    { title: "Sheet", keywords: "", snippet: "A dialog that slides in." },
    { title: "Popover", keywords: "dialog", snippet: "" },
    { title: "Search Dialog", keywords: "", snippet: "" },
    { title: "Dialog Footer", keywords: "", snippet: "" },
    { title: "Dialog", keywords: "", snippet: "" },
  ], { fields: { title: 1, keywords: 0.9, snippet: 0.3 } });
  assert.deepEqual(titles(index, "dialog"), ["Dialog", "Dialog Footer", "Search Dialog", "Popover", "Sheet"]);
});

test("a result is as strong as the weakest field it needed", () => {
  const index = createSearchIndex([
    { title: "Body text colour in Dark mode", tags: ["accessibility"], summary: "", body: "Contrast for design system pages." },
    { title: "Design notes", tags: [], summary: "", body: "The system behind the notes." },
    { title: "Reading in the dark", tags: [], summary: "A design token system for reading.", body: "" },
    { title: "Tokens that scale", tags: ["design system", "tokens"], summary: "", body: "" },
    { title: "A design system built with agents", tags: [], summary: "", body: "" },
  ], { fields: { title: 1, tags: 0.9, summary: 0.5, body: 0.1 } });
  assert.deepEqual(titles(index, "design system"), [
    "A design system built with agents", // every word in the title
    "Tokens that scale", // every word in a tag
    "Reading in the dark", // the summary holds both
    "Design notes", // the title holds one, the body the other
    "Body text colour in Dark mode",
  ]);
});

test("a title that starts with the query leads only when the title matched", () => {
  const index = createSearchIndex([
    { title: "Buttress", snippet: "A butt joint." },
    { title: "Joint", snippet: "Butt" },
  ], { fields: { title: 1, snippet: 0.3 } });
  // exact: "butt" never reaches the word "buttress", so both rows are snippet matches.
  assert.deepEqual(titles(index, "butt", { match: "exact" }), ["Joint", "Buttress"]);
  assert.deepEqual(titles(index, "butt"), ["Buttress", "Joint"]);
});

test("letters in order still reach the title and mark each letter", () => {
  const index = createSearchIndex([{ title: "Card" }, { title: "Feature Card" }], { fields: { title: 1 } });
  assert.deepEqual(titles(index, "fc"), ["Feature Card"]);
  assert.deepEqual(index.highlight("Feature Card", "fc"), [[0, 1], [8, 9]]);
});
