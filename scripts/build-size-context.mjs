#!/usr/bin/env node
// Generate src/capabilities/size-context/_participants.generated.scss.
//
// A participating host's explicit size is a boundary for everything under it:
// the host's `[size="N"]` and the root's own explicit marker set --size-context.
// A compound owner whose documented fallback is not 16 exports that fallback
// into the region it governs when no context is ambient.
//
// Sources: generated/registry/<slug>.json (components, from recipes) and
// src/patterns/<slug>/<slug>.guide.json (patterns). Both declare
// sizeRelations.context = { participates, fallback, governs, markers }.
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const r = (...segments) => path.join(repoRoot, ...segments);
const SIZES = ["14", "16", "18"];
const OUTPUT = "src/capabilities/size-context/_participants.generated.scss";

async function readJson(file) {
  return JSON.parse(await fs.readFile(file, "utf8"));
}

async function listRegistry() {
  const dir = r("generated/registry");
  const entries = [];
  for (const name of (await fs.readdir(dir)).filter((file) => file.endsWith(".json")).sort()) {
    const registry = await readJson(path.join(dir, name));
    const context = registry?.sizeRelations?.context;
    if (!context) continue;
    entries.push({ slug: registry.slug ?? name.replace(/\.json$/u, ""), tag: registry.tag, kind: "component", context, compound: isCompound(registry.sizeRelations) });
  }
  return entries;
}

async function listGuides() {
  const dir = r("src/patterns");
  const entries = [];
  for (const slug of (await fs.readdir(dir, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()) {
    const file = path.join(dir, slug, `${slug}.guide.json`);
    try {
      const guide = await readJson(file);
      const context = guide?.sizeRelations?.context;
      if (!context) continue;
      entries.push({ slug, tag: guide.tag ?? `n-${slug}`, kind: "pattern", context, compound: isCompound(guide.sizeRelations) });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return entries;
}

// A compound owner renders participants of its own: it declares component-size
// relations. With no ambient context it exports its fallback into them, so an
// omitted Date Time Editor's Calendar reads 16, not Calendar's own 14.
function isCompound(sizeRelations) {
  return Object.values(sizeRelations?.relations ?? {}).some((relation) => relation?.kind === "component-size");
}

function assertContext(entry) {
  const { context, slug } = entry;
  if (typeof context.participates !== "boolean") throw new Error(`${slug}: context.participates must be a boolean.`);
  if (context.map === undefined && !SIZES.includes(String(context.fallback))) throw new Error(`${slug}: context.fallback must be 14, 16 or 18.`);
  if (context.map !== undefined && Object.keys(context.map).sort().join(",") !== "14,16,18") throw new Error(`${slug}: context.map must map exactly 14, 16 and 18.`);
  if (typeof context.governs !== "string" || !context.governs.trim()) throw new Error(`${slug}: context.governs must name the governed region.`);
  for (const marker of context.markers ?? []) {
    if (typeof marker !== "string" || !marker.includes("{size}")) throw new Error(`${slug}: marker "${marker}" must contain {size}.`);
  }
  if (context.boundary !== undefined && !["host", "root", "none"].includes(context.boundary)) throw new Error(`${slug}: context.boundary must be host, root or none.`);
  if (context.map !== undefined && context.boundary !== "none") throw new Error(`${slug}: a mapped context (a dimension axis) sets no boundary: declare boundary none.`);
  if (context.boundary === "root" && !(context.markers ?? []).length) throw new Error(`${slug}: context.boundary root needs markers.`);
}

// boundary "root" keeps the host out: its markers carry the boundary, so a
// Tooltip's size reaches its popup and never the trigger the host wraps.
function explicitSelectors(entry, size) {
  const selectors = entry.context.boundary === "root" ? [] : [`${entry.tag}[size="${size}"]`];
  for (const marker of entry.context.markers ?? []) selectors.push(marker.replaceAll("{size}", size));
  return selectors;
}

function omittedSelectors(entry) {
  const selectors = entry.context.boundary === "root" ? [] : [`${entry.tag}:not([size])`];
  for (const marker of entry.context.markers ?? []) selectors.push(omittedMarker(marker));
  return selectors;
}

// `.callout[data-size="{size}"]` → `.callout:not([data-size])`;
// `.tag--{size}` → `.tag:not(.tag--14, .tag--16, .tag--18)`.
function omittedMarker(marker) {
  const attribute = marker.match(/^(.*)\[([a-z-]+)="\{size\}"\]$/u);
  if (attribute) return `${attribute[1]}:not([${attribute[2]}])`;
  const className = marker.match(/^(\.[a-z-]+?)(-{1,2}(?:size-)?)\{size\}$/u);
  if (className) return `${className[1]}:not(${SIZES.map((size) => `${className[1]}${className[2]}${size}`).join(", ")})`;
  throw new Error(`size-context: cannot derive an omitted guard from marker "${marker}".`);
}

export async function buildSizeContext() {
  const entries = [...(await listRegistry()), ...(await listGuides())];
  for (const entry of entries) assertContext(entry);
  const participants = entries.filter((entry) => entry.context.participates);
  // An owner with boundary none (a dimension axis mapped from the context, like
  // Avatar) reads a context and never sets one, so it neither bounds nor exports.
  const setters = participants.filter((entry) => entry.context.boundary !== "none");
  const exporters = setters.filter((entry) => entry.compound || String(entry.context.fallback) !== "16");
  const lines = [
    "// Generated by scripts/build-size-context.mjs from sizeRelations.context in",
    "// recipes and pattern guides. Do not edit.",
    "//",
    "// A participant's explicit size is a boundary for everything under it. A",
    "// compound owner (one with component-size relations) and any owner whose",
    "// fallback is not 16 export that fallback when no context is ambient.",
    "// Regions and the property live in",
    "// src/foundations/semantics/size-context/_index.scss.",
    "",
    `// Participants (${participants.length}): ${participants.map((entry) => entry.slug).join(", ")}.`,
    "",
  ];
  for (const size of SIZES) {
    const selectors = setters.flatMap((entry) => explicitSelectors(entry, size));
    if (!selectors.length) continue;
    lines.push(`:is(\n  ${selectors.join(",\n  ")}\n) {\n  --size-context: ${size};\n}`, "");
  }
  if (exporters.length) {
    lines.push("@container style(--size-context: none) {");
    for (const entry of exporters) {
      lines.push(`  // ${entry.slug}: fallback ${entry.context.fallback} into ${entry.context.governs}`);
      lines.push(`  :is(${omittedSelectors(entry).join(", ")}) {\n    --size-context: ${entry.context.fallback};\n  }`);
    }
    lines.push("}", "");
  }
  // Write only on a change, so an unchanged run leaves the file and its mtime alone.
  const content = lines.join("\n");
  const current = await fs.readFile(r(OUTPUT), "utf8").catch(() => "");
  if (current !== content) await fs.writeFile(r(OUTPUT), content);
  return { participants: participants.length, exporters: exporters.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const summary = await buildSizeContext();
  console.log(`size-context: ${summary.participants} participants, ${summary.exporters} fallback exporters → ${OUTPUT}`);
}
