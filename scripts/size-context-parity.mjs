#!/usr/bin/env node
// Size context parity: for every participant, an omitted size inside
// a `data-size-context="N"` region must compute exactly what the explicit
// `size="N"` computes, element for element.
//
//   node scripts/size-context-parity.mjs [slug ...]   (default: every participant)
//   --list   print the fixtures and exit        --verbose   print every compared element
//
// Serves the repository over a local HTTP server (module scripts refuse
// file://), loads generated/dist/nanaos.css and the element bundle in
// headless Chrome, and compares computed styles. Needs `npm run build:dev`
// and `npm run build:elements` first.
import http from "node:http";
import path from "node:path";
import { promises as fs } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const r = (...segments) => path.join(repoRoot, ...segments);
const SIZES = ["14", "16", "18"];
const MIME = { ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".html": "text/html", ".woff2": "font/woff2", ".woff": "font/woff" };
const PROPERTIES = [
  "font-size", "line-height", "font-weight", "font-family", "letter-spacing",
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  "margin-top", "margin-right", "margin-bottom", "margin-left",
  "row-gap", "column-gap", "min-width", "min-height", "width", "height",
  "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius",
  "border-top-width", "color", "--size-context",
];

// Known differences, each listed with the reason it is accepted: the fixture
// is still rendered and listed, but its differences do not fail the run.
const KNOWN = [];

const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
const listOnly = args.includes("--list");
const slugs = args.filter((arg) => !arg.startsWith("--"));

