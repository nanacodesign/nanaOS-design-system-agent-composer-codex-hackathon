#!/usr/bin/env node
// =============================================================================
// scripts/generate-media-scrim-contract.mjs
//
// Emits generated/contracts/media-scrim.json — the machine-readable manifest
// for the Media Scrim capability (contract id `nanaos.media-scrim`).
//
// Every value-bearing field is DERIVED from the one rendering source,
// src/capabilities/media/media-scrim.css, so the manifest cannot drift from the
// CSS a consumer actually loads:
//
//   sha256              ← hash of the authored bytes
//   lightAlpha/darkAlpha← the two light-dark() branches of --media-scrim-color
//   transition          ← --media-scrim-duration / --media-scrim-easing
//   attribute/values    ← the [data-media-treatment="…"] hooks in the selectors
//   themeMechanism      ← light-dark() + inherited color-scheme (no JS, no
//                         prefers-color-scheme branch of its own)
//   cssExport/contractExport ← package.json "exports"
//
// The identity and values are fixed expectations. Both repositories
// implementing nanaos.media-scrim publish the same manifest, so a client
// can compare its installed CSS against `sha256` without diffing text. A
// change to any fixed value is a new contract/versioning decision, not a
// regeneration detail.
//
// Usage:
//   node scripts/generate-media-scrim-contract.mjs           — write
// =============================================================================

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const r = (...segments) => path.join(repoRoot, ...segments);

export const MEDIA_SCRIM_SOURCE = "src/capabilities/media/media-scrim.css";
export const MEDIA_SCRIM_CONTRACT = "generated/contracts/media-scrim.json";

const CONTRACT_ID = "nanaos.media-scrim";
const CSS_EXPORT_SUBPATH = "./css/media-scrim";
const CONTRACT_EXPORT_SUBPATH = "./contracts/media-scrim";
const CSS_EXPORT_TARGET = "./dist/nanaos.media-scrim.css";
const CONTRACT_EXPORT_TARGET = "./contracts/media-scrim.json";
const FROZEN_SHA256 = "7052200a3ddfec2cbcb4f6fa2f46674028066df6eadfe210416f800cbaaffe78";
const FROZEN_ATTRIBUTE = "data-media-treatment";
const FROZEN_VALUES = ["scrim", "none"];
const FROZEN_LIGHT_ALPHA = 0;
const FROZEN_DARK_ALPHA = 0.16;
const FROZEN_DURATION_MS = 160;
const FROZEN_EASING = "ease-out";

/** `rgb(0 0 0 / 16%)` → 0.16; `rgb(0 0 0 / 0%)` → 0. */
function alphaOf(branch, source) {
  const match = /rgb\(\s*0\s+0\s+0\s*\/\s*([0-9.]+)%\s*\)/.exec(branch);
  if (!match) {
    throw new Error(
      `${source}: the ${branch.includes("/") ? "" : ""}--media-scrim-color branch ${JSON.stringify(branch.trim())} ` +
        `is not a black rgb() with a percentage alpha. The scrim dims media with a black alpha only — ` +
        `it never touches the image's or the viewport's own opacity.`,
    );
  }
  return Number(match[1]) / 100;
}

