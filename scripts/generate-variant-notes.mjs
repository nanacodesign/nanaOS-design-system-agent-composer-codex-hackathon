#!/usr/bin/env node
// =============================================================================
// generate-variant-notes — compact variant note payload for catalog playgrounds.
//
// Component pages need each variant's note plus the value pool used to confirm
// a playground control really is that variant.
//
// Source of truth: src/catalog/variant-notes.json (see scripts/lib/variant-notes.mjs).
// =============================================================================

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  VARIANT_NOTES_OUTPUT,
  VARIANT_NOTES_SOURCE,
  coverageViolations,
  noteCoverage,
  readRegistryVariants,
  readVariantNotes,
} from "./lib/variant-notes.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const r = (...segments) => path.join(root, ...segments);

async function buildPayload() {
  const [pkg, variants, notes] = await Promise.all([
    fs.readFile(r("package.json"), "utf8").then(JSON.parse),
    readRegistryVariants(),
    readVariantNotes(),
  ]);

  const violations = coverageViolations(noteCoverage(variants, notes));
  if (violations.length > 0) {
    const error = new Error(`variant note coverage is incomplete:\n  - ${violations.join("\n  - ")}`);
    error.coverage = violations;
    throw error;
  }

  return {
    version: pkg.version,
    source: {
      notes: VARIANT_NOTES_SOURCE,
      registry: "generated/registry/*.json",
      generatedBy: "scripts/generate-variant-notes.mjs",
    },
    summary: { variants: variants.length },
    variants: Object.fromEntries(variants.map((variant) => [
      variant.key,
      {
        names: variant.names,
        note: notes.get(variant.key),
        values: variant.values,
        usedBy: variant.usedBy,
      },
    ])),
  };
}

export async function main() {
  const payload = await buildPayload();
  const next = `${JSON.stringify(payload, null, 2)}\n`;

  const target = r(VARIANT_NOTES_OUTPUT);
  const temporary = `${target}.tmp`;
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(temporary, next);
  JSON.parse(await fs.readFile(temporary, "utf8"));
  await fs.rename(temporary, target);
  console.error(`[generate-variant-notes] synced ${payload.summary.variants} variant notes into ${VARIANT_NOTES_OUTPUT}`);
}

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  main().catch((error) => {
    console.error("[generate-variant-notes] FAILED");
    console.error(error.coverage ? error.message : error);
    process.exitCode = 1;
  });
}
