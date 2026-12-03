#!/usr/bin/env node
// =============================================================================
// icon-add — add a Material Symbols glyph to the nanaOS icon registry
//
// Usage:
//   npm run icon:add -- <name> [--category navigation|actions|status|identity]
//   npm run icon:add -- <name> --category <new-or-existing-category>
//   npm run icon:add -- <name> --remove
//
// Validates the name against the bundled Material Symbols index, mutates
// `src/components/icon/icons.registry.json`, and reminds you to regenerate the
// font subset (Phase 3 build step).
// =============================================================================

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const REGISTRY_PATH = resolve(ROOT, "src/components/icon/icons.registry.json");
const INDEX_PATH = resolve(ROOT, "catalog/assets/js/material-symbols-index.js");

const NAME_PATTERN = /^[a-z0-9_]+$/;
const DEFAULT_CATEGORY = "actions";

function fail(message) {
  console.error(`icon-add: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { name: null, category: null, remove: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--category") {
      args.category = argv[++i] ?? null;
    } else if (arg === "--remove") {
      args.remove = true;
    } else if (!arg.startsWith("--") && !args.name) {
      args.name = arg;
    } else {
      fail(`unknown argument: ${arg}`);
    }
  }
  return args;
}

function loadMaterialSymbolsIndex() {
  const text = readFileSync(INDEX_PATH, "utf8");
  const match = text.match(/export const MATERIAL_SYMBOLS_ICONS = \[([\s\S]*?)\];/);
  if (!match) fail("could not parse MATERIAL_SYMBOLS_ICONS from material-symbols-index.js");
  return new Set(
    match[1]
      .split("\n")
      .map((line) => line.trim().replace(/^"/, "").replace(/",?$/, ""))
      .filter((name) => name && NAME_PATTERN.test(name))
  );
}

function loadRegistry() {
  return JSON.parse(readFileSync(REGISTRY_PATH, "utf8"));
}

function saveRegistry(registry) {
  writeFileSync(REGISTRY_PATH, `${JSON.stringify(registry, null, 2)}\n`);
}

function findCategory(registry, name) {
  for (const [category, icons] of Object.entries(registry.categories)) {
    if (icons.includes(name)) return category;
  }
  return null;
}

function addIcon(registry, name, requestedCategory) {
  const existing = findCategory(registry, name);
  if (existing) {
    console.log(`icon-add: "${name}" already in registry under "${existing}" — no change`);
    return false;
  }

  const category = requestedCategory || DEFAULT_CATEGORY;
  if (!registry.categories[category]) {
    registry.categories[category] = [];
    console.log(`icon-add: created new category "${category}"`);
  }

  registry.categories[category].push(name);
  registry.categories[category].sort();
  console.log(`icon-add: added "${name}" to "${category}"`);
  return true;
}

function removeIcon(registry, name) {
  const category = findCategory(registry, name);
  if (!category) {
    console.log(`icon-add: "${name}" not in registry — no change`);
    return false;
  }
  registry.categories[category] = registry.categories[category].filter((n) => n !== name);
  if (registry.categories[category].length === 0) {
    delete registry.categories[category];
    console.log(`icon-add: removed "${name}" and emptied category "${category}"`);
  } else {
    console.log(`icon-add: removed "${name}" from "${category}"`);
  }
  return true;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.name) fail("missing icon name. Usage: npm run icon:add -- <name> [--category <name>]");
  if (!NAME_PATTERN.test(args.name)) fail(`invalid name "${args.name}" — must be snake_case`);

  const validNames = loadMaterialSymbolsIndex();
  if (!validNames.has(args.name)) {
    fail(
      `"${args.name}" is not a valid Material Symbols token. Browse https://fonts.google.com/icons or check catalog/assets/js/material-symbols-index.js`
    );
  }

  const registry = loadRegistry();
  const changed = args.remove
    ? removeIcon(registry, args.name)
    : addIcon(registry, args.name, args.category);

  if (changed) {
    saveRegistry(registry);
    console.log(`icon-add: wrote ${REGISTRY_PATH}`);
    console.log("icon-add: regenerate the font subset with `npm run icons:subset`");
  }
}

main();
