#!/usr/bin/env node
// nanaos-icons build [--source <dir>]
// nanaos-icons check [paths...] [--ignore <path>]...
//
// A product draws nanaOS's own glyphs (icons.registry.json) plus the ones it
// lists in icons.json at its root:
//
//   {
//     "$schema": "./node_modules/nanaos/schemas/icons.schema.json",
//     "icons": ["article", "chat_bubble", "sports_esports"],
//     "out": "app/fonts/material-symbols"
//   }
//
// build validates every name against the pinned Material Symbols codepoints,
// takes the union with nanaOS's registry, cuts the Outlined face from the
// pinned full font (fetched once into node_modules/.cache/nanaos-icons/,
// checked by SHA-256; --source reads a directory instead) with fill and weight
// variable and grade and optical size pinned, and writes into `out`:
// material-symbols-outlined.subset.woff2, material-symbols.css (the
// @font-face rule in nanaos.product) and material-symbols.subset.json (what
// the subset holds, for check).
//
// check fails when the subset is missing, stale against icons.json or the
// installed registry, or lacks a glyph the product names in source. A glyph
// the font lacks renders as its literal word, such as "sports_esports".
// Without icons.json the subset is nanaOS's own. A line containing
// nanaos-allow-icon is skipped. Exit 0 when clean, 1 on findings, 2 on
// usage errors.
import { existsSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import {
  FULL_FONT_FILE,
  LIST_FILE,
  SUBSET_FONT_FILE,
  iconProps,
  nanaosPaths,
  productFontFaceCss,
  readCodepoints,
  readIconList,
  readRegistry,
  resolveFullFont,
  scanIconNames,
  sha256,
  subsetMaterialSymbols,
} from "./material-symbols.js";

const MANIFEST_FILE = "material-symbols.subset.json";
const CSS_FILE = "material-symbols.css";
const ALLOW_COMMENT = "nanaos-allow-icon";
const EXTENSIONS = new Set([".html", ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts", ".vue", ".svelte", ".astro", ".json"]);
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "out", "coverage"]);
const SKIP_FILES = new Set([LIST_FILE, MANIFEST_FILE, "package.json", "package-lock.json"]);

const usage = () => {
  console.log("Usage: nanaos-icons build [--source <dir>]");
  console.log("       nanaos-icons check [paths...] [--ignore <path>]...");
  console.log(`build cuts the product's Material Symbols subset from ${LIST_FILE}; check finds glyphs the subset lacks.`);
};

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = { paths: [], ignore: [], source: null };
  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index];
    if (arg === "--help" || arg === "-h") { usage(); process.exit(0); }
    if (arg === "--ignore" || arg === "--source") {
      if (!rest[index + 1]) { usage(); process.exit(2); }
      const value = resolve(rest[++index]);
      if (arg === "--ignore") options.ignore.push(value);
      else options.source = value;
    } else if (arg.startsWith("-")) {
      console.error(`Unknown option: ${arg}`);
      usage();
      process.exit(2);
    } else {
      options.paths.push(resolve(arg));
    }
  }
  return { command, options };
}

function loadnanaOS() {
  const paths = nanaosPaths();
  const missing = ["registry", "codepoints", "css"].filter((key) => !paths[key]);
  if (missing.length) {
    console.error(`The nanaOS icon data is not installed next to this command (missing ${missing.join(", ")}).`);
    process.exit(2);
  }
  return { paths, registry: readRegistry(paths.registry), codepoints: readCodepoints(paths.codepoints) };
}

