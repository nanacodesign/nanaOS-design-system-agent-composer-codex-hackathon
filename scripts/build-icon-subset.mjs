#!/usr/bin/env node
// npm run icons:subset
//
// Cuts nanaOS's own Material Symbols subset: the glyphs listed in
// src/components/icon/icons.registry.json, from the pinned full Outlined font
// in src/components/icon/fonts/ (checked against the registry's `source`
// SHA-256 first), with fill and weight variable and grade and optical size
// pinned. Writes generated/fonts/material-symbols-outlined.subset.woff2,
// which nanaos.css loads and the package publishes under
// icons/material-symbols/fonts/.
//
// Products that draw more glyphs cut their own subset with the same code:
// `nanaos-icons build` (packages/icons/). Move the pin with
// `npm run icons:source -- <commit>`.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SUBSET_FONT_FILE, readRegistry, resolveFullFont, subsetMaterialSymbols } from "../packages/icons/material-symbols.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FONTS_SRC = join(ROOT, "src/components/icon/fonts");
const FONTS_OUT = join(ROOT, "generated/fonts");

const { source, names } = readRegistry(join(ROOT, "src/components/icon/icons.registry.json"));
mkdirSync(FONTS_OUT, { recursive: true });
console.log(`build-icon-subset: ${names.length} glyphs from ${source.repository}@${source.commit.slice(0, 7)}`);
const { buffer } = await resolveFullFont({ source, dirs: [FONTS_SRC] });
const subset = await subsetMaterialSymbols(buffer, names);
writeFileSync(join(FONTS_OUT, SUBSET_FONT_FILE), subset);
console.log(`  outlined ${(buffer.length / 1024 / 1024).toFixed(2).padStart(6)} MB -> ${(subset.length / 1024).toFixed(1).padStart(6)} KB`);
console.log("build-icon-subset: wrote generated/fonts/");