async function participants() {
  const entries = [];
  const dir = r("generated/registry");
  for (const name of (await fs.readdir(dir)).filter((file) => file.endsWith(".json")).sort()) {
    const registry = JSON.parse(await fs.readFile(path.join(dir, name), "utf8"));
    if (!registry?.sizeRelations?.context?.participates) continue;
    entries.push({ slug: registry.slug, tag: registry.tag, kind: "component", examples: registry.examples ?? [], context: registry.sizeRelations.context });
  }
  for (const slug of (await fs.readdir(r("src/patterns"), { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    try {
      const guide = JSON.parse(await fs.readFile(r("src/patterns", slug, `${slug}.guide.json`), "utf8"));
      if (!guide?.sizeRelations?.context?.participates) continue;
      const registry = JSON.parse(await fs.readFile(r("generated/registry", `${slug}.json`), "utf8").catch(() => "{}"));
      entries.push({ slug, tag: guide.tag ?? `n-${slug}`, kind: "pattern", examples: registry.examples ?? [], context: guide.sizeRelations.context });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return entries;
}

// Host markup with every host's own size attribute removed or replaced, so a
// paired example (two cards side by side) tests both hosts.
function withHostSize(markup, tag, size) {
  const open = new RegExp(`<${tag}(?=[\\s>])((?:\\s+[^>]*)?)>`, "gu");
  return markup.replace(open, (_, attributes) => {
    const rest = (attributes ?? "").replace(/\s+size="[^"]*"/u, "");
    return `<${tag}${rest}${size ? ` size="${size}"` : ""}>`;
  });
}

function fixtures(entry) {
  const list = [];
  for (const example of entry.examples) {
    const markup = example.webComponentHtml?.trim();
    // The host tag followed by a space or the end of the tag, so `<n-radio-group`
    // never passes as an `n-radio` fixture.
    if (!markup || !new RegExp(`^<${entry.tag}(?=[\\s>])`, "u").test(markup)) continue;
    if (/<n-dialog|<n-drawer|<n-toast|<n-popover|<n-hover-card|<n-tooltip/u.test(markup) && entry.tag !== "n-tooltip") continue;
    list.push({ id: example.id, markup });
  }
  return list;
}

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer(async (request, response) => {
      const file = r(decodeURIComponent(new URL(request.url, "http://x").pathname));
      try {
        const body = await fs.readFile(file);
        response.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream" });
        response.end(body);
      } catch {
        response.writeHead(404);
        response.end();
      }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

const PAGE = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8">
<link rel="stylesheet" href="/generated/dist/nanaos.css">
<script type="module" src="/packages/web-components/elements.js"></script>
<style>body{margin:0;padding:16px;width:960px}.stage{display:block;margin-block:16px}</style>
</head><body><div id="explicit" class="stage"></div><div id="context" class="stage"></div></body></html>`;

async function compare(page, entry, markup, size) {
  const { tag, context } = entry;
  // A mapped participant (Avatar) reads the text step through its map: the
  // explicit render carries the owner's own value for that step.
  const explicit = withHostSize(markup, tag, context?.map?.[size] ?? size);
  const omitted = withHostSize(markup, tag, "");
  // A root boundary (Tooltip) leaves the host and the content it wraps out of
  // its context on purpose, so --size-context is compared only inside its
  // markers there; every painted property is still compared everywhere.
  const boundaryRoots = context?.boundary === "root"
    ? (context.markers ?? []).map((marker) => marker.replaceAll("{size}", size))
    : context?.boundary === "none" ? [] : null;
  await page.evaluate(({ explicit, omitted, size, tag }) => {
    const a = document.getElementById("explicit");
    const b = document.getElementById("context");
    a.removeAttribute("data-size-context");
    // The omitted host sits in a region of the tested size nested inside a
    // region of another size, so the nearest context must win.
    const other = size === "16" ? "18" : "16";
    b.setAttribute("data-size-context", other);
    a.innerHTML = explicit;
    b.innerHTML = `<div data-size-context="${size}">${omitted}</div>`;
    return customElements.whenDefined(tag);
  }, { explicit, omitted, size, tag });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 30)))));
  return page.evaluate(({ properties, boundaryRoots }) => {
    // The path never names a size marker class (button--14, chip--size-18,
    // tooltip__popup--size-16), so the explicit and omitted roots line up.
    const isSizeClass = (name) => /--(?:size-)?1[2468]$/u.test(name);
    const describe = (element) => `${element.tagName.toLowerCase()}${element.className && typeof element.className === "string" ? "." + element.className.trim().split(/\s+/).filter((name) => !isSizeClass(name)).join(".") : ""}`;
    const snapshot = (root) => [...root.querySelectorAll("*")].map((element) => {
      const style = getComputedStyle(element);
      const values = {};
      for (const property of properties) values[property] = style.getPropertyValue(property).trim();
      const insideBoundary = !boundaryRoots || boundaryRoots.some((selector) => element.closest(selector));
      return { path: describe(element), values, insideBoundary };
    });
    const a = snapshot(document.getElementById("explicit"));
    const b = snapshot(document.getElementById("context").firstElementChild);
    const diffs = [];
    if (a.length !== b.length) diffs.push({ path: "(tree)", property: "element count", explicit: a.length, context: b.length });
    for (let index = 0; index < Math.min(a.length, b.length); index += 1) {
      if (a[index].path !== b[index].path) { diffs.push({ path: `${index}`, property: "element", explicit: a[index].path, context: b[index].path }); continue; }
      for (const property of properties) {
        if (property === "--size-context" && !a[index].insideBoundary) continue;
        if (a[index].values[property] !== b[index].values[property]) {
          diffs.push({ path: `${index}:${a[index].path}`, property, explicit: a[index].values[property], context: b[index].values[property] });
        }
      }
    }
    return { compared: a.length, diffs };
  }, { properties: PROPERTIES, boundaryRoots });
}

const entries = (await participants()).filter((entry) => !slugs.length || slugs.includes(entry.slug));
if (!entries.length) {
  console.error(slugs.length ? `No participant matches ${slugs.join(", ")}.` : "No participants declare sizeRelations.context yet.");
  process.exit(1);
}
if (listOnly) {
  for (const entry of entries) console.log(entry.slug, fixtures(entry).map((fixture) => fixture.id).join(", ") || "(no host examples)");
  process.exit(0);
}

const server = await serve();
const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
await page.route("**/index.html", (route) => route.fulfill({ contentType: "text/html", body: PAGE }));
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await page.waitForLoadState("load");

let failures = 0;
let compared = 0;
for (const entry of entries) {
  const list = fixtures(entry);
  if (!list.length) { console.log(`${entry.slug}: no host examples to compare`); continue; }
  for (const fixture of list) {
    for (const size of SIZES) {
      const result = await compare(page, entry, fixture.markup, size);
      compared += result.compared;
      const known = KNOWN.find((item) => item.slug === entry.slug && item.fixture === fixture.id);
      if (result.diffs.length && known) {
        console.log(`○ ${entry.slug} ${fixture.id} size ${size}: ${result.diffs.length} known difference(s): ${known.reason}`);
      } else if (result.diffs.length) {
        failures += 1;
        console.log(`✗ ${entry.slug} ${fixture.id} size ${size}: ${result.diffs.length} difference(s)`);
        for (const diff of result.diffs.slice(0, verbose ? 200 : 12)) {
          console.log(`    ${diff.path} ${diff.property}: explicit ${JSON.stringify(diff.explicit)} vs context ${JSON.stringify(diff.context)}`);
        }
      } else if (verbose) {
        console.log(`✓ ${entry.slug} ${fixture.id} size ${size}: ${result.compared} elements equal`);
      }
    }
  }
  console.log(`${entry.slug}: ${list.length} fixture(s) × 3 sizes ${failures ? "" : "all equal"}`.trimEnd());
}
await browser.close();
server.close();
console.log(`${compared} elements compared, ${failures} failing fixture size(s).`);
process.exit(failures ? 1 : 0);