async function build({ source }) {
  const dir = process.cwd();
  const { paths, registry, codepoints } = loadnanaOS();
  const list = readIconList(dir, codepoints);
  if (!list) {
    console.error(`No ${LIST_FILE} in ${dir}. Without one the product uses nanaOS's own subset.`);
    console.error(`To draw more glyphs, write ${LIST_FILE} with "icons" and "out" (see the header of this command), then build again.`);
    return 2;
  }
  if (list.errors.length) {
    for (const error of list.errors) console.error(`  ${error}`);
    return 1;
  }
  const names = [...new Set([...registry.names, ...list.icons])].sort();
  const already = list.icons.filter((name) => registry.names.includes(name));
  console.log(`nanaos-icons: ${list.icons.length} product glyphs + ${registry.names.length} of nanaOS's = ${names.length} glyphs`);
  if (already.length) console.log(`  also in nanaOS's registry: ${already.join(", ")} (the product list keeps them if nanaOS drops them)`);

  const cacheDir = join(dir, "node_modules", ".cache", "nanaos-icons", registry.source.commit);
  mkdirSync(list.out, { recursive: true });
  let font;
  try {
    font = await resolveFullFont({ source: registry.source, dirs: [source, paths.fullFonts, cacheDir], cacheDir, log: console.log });
  } catch (error) {
    console.error(`  ${error.message}`);
    console.error(`  Offline? Pass --source <dir> holding the pinned ${FULL_FONT_FILE}.`);
    return 1;
  }
  const subset = await subsetMaterialSymbols(font.buffer, names);
  writeFileSync(join(list.out, SUBSET_FONT_FILE), subset);
  console.log(`  ${(font.buffer.length / 1024 / 1024).toFixed(1).padStart(5)} MB -> ${(subset.length / 1024).toFixed(1).padStart(6)} KB  ${relative(dir, join(list.out, SUBSET_FONT_FILE))}`);

  writeFileSync(join(list.out, CSS_FILE), productFontFaceCss(readFileSync(paths.css, "utf8")));
  const manifest = {
    $comment: `Generated by nanaos-icons build from ${LIST_FILE}. Do not edit.`,
    source: { repository: registry.source.repository, commit: registry.source.commit },
    font: { file: SUBSET_FONT_FILE, bytes: subset.length, sha256: sha256(subset) },
    icons: names,
  };
  writeFileSync(join(list.out, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
  const css = relative(dir, join(list.out, CSS_FILE));
  console.log(`\nWrote ${relative(dir, list.out) || "."}/. Load ${css} after nanaOS's stylesheet:`);
  console.log(`  import "nanaos/css"; import "./${css}";   (or a <link> after nanaOS's)`);
  console.log("Preload the product subset, not the package one. Commit the out directory; run `nanaos-icons check` in CI.");
  return 0;
}

function* files(path, ignore) {
  if (ignore.some((skip) => path === skip || path.startsWith(`${skip}/`))) return;
  const stat = statSync(path);
  if (stat.isDirectory()) {
    for (const entry of readdirSync(path)) {
      if (entry.startsWith(".") || SKIP_DIRS.has(entry)) continue;
      yield* files(join(path, entry), ignore);
    }
  } else if (EXTENSIONS.has(extname(path)) && !path.includes(".min.") && !SKIP_FILES.has(path.split("/").pop())) {
    yield path;
  }
}

function subsetState(dir, registry, codepoints) {
  const list = readIconList(dir, codepoints);
  if (!list) return { list: null, glyphs: new Set(registry.names), findings: [] };
  if (list.errors.length) return { list, glyphs: new Set(), findings: list.errors };
  const findings = [];
  const manifestPath = join(list.out, MANIFEST_FILE);
  if (!existsSync(manifestPath)) {
    return { list, glyphs: new Set(registry.names), findings: [`${relative(dir, manifestPath)}: missing. Run \`nanaos-icons build\`.`] };
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (error) {
    return { list, glyphs: new Set(registry.names), findings: [`${relative(dir, manifestPath)}: not JSON (${error.message}). Run \`nanaos-icons build\`.`] };
  }
  const glyphs = new Set(manifest.icons ?? []);
  const stale = [...new Set([...registry.names, ...list.icons])].filter((name) => !glyphs.has(name));
  if (stale.length) findings.push(`${relative(dir, manifestPath)}: the subset lacks ${stale.join(", ")} (from ${LIST_FILE} or nanaOS's registry). Run \`nanaos-icons build\`.`);
  const entry = manifest.font;
  const file = entry && join(list.out, entry.file);
  if (!entry) findings.push(`${relative(dir, manifestPath)}: names no font. Run \`nanaos-icons build\`.`);
  else if (!existsSync(file)) findings.push(`${relative(dir, file)}: missing. Run \`nanaos-icons build\`.`);
  else if (sha256(readFileSync(file)) !== entry.sha256) findings.push(`${relative(dir, file)}: does not match ${MANIFEST_FILE}. Run \`nanaos-icons build\`; never edit the subset by hand.`);
  if (!existsSync(join(list.out, CSS_FILE))) findings.push(`${relative(dir, join(list.out, CSS_FILE))}: missing. Run \`nanaos-icons build\`.`);
  if (manifest.source?.commit !== registry.source.commit) console.log(`  note: the subset was cut from ${manifest.source?.commit?.slice(0, 7)}; nanaOS now pins ${registry.source.commit.slice(0, 7)}. Build again to follow it.`);
  return { list, glyphs, findings };
}

function check({ paths, ignore }) {
  const dir = process.cwd();
  const { paths: nanaos, registry, codepoints } = loadnanaOS();
  const state = subsetState(dir, registry, codepoints);
  const findings = [...state.findings];
  const props = iconProps(nanaos.components);
  const real = (path) => (existsSync(path) ? realpathSync(path) : path);
  const skipped = [...ignore, state.list?.out].filter(Boolean).map(real);
  const roots = paths.length ? paths : [dir];
  let fileCount = 0;
  const used = new Set();
  for (const root of roots) {
    if (!existsSync(root)) { console.error(`No such path: ${root}`); return 2; }
    for (const file of files(realpathSync(root), skipped)) {
      fileCount += 1;
      const text = readFileSync(file, "utf8");
      const lines = text.split("\n");
      const allowed = (line) => lines[line - 1]?.includes(ALLOW_COMMENT);
      for (const { name, line, context, certain } of scanIconNames(text, { props })) {
        if (allowed(line)) continue;
        const where = `${relative(dir, file)}:${line}`;
        // A word that is no glyph counts only as the text of an icon element;
        // under an icon key it is usually an option such as "none".
        if (!codepoints.has(name)) {
          if (certain) findings.push(`${where}: "${name}" (${context}) is not a Material Symbols glyph; it renders as the word "${name}".`);
          continue;
        }
        used.add(name);
        if (state.glyphs.has(name)) continue;
        findings.push(`${where}: "${name}" (${context}) is not in the subset; it renders as the word "${name}". Add it to ${LIST_FILE} and run \`nanaos-icons build\`.`);
      }
    }
  }
  const source = state.list ? relative(dir, join(state.list.out, MANIFEST_FILE)) : `nanaOS's subset (no ${LIST_FILE})`;
  if (findings.length === 0) {
    console.log(`Icons ok: ${used.size} glyph name${used.size === 1 ? "" : "s"} in ${fileCount} file${fileCount === 1 ? "" : "s"}, all in ${source} (${state.glyphs.size} glyphs).`);
    return 0;
  }
  for (const finding of findings) console.error(`  ${finding}`);
  console.error(`\n${findings.length} finding${findings.length === 1 ? "" : "s"} against ${source}.`);
  return 1;
}

const { command, options } = parseArgs(process.argv.slice(2));
if (command === "build") process.exit(await build(options));
else if (command === "check") process.exit(check(options));
else { usage(); process.exit(command === "--help" || command === "-h" ? 0 : 2); }
