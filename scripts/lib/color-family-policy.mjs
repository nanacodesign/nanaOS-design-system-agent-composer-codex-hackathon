import { readFileSync } from "node:fs";
import { canonicalBrandColor, canonicalColor, isLightnessEndpoint } from "../../packages/brand/color-precision.js";
import { parseBrandPrimitiveName } from "../../packages/brand/primitive-names.js";

export const SYSTEM_COLOR_FAMILIES = Object.freeze(JSON.parse(readFileSync(
  new URL("../../src/foundations/primitives/color/families.json", import.meta.url), "utf8",
)));

/**
 * The System family a primitive belongs to: the longest family name the
 * primitive starts with, followed by its lightness (`rose-vivid-62` is in
 * rose-vivid, `rose-83` in rose). Null when no family matches.
 */
export function systemColorFamily(name) {
  let found = null;
  for (const family of Object.keys(SYSTEM_COLOR_FAMILIES)) {
    if ((name === family || new RegExp(`^${family}-\\d`).test(name)) && (!found || family.length > found.length)) found = family;
  }
  return found;
}

/** Enforce the authored family anchors before publishing any derived output. */
export function assertFamilyColorPrimitives(text, { label = "color primitives", brandSeed } = {}) {
  const source = text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " ")).replace(/\/\/[^\n]*/g, "");
  const failures = [];
  for (const match of source.matchAll(/(--([\w-]+))\s*:\s*oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)(?:\s*\/[^)]*)?\)\s*;/g)) {
    const [, token, name, L, C, H] = match;
    const brand = parseBrandPrimitiveName(name);
    const isBrand = Boolean(brand);
    const family = isBrand ? `${brand.family}-${brand.brandCode}` : (systemColorFamily(name) ?? name.split("-")[0]);
    // Brand L 0/100 entries are black/white, outside the Seed family.
    // Achromatic ink/surface fallbacks are named neutral and keep C/H 0.
    const brandAnchor = brandSeed && (isLightnessEndpoint(Number(L)) || brand?.family === "neutral" ? { C: 0, H: 0 } : canonicalBrandColor(brandSeed));
    const anchor = isBrand ? brandAnchor : SYSTEM_COLOR_FAMILIES[family];
    const normalized = anchor && canonicalColor({ L: Number(L), C: anchor.C, H: anchor.H });
    // Brand chroma is fitted independently at each lightness. Only the Seed
    // hue is shared; neutral entries and black/white endpoints stay achromatic.
    const chromaMatches = isBrand && brand?.family !== "neutral" && !isLightnessEndpoint(Number(L))
      ? Number(C) > 0
      : Number(C) === anchor?.C;
    if (!anchor || anchor.C !== normalized.C || anchor.H !== normalized.H
      || !chromaMatches || Number(H) !== anchor.H) {
      const line = source.slice(0, match.index).split("\n").length;
      const policy = isBrand ? "must preserve the Seed hue while allowing fitted chroma; neutral colors and endpoints use C/H 0": "must keep its fixed family C/H; only L varies";
      failures.push(`${label}:${line} ${token}: ${family} ${policy}${anchor ? ` (anchor ${anchor.C} / ${anchor.H})` : " (missing family anchor)"}.`);
    }
    if (!isBrand && isLightnessEndpoint(Number(L)) && family !== "white" && family !== "black") {
      const line = source.slice(0, match.index).split("\n").length;
      failures.push(`${label}:${line} ${token}: L ${L}% is ${Number(L) === 0 ? "black": "white"}; use --${Number(L) === 0 ? "black": "white"} or an alpha of a lower-L family member instead of a ${family} endpoint.`);
    }
  }
  if (failures.length) throw new Error(failures.join("\n"));
}