export function deriveManifest(css, bytes, exportsMap) {
  const fail = (message) => {
    throw new Error(`${MEDIA_SCRIM_SOURCE}: ${message}`);
  };

  const color = /--media-scrim-color:\s*light-dark\(([\s\S]*?)\);/.exec(css);
  if (!color) fail("--media-scrim-color must be a light-dark() pair.");
  const branches = color[1].split(",");
  if (branches.length !== 2) fail("--media-scrim-color needs exactly two light-dark() branches.");

  const duration = /--media-scrim-duration:\s*([0-9.]+)ms;/.exec(css);
  if (!duration) fail("--media-scrim-duration must be declared in milliseconds.");
  const easing = /--media-scrim-easing:\s*([a-z-]+);/.exec(css);
  if (!easing) fail("--media-scrim-easing must be declared.");

  const attributes = new Set(
    [...css.matchAll(/\[([a-z-]+)="([a-z-]+)"\]/g)].map(([, name]) => name),
  );
  if (attributes.size !== 1) {
    fail(`the capability owns exactly one attribute hook; found ${[...attributes].join(", ") || "none"}.`);
  }
  const attribute = [...attributes][0];
  const values = [
    ...new Set([...css.matchAll(new RegExp(`\\[${attribute}="([a-z-]+)"\\]`, "g"))].map(([, value]) => value)),
  ];

  // The capability resolves its theme purely through the inherited
  // `color-scheme` that light-dark() reads. If it ever grew its own
  // prefers-color-scheme branch or a scripted root attribute, the declared
  // mechanism would be a lie, so refuse to emit one.
  if (/prefers-color-scheme/.test(css)) {
    fail(
      "the scrim must not branch on prefers-color-scheme itself — it inherits color-scheme " +
        "so the nearest explicit [data-theme] beats the OS setting (src/rules/_color-scheme.rules.scss).",
    );
  }

  const cssExport = exportsMap[CSS_EXPORT_SUBPATH];
  const contractExport = exportsMap[CONTRACT_EXPORT_SUBPATH];
  if (cssExport !== CSS_EXPORT_TARGET) {
    throw new Error(
      `package.json must map "${CSS_EXPORT_SUBPATH}" to "${CSS_EXPORT_TARGET}"; found ${JSON.stringify(cssExport)}.`,
    );
  }
  if (contractExport !== CONTRACT_EXPORT_TARGET) {
    throw new Error(
      `package.json must map "${CONTRACT_EXPORT_SUBPATH}" to "${CONTRACT_EXPORT_TARGET}"; found ${JSON.stringify(contractExport)}.`,
    );
  }

  const derivedAttribute = attribute;
  const derivedValues = values;
  const derivedLightAlpha = alphaOf(branches[0], MEDIA_SCRIM_SOURCE);
  const derivedDarkAlpha = alphaOf(branches[1], MEDIA_SCRIM_SOURCE);
  if (derivedAttribute !== FROZEN_ATTRIBUTE) {
    fail(`the contract owns ${JSON.stringify(FROZEN_ATTRIBUTE)}, not ${JSON.stringify(derivedAttribute)}.`);
  }
  if (
    derivedValues.length !== FROZEN_VALUES.length ||
    derivedValues.some((value, index) => value !== FROZEN_VALUES[index])
  ) {
    fail(`contract values must be ${JSON.stringify(FROZEN_VALUES)}, found ${JSON.stringify(derivedValues)}.`);
  }
  if (derivedLightAlpha !== FROZEN_LIGHT_ALPHA || derivedDarkAlpha !== FROZEN_DARK_ALPHA) {
    fail(`contract alpha values must be light ${FROZEN_LIGHT_ALPHA} and dark ${FROZEN_DARK_ALPHA}.`);
  }
  if (Number(duration[1]) !== FROZEN_DURATION_MS || easing[1] !== FROZEN_EASING) {
    fail(`contract transition must be ${FROZEN_DURATION_MS}ms ${FROZEN_EASING}.`);
  }
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (hash !== FROZEN_SHA256) {
    fail(`contract source hash changed: expected ${FROZEN_SHA256}, found ${hash}. Coordinate the CSS change with the consumer before changing the contract.`);
  }

  return {
    id: CONTRACT_ID,
    cssExport: `nanaos${CSS_EXPORT_SUBPATH.slice(1)}`,
    contractExport: `nanaos${CONTRACT_EXPORT_SUBPATH.slice(1)}`,
    sha256: hash,
    attribute,
    values,
    themeMechanism: "inherited-color-scheme",
    lightAlpha: derivedLightAlpha,
    darkAlpha: derivedDarkAlpha,
    transition: {
      durationMs: Number(duration[1]),
      easing: easing[1],
    },
  };
}

export async function buildMediaScrimContract() {
  const bytes = await fs.readFile(r(MEDIA_SCRIM_SOURCE));
  const manifest = JSON.parse(await fs.readFile(r("package.json"), "utf8"));
  return deriveManifest(bytes.toString("utf8"), bytes, manifest.exports);
}

export async function main() {
  const contract = await buildMediaScrimContract();
  const serialized = `${JSON.stringify(contract, null, 2)}\n`;
  const target = r(MEDIA_SCRIM_CONTRACT);

  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, serialized);
  console.error(`[media-scrim] wrote ${MEDIA_SCRIM_CONTRACT} (sha256 ${contract.sha256}).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
