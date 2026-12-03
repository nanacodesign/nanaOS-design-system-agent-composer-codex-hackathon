#!/usr/bin/env node
// npm run build:catalog-site
// Builds the catalog as a static site under generated/catalog-site, for a host
// that serves files as they are. `npm run dev` needs none of this: Vite resolves the catalog's .ts
// imports, bundles nothing, and serves the repository paths the catalog loads
// (vite.config.js, CATALOG_STATIC_PREFIXES). This script does the same once:
//
// - the catalog folder is copied as it is, pages, styles, data and previews;
// - the catalog scripts (catalog/assets/js/*.js), the page modules the pages
//   reference through <script type="module" src> and the preview frame script
//   are bundled with esbuild at their own paths, so every relative URL the
//   pages carry keeps working; imports of packages/web-components stay runtime
//   imports (the element loader builds those URLs at runtime) and that folder
//   is copied beside them;
// - the repository paths the catalog loads by URL are copied from the explicit
//   list below, servable files only, never a recipe, a stylesheet source or a
//   Node-only module;
// - the root paths the pages and scripts carry ("/foundations/base.html",
//   "/assets/placeholders/…") are rewritten to where their files sit in this
//   folder, under CATALOG_BASE (default "/"), so any static host serves the
//   site at its root or under a path, such as a GitHub Pages project site
//   (CATALOG_BASE=/nanaOS-agentic-design-system/). index.html at the root
//   opens the catalog.
import { build } from "esbuild";
import { existsSync, statSync } from "node:fs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(root, "generated", "catalog-site");

// What the catalog loads by URL beyond its own folder, as vite.config.js
// serves it in dev. Keep the two lists in step.
const COPIED = [
  "generated/dist",
  "generated/fonts",
  "generated/contracts",
  "packages/web-components",
  "packages/brand",
  "assets/fonts",
  "assets/placeholders",
  "src/catalog/pages",
  "src/capabilities/text-composition-size.mjs",
  "src/capabilities/matching.mjs",
  "src/capabilities/motion/timing.mjs",
  "src/capabilities/motion/policy-values.mjs",
  "src/capabilities/motion/transitions",
  "src/capabilities/interaction/date-time.mjs",
  "src/capabilities/interaction/reorder-handle/reorder-handle.js",
  "src/components/field-set/field-set.contract.json",
  "src/components/media/media.mjs",
  "src/patterns",
  "src/foundations/semantics/typography/text-composition",
  "src/components/icon/fonts",
  "src/components/icon/icons.registry.json",
];
// Files a static host serves; a .ts, .scss or .d.ts beside them is source.
const SERVED = new Set([".js", ".mjs", ".json", ".html", ".css", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".webm", ".woff2", ".woff", ".ttf", ".txt"]);
const SKIPPED = new Set([".DS_Store", "README.md", "catalog open", "node_modules", "tests"]);
const catalogDist = /^catalog\/(?:.+\/)?dist$/;
// The catalog fetches no Markdown at runtime, so none is served.

const servable = (file) => {
  const name = path.basename(file);
  if (SKIPPED.has(name)) return false;
  const relative = path.relative(root, file);
  // A catalog page's dist folder is a local build output; generated/dist is the stylesheet.
  if (name === "dist" && catalogDist.test(relative)) return false;
  if (statSync(file).isDirectory()) return true;
  if (file.endsWith(".d.ts") || file.endsWith(".d.mts")) return false;
  if (path.extname(file) === ".md") return false;
  return SERVED.has(path.extname(file));
};

async function copy(relative) {
  const source = path.resolve(root, relative);
  const target = path.resolve(out, relative);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(source, target, { recursive: true, filter: servable });
}

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIPPED.has(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(file);
    else if (entry.name.endsWith(".html")) yield file;
  }
}

