// =============================================================================
// variant-notes — shared loader for the variant note SSOT.
//
// One note per variant axis, authored in src/catalog/variant-notes.json and
// keyed by the kebab-case variant name. scripts/generate-variant-notes.mjs reads
// through here to build the playground legend tooltips.
//
// Coverage is a closed set: every variant declared by a recipe or explicitly
// exposed by a pattern guide needs a note, and every note needs a variant.
// generate-variant-notes fails in both directions, so a newly authored public axis
// fails the check until its note exists.
// =============================================================================

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveContentBlockGuide } from "./content-block-metadata.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..");
const r = (...segments) => path.join(root, ...segments);

export const VARIANT_NOTES_SOURCE = "src/catalog/variant-notes.json";
export const VARIANT_NOTES_OUTPUT = "catalog/data/variant-notes.json";
const REGISTRY_ROOT = "generated/registry";
const PATTERN_ROOT = "src/patterns";

export function variantKey(name) {
  return String(name)
    .replace(/^variant:/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[_\s]+/g, "-")
    .toLowerCase();
}

async function readJson(file) {
  return JSON.parse(await fs.readFile(r(file), "utf8"));
}

/** Note text keyed by kebab-case variant name. */
export async function readVariantNotes() {
  const source = await readJson(VARIANT_NOTES_SOURCE);
  const notes = source?.notes ?? {};
  return new Map(Object.entries(notes).map(([key, note]) => [variantKey(key), String(note)]));
}

/**
 * Pattern props opt into the shared variant notes deliberately. This avoids
 * merging unrelated pattern vocabularies into component axes merely because
 * they happen to reuse a short name such as kind or layout.
 */
export async function readIndexedPatternVariants() {
  const directories = await fs.readdir(r(PATTERN_ROOT), { withFileTypes: true });
  const files = (
    await Promise.all(directories
      .filter((entry) => entry.isDirectory())
      .map(async (entry) => {
        const directory = path.posix.join(PATTERN_ROOT, entry.name);
        const entries = await fs.readdir(r(directory), { withFileTypes: true });
        return entries
          .filter((candidate) => candidate.isFile() && candidate.name.endsWith(".guide.json"))
          .map((candidate) => path.posix.join(directory, candidate.name));
      }))
  ).flat().sort();

  const byKey = new Map();
  for (const file of files) {
    const guide = resolveContentBlockGuide(await readJson(file));
    const slug = path.basename(path.dirname(file));
    const patternName = String(guide.name || slug).replace(/\s+Pattern$/, "");
    for (const prop of guide.props ?? []) {
      if (prop.systemIndex !== true || prop.binding === "runtime" || typeof prop.type === "string") continue;
      if (!Array.isArray(prop.type) || prop.type.length === 0) {
        throw new Error(`${file}: systemIndex prop ${prop.name} must declare a non-empty array type`);
      }
      if (prop.default != null && !prop.type.map(String).includes(String(prop.default))) {
        throw new Error(`${file}: systemIndex prop ${prop.name} default must be one of its public values`);
      }

      const key = variantKey(prop.name);
      const entry = byKey.get(key) ?? {
        key,
        names: new Set(),
        values: new Set(),
        valueLabels: new Map(),
        usedBy: new Map(),
      };
      entry.names.add(String(prop.name));
      for (const value of prop.type) entry.values.add(String(value));
      for (const [rawValue, rawLabel] of Object.entries(prop.valueLabels ?? {})) {
        const value = String(rawValue);
        const label = String(rawLabel).trim();
        if (!prop.type.map(String).includes(value)) {
          throw new Error(`${file}: systemIndex prop ${prop.name} valueLabels contains unknown value ${value}`);
        }
        if (!label) {
          throw new Error(`${file}: systemIndex prop ${prop.name} valueLabels.${value} must not be empty`);
        }
        // A label that only repeats its value would show as "center · center".
        if (label === value) continue;
        const existingLabel = entry.valueLabels.get(value);
        if (existingLabel && existingLabel !== label) {
          throw new Error(`${file}: systemIndex prop ${prop.name} value ${value} has conflicting labels`);
        }
        entry.valueLabels.set(value, label);
      }
      const previousUsage = entry.usedBy.get(patternName);
      const hasDefault = Object.hasOwn(prop, "default") || Boolean(previousUsage?.hasDefault);
      entry.usedBy.set(patternName, {
        name: patternName,
        values: [...new Set([...(previousUsage?.values ?? []), ...prop.type.map(String)])],
        hasDefault,
        default: Object.hasOwn(prop, "default")
          ? String(prop.default)
          : previousUsage?.default ?? "",
      });
      byKey.set(key, entry);
    }
  }

  const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
  return [...byKey.values()]
    .map((entry) => ({
      key: entry.key,
      names: [...entry.names].sort(),
      values: [...entry.values].sort((a, b) => collator.compare(a, b)),
      valueLabels: Object.fromEntries(
        [...entry.valueLabels.entries()].sort(([a], [b]) => collator.compare(a, b))
      ),
      usedBy: [...entry.usedBy.values()].sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

/** Every public variant, with the value pool merged across components and opted-in patterns. */
export async function readRegistryVariants() {
  const [entries, patternVariants] = await Promise.all([
    fs.readdir(r(REGISTRY_ROOT), { withFileTypes: true }),
    readIndexedPatternVariants(),
  ]);
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => path.posix.join(REGISTRY_ROOT, entry.name))
    .sort();
  const registries = await Promise.all(files.map(readJson));

  const byKey = new Map();
  for (const registry of registries) {
    if (registry.owner === "pattern") continue;
    for (const [name, values] of Object.entries(registry.variants ?? {})) {
      const key = variantKey(name);
      const entry = byKey.get(key) ?? { key, names: new Set(), values: new Set(), usedBy: new Set() };
      entry.names.add(name);
      for (const value of Array.isArray(values) ? values : []) entry.values.add(String(value));
      entry.usedBy.add(registry.name);
      byKey.set(key, entry);
    }
  }
  for (const patternVariant of patternVariants) {
    // An explicitly indexed pattern prop is public even when no recipe-backed
    // component uses the same axis. Keep it in the shared notes inventory so
    // its values can appear in catalog tooltips.
    const entry = byKey.get(patternVariant.key) ?? {
      key: patternVariant.key,
      names: new Set(),
      values: new Set(),
      usedBy: new Set(),
    };
    for (const name of patternVariant.names) entry.names.add(name);
    for (const value of patternVariant.values) entry.values.add(value);
    for (const usage of patternVariant.usedBy) entry.usedBy.add(usage.name);
    byKey.set(patternVariant.key, entry);
  }

  const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
  return [...byKey.values()]
    .map((entry) => ({
      key: entry.key,
      names: [...entry.names].sort(),
      values: [...entry.values].sort((a, b) => collator.compare(a, b)),
      usedBy: [...entry.usedBy].sort(),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

/** Missing (variant without note) and orphaned (note without variant) keys. */
export function noteCoverage(variants, notes) {
  const declared = new Set(variants.map((variant) => variant.key));
  return {
    missing: variants.filter((variant) => !notes.get(variant.key)?.trim()).map((variant) => variant.key),
    orphaned: [...notes.keys()].filter((key) => !declared.has(key)).sort(),
  };
}

export function coverageViolations({ missing, orphaned }) {
  return [
    ...missing.map((key) => (
      `${key}: variant has no note — add "${key}" to ${VARIANT_NOTES_SOURCE}`
    )),
    ...orphaned.map((key) => (
      `${key}: note has no variant — remove "${key}" from ${VARIANT_NOTES_SOURCE}`
    )),
  ];
}