// The page modules: every module a catalog page references, as a module
// script's src or as an import("…") inside an inline module script, resolved
// the way the browser resolves it (a root path against the repository, the
// way dev serves /src, and a relative one against the page).
async function pageModules() {
  const modules = new Set();
  const add = (page, reference) => {
    const src = reference.split(/[?#]/)[0];
    const file = src.startsWith("/") ? path.resolve(root, `.${src}`) : path.resolve(path.dirname(page), src);
    if (!file.startsWith(`${root}${path.sep}`)) return;
    // An element bundle a page loads directly is copied whole, not rebundled.
    if (file.startsWith(path.resolve(root, "packages") + path.sep)) return;
    try {
      if (statSync(file).isFile()) modules.add(file);
    } catch {
      console.warn(`[catalog-site] ${path.relative(root, page)} references ${src}, which does not exist.`);
    }
  };
  for await (const page of htmlFiles(path.resolve(root, "catalog"))) {
    const html = await readFile(page, "utf8");
    for (const [, tag, body] of html.matchAll(/(<script\b[^>]*>)([\s\S]*?)<\/script>/g)) {
      if (!/\btype="module"/.test(tag)) continue;
      const src = tag.match(/\bsrc="([^"]+)"/)?.[1];
      if (src) add(page, src);
      for (const [, imported] of body.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) {
        if (/^(?:\.{1,2}\/|\/)/.test(imported)) add(page, imported);
      }
    }
  }
  return modules;
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await copy("catalog");
for (const relative of COPIED) await copy(relative);

const scripts = (await readdir(path.resolve(root, "catalog/assets/js")))
  .filter((name) => name.endsWith(".js"))
  .map((name) => path.resolve(root, "catalog/assets/js", name));
const entryPoints = [...new Set([...scripts, ...(await pageModules())])];

const result = await build({
  absWorkingDir: root,
  entryPoints,
  outdir: out,
  outbase: root,
  bundle: true,
  splitting: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  // Shared chunks sit beside the catalog scripts, so a relative URL a chunk
  // builds at runtime (the element loader's) resolves as it does in the source.
  chunkNames: "catalog/assets/js/[name]-[hash]",
  // package.json's sideEffects list describes the published package; the
  // catalog imports preview runtimes for their side effects.
  ignoreAnnotations: true,
  legalComments: "none",
  logLevel: "warning",
  // The element loader and a few page modules import an element by a URL they
  // build at runtime; those imports are meant to stay out of the bundle.
  logOverride: { "unsupported-dynamic-import": "silent" },
  plugins: [{
    name: "element-bundles-stay-external",
    setup(api) {
      // The element bundles are copied whole; the loader imports them by a URL
      // it builds at runtime, so a static import stays a relative import too.
      api.onResolve({ filter: /\/packages\/web-components\// }, (args) => ({ path: args.path, external: true }));
    },
  }],
});

const outputs = Object.keys(result.metafile ?? {}).length;
console.log(`[catalog-site] ${entryPoints.length} entry modules bundled (${scripts.length} catalog scripts, ${entryPoints.length - scripts.length} page modules), ${COPIED.length} repository paths copied → ${path.relative(root, out)}${outputs ? ` (${outputs} outputs)` : ""}.`);

// Root paths, resolved the way the dev server resolves them: a path under a
// repository path the site copies (COPIED, or catalog/ itself) is served from
// there; any other from the catalog folder. A path that names neither stays as
// it is and is listed, since it would not load.
const base = `/${(process.env.CATALOG_BASE ?? "/").replace(/^\/+|\/+$/g, "")}/`.replace(/^\/\/$/, "/");
const repositoryPaths = [...COPIED, "catalog"];
const unresolved = new Map();

function rebase(rootPath, file) {
  const local = rootPath.slice(1);
  const pathOnly = local.split(/[?#]/)[0];
  if (repositoryPaths.some((entry) => pathOnly === entry || pathOnly.startsWith(`${entry}/`))) return `${base}${local}`;
  // A template literal names its file at runtime: its folder decides.
  const known = pathOnly.includes("${") ? pathOnly.slice(0, pathOnly.lastIndexOf("/", pathOnly.indexOf("${")) + 1) : pathOnly;
  if (known && existsSync(path.join(out, "catalog", known))) return `${base}catalog/${local}`;
  const sources = unresolved.get(rootPath) ?? new Set();
  sources.add(path.relative(out, file));
  unresolved.set(rootPath, sources);
  return rootPath;
}

async function* textFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* textFiles(file);
    else if (/\.(?:html|js|mjs|json|css)$/.test(entry.name)) yield file;
  }
}

let rewritten = 0;
for await (const file of textFiles(out)) {
  const text = await readFile(file, "utf8");
  // A root path opens a string, a template literal or url(): "/x", '/x', `/x`,
  // url(/x). The bare "/" is a URL only as an HTML link; in a script it is a
  // separator.
  let next = text.replace(/(?<=["'`]|url\()\/(?![/*\s"'`)])[^"'`()\s\\<>]+/g, (match) => rebase(match, file));
  if (file.endsWith(".html")) next = next.replace(/\bhref="\/"/g, `href="${base}catalog/"`);
  if (file.endsWith(".json")) next = next.replace(/"href": "\/"/g, `"href": "${base}catalog/"`);
  if (next !== text) {
    rewritten += 1;
    await writeFile(file, next);
  }
}

await writeFile(path.join(out, "index.html"), `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>nanaOS</title>
  <meta http-equiv="refresh" content="0; url=catalog/">
  <link rel="canonical" href="catalog/">
</head>
<body>
  <p><a href="catalog/">Open the nanaOS catalog</a>.</p>
</body>
</html>
`);

console.log(`[catalog-site] root paths rebased under ${base} in ${rewritten} files; ${base}index.html opens ${base}catalog/.`);
if (unresolved.size > 0) {
  console.warn(`[catalog-site] ${unresolved.size} root path(s) name no file in the site:`);
  for (const [rootPath, sources] of unresolved) console.warn(`  ${rootPath}  ← ${[...sources].slice(0, 3).join(", ")}${sources.size > 3 ? ` and ${sources.size - 3} more` : ""}`);
}
