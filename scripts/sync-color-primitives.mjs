#!/usr/bin/env node
// =============================================================================
// sync-color-primitives — OKLCH → HSL fallback + contracts sync (color-only)
//
// Reads OKLCH declarations in:
//   - src/foundations/primitives/color/_oklch.scss
//
// Regenerates:
//   - src/foundations/primitives/color/_hsl.scss            (full rewrite)
//   - packages/brand/system.js                              (system role references for the brand engine)
//   - src/foundations/primitives/color/_brand.scss           (minimal brand primitive palette)
//   - src/foundations/semantics/color/_brand.scss            (brand roles → brand primitives)
//   - src/foundations/semantics/color/_brand-scope.scss      ([data-brand-color] brand/system → brand primitives)
//   - generated/contracts/tokens.source.json                (primitive.color + semantic.color)
//   - generated/contracts/tokens.json                       (primitive.color + semantic.color)
//
// Semantic color names come from the SCSS declarations alone: a name they no
// longer declare leaves both contracts.
//
// Color math: Björn Ottosson's Oklab → Linear sRGB (public domain).
// No external dependencies.
//
// Flags:
//   --verbose  Print per-token conversion table.
// =============================================================================

import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { deriveCoreBrand, renderCorePrimitiveFile, renderCoreScopeFile, renderCoreSemanticFile } from "./lib/brand-core.mjs";
import { SYSTEM_SEMANTIC_SOURCES, extractSystemRoles, renderSystemModule } from "./lib/brand-system.mjs";
import { BRAND_METADATA, BRAND_SCOPE_METADATA } from "./lib/brand-application.mjs";
import { brandSemanticInfo } from "../packages/brand/recipes.js";
import { canonicalColor, formatOklch, primitiveLightness } from "../packages/brand/color-precision.js";
import { brandChromaPart, parseBrandPrimitiveName } from "../packages/brand/primitive-names.js";
import { assertFamilyColorPrimitives } from "./lib/color-family-policy.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

const OKLCH_PATH = resolve(ROOT, "src/foundations/primitives/color/_oklch.scss");
const HSL_PATH = resolve(ROOT, "src/foundations/primitives/color/_hsl.scss");
const BRAND_SYSTEM_PATH = resolve(ROOT, "packages/brand/system.js");
const BRAND_PRIMITIVE_PATH = resolve(ROOT, "src/foundations/primitives/color/_brand.scss");
const BRAND_SEMANTIC_PATH = resolve(ROOT, "src/foundations/semantics/color/_brand.scss");
const BRAND_SCOPE_PATH = resolve(ROOT, "src/foundations/semantics/color/_brand-scope.scss");
const BRAND_CONFIG_PATH = resolve(ROOT, "brand.config.json");
const TOKENS_SRC_PATH = resolve(ROOT, "generated/contracts/tokens.source.json");
const TOKENS_PATH = resolve(ROOT, "generated/contracts/tokens.json");

const args = new Set(process.argv.slice(2));
const VERBOSE = args.has("--verbose");

// -----------------------------------------------------------------------------
// Color math: OKLCH → sRGB hex → HSL
// -----------------------------------------------------------------------------

function oklchToOklab(L, C, H) {
  const h = (H * Math.PI) / 180;
  return { L, a: C * Math.cos(h), b: C * Math.sin(h) };
}

function oklabToLinearSrgb({ L, a, b }) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

function linearToSrgb(v) {
  const c = Math.max(0, Math.min(1, v));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

function oklchToSrgb(Lpct, C, H) {
  const lab = oklchToOklab(Lpct / 100, C, H);
  const lin = oklabToLinearSrgb(lab);
  return {
    r: linearToSrgb(lin.r),
    g: linearToSrgb(lin.g),
    b: linearToSrgb(lin.b),
  };
}

function srgbToHex({ r, g, b }, alpha) {
  const to2 = (x) =>
    Math.round(Math.max(0, Math.min(1, x)) * 255)
      .toString(16)
      .padStart(2, "0");
  const base = `#${to2(r)}${to2(g)}${to2(b)}`;
  if (alpha == null || alpha >= 1) return base;
  return base + to2(alpha);
}

function srgbToHsl({ r, g, b }) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      case b:
        h = ((r - g) / d + 4) * 60;
        break;
    }
  }
  let hRounded = Math.round(h);
  const sRounded = Math.round(s * 100);
  const lRounded = Math.round(l * 100);
  // Normalize: hue has no meaning when achromatic, and 360 == 0.
  if (sRounded === 0) hRounded = 0;
  if (hRounded === 360) hRounded = 0;
  return { h: hRounded, s: sRounded, l: lRounded };
}

// -----------------------------------------------------------------------------
// SCSS parsing
// -----------------------------------------------------------------------------

// Match lines like:
//   --neutral-20: oklch(20% 0 0);
//   --black-a20: oklch(0% 0 0 / 20%);
// with optional trailing comment. Hues are unitless.
const OKLCH_DECL = /--([a-z][a-z0-9-]*)\s*:\s*oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)%)?\s*\)\s*;/gi;

// Reject source drift before any derived files are written. All color creation
// paths share the engine's coordinates; this is a build rule, not display polish.
export function assertCanonicalColorPrimitives(text, label = "color primitives") {
  const source = text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "))
    .replace(/\/\/[^\n]*/g, "");
  const failures = [];
  // A Display P3 block restates Primitives with another chroma under the same
  // name, so the collision suffix (which encodes the sRGB chroma) is not
  // checked inside it; precision, lightness and alpha still are.
  const p3Blocks = [...source.matchAll(/@media\s*\(color-gamut:\s*p3\)\s*\{[\s\S]*?\}\s*\}/g)].map((block) => [block.index, block.index + block[0].length]);
  const insideP3 = (index) => p3Blocks.some(([start, end]) => index >= start && index < end);
  for (const match of source.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    if (/^oklch\(/.test(match[2].trim())) continue;
    const line = source.slice(0, match.index).split("\n").length;
    failures.push(`${label}:${line} ${match[1]}: Primitive colors must store literal OKLCH values; aliases are forbidden. Rename the token and every consumer to its actual L value.`);
  }
  for (const match of source.matchAll(/(--[\w-]+)\s*:\s*(oklch\(([^)]*)\))\s*;/g)) {
    const parts = match[3].match(/^\s*(\d+)%\s+(\d+(?:\.\d{1,4})?)\s+(\d+)(?:\s*\/\s*(\d+)%)?\s*$/);
    const values = match[3].trim().split(/[\s/%]+/).filter(Boolean).map(Number);
    const color = { L: values[0], C: values[1], H: values[2], ...(values[3] == null ? {} : { alpha: values[3] / 100 }) };
    const normalized = canonicalColor(color);
    if (!parts || ![color.L, color.C, color.H].every(Number.isFinite)
      || color.L !== normalized.L || color.C !== normalized.C || color.H !== normalized.H
      || (color.alpha ?? 1) !== (normalized.alpha ?? 1)) {
      const line = source.slice(0, match.index).split("\n").length;
      failures.push(`${label}:${line} ${match[1]}: ${match[2]} must use ${formatOklch(color)} (L/H round half-up to integers; C truncates to four decimals; alpha truncates to an integer percentage).`);
    }
    const name = match[1];
    if (primitiveLightness(name.slice(2)) !== color.L) {
      const line = source.slice(0, match.index).split("\n").length;
      failures.push(`${label}:${line} ${name}: token lightness must equal the actual L value ${color.L}; aliases and mismatched names are forbidden.`);
    }
    const alphaSegment = name.match(/-a(\d+)(?=-|$)/)?.[1];
    const expectedAlpha = normalized.alpha == null ? undefined : String(Math.round(normalized.alpha * 100)).padStart(2, "0");
    if (alphaSegment !== expectedAlpha) {
      const line = source.slice(0, match.index).split("\n").length;
      failures.push(`${label}:${line} ${name}: token alpha must use the final integer percentage${expectedAlpha == null ? " (opaque colors omit alpha)" : ` -a${expectedAlpha}`}.`);
    }
    const brandPrimitive = parseBrandPrimitiveName(name.slice(2));
    const chromaSegment = brandPrimitive?.C == null ? undefined : name.match(/-(c\d+)(?=-|$)/)?.[1];
    if (chromaSegment != null && !insideP3(match.index) && chromaSegment !== brandChromaPart(normalized.C)) {
      const line = source.slice(0, match.index).split("\n").length;
      failures.push(`${label}:${line} ${name}: collision chroma suffix must encode the final C times 10000, padded to four digits (0.0177 becomes c0177; 0.12 becomes c1200). Regenerate the name from the saved color.`);
    }
  }
  if (failures.length) throw new Error(failures.join("\n"));
}

function extractOklchDecls(scssText) {
  const decls = [];
  for (const m of scssText.matchAll(OKLCH_DECL)) {
    decls.push({
      name: m[1],
      L: parseFloat(m[2]),
      C: parseFloat(m[3]),
      H: parseFloat(m[4]),
      alpha: m[5] != null ? parseFloat(m[5]) / 100 : null,
    });
  }
  return decls;
}

// Convert an OKLCH decl to a snapshot including hex + HSL strings.
export function computeConversion(decl) {
  // Special-case pure white/black to avoid floating-point noise.
  let hex;
  let hsl;
  if (decl.L >= 100 && decl.C === 0) {
    hex = srgbToHex({ r: 1, g: 1, b: 1 }, decl.alpha);
    hsl = { h: 0, s: 0, l: 100 };
  } else if (decl.L <= 0 && decl.C === 0) {
    hex = srgbToHex({ r: 0, g: 0, b: 0 }, decl.alpha);
    hsl = { h: 0, s: 0, l: 0 };
  } else {
    const rgb = oklchToSrgb(decl.L, decl.C, decl.H);
    hex = srgbToHex(rgb, decl.alpha);
    hsl = srgbToHsl(rgb);
  }
  const hslStr =
    decl.alpha != null
      ? `hsl(${hsl.h} ${hsl.s}% ${hsl.l}% / ${Math.round(decl.alpha * 100)}%)`
      : `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)`;
  return { ...decl, hex, hsl, hslStr };
}

// -----------------------------------------------------------------------------
// File regeneration
// -----------------------------------------------------------------------------

// Given the original OKLCH file, emit an HSL mirror preserving section layout
// (comments + blank lines between sections). Strategy: walk the original lines,
// and for each OKLCH decl line emit the matching HSL decl; keep comments and
// blank lines as-is; drop the @supports wrapper.
function regenerateHslFromOklch(oklchText, oklchHeader, conversionsByName) {
  const lines = oklchText.split("\n");
  const out = [oklchHeader, ""];
  let inSupports = false;
  let inRoot = false;
  let depth = 0;

  for (const line of lines) {
    // Skip the OKLCH file's leading comment block — we use our own header.
    if (!inSupports && !inRoot) {
      if (/^\s*@supports\b/.test(line)) {
        inSupports = true;
        out.push(":root {");
        continue;
      }
      continue;
    }
    if (inSupports && !inRoot) {
      if (/:root\s*\{/.test(line)) {
        inRoot = true;
        depth = 1;
        continue;
      }
      continue;
    }
    if (inRoot) {
      if (/\{/.test(line)) depth += (line.match(/\{/g) || []).length;
      if (/\}/.test(line)) depth -= (line.match(/\}/g) || []).length;
      if (depth <= 0) {
        inRoot = false;
        inSupports = false;
        continue;
      }
      // Normalize indent: OKLCH nests @supports > :root (4 spaces).
      // HSL only nests :root (2 spaces). Strip two leading spaces.
      const normalized = line.startsWith("    ") ? line.slice(2) : line;
      const m = normalized.match(OKLCH_DECL);
      if (m) {
        const name = normalized.match(/--([a-z][a-z0-9-]*)/i)[1];
        const conv = conversionsByName.get(name);
        if (!conv) continue;
        const indent = normalized.match(/^\s*/)[0];
        out.push(`${indent}--${name}: ${conv.hslStr}; /* oklch(${fmtOklch(conv)}) */`);
      } else {
        out.push(normalized);
      }
    }
  }
  out.push("}");
  out.push("");
  return out.join("\n");
}

function fmtOklch(conv) {
  const alpha = conv.alpha != null ? ` / ${Math.round(conv.alpha * 100)}%` : "";
  return `${conv.L}% ${conv.C} ${conv.H}${alpha}`;
}

const HSL_HEADER = `// =============================================================================
// Color Palette — HSL Fallback Layer (Layer 1)
//
// ⚠️ AUTO-GENERATED from _oklch.scss by scripts/sync-color-primitives.mjs.
//    DO NOT EDIT by hand. To change values, edit _oklch.scss and run:
//      npm run tokens:sync
//
// ⚠️ NEVER use these directly in components.
//    Always reference through semantics/ tokens.
//
// This file provides HSL fallback values for browsers that do not support
// oklch(). Modern browsers load _oklch.scss which overrides these values.
//
// Token naming: Number = OKLCH perceptual lightness (0–100), not HSL lightness.
// =============================================================================`;

// -----------------------------------------------------------------------------
// Contracts merge
// -----------------------------------------------------------------------------

// Token name → { family, scale }
// Examples:
//   "neutral-20"      → { family: "neutral", scale: "20" }
//   "blue-50-a10"     → { family: "blue",    scale: "50-a10" }
//   "white"           → { family: "white", scale: "100" }   // synthetic
//   "black"           → { family: "black", scale: "0" }     // synthetic
//
// Contract JSON uses nested form:
//   primitive.color[family][scale] = { $type: "color", $value: "#rrggbb[aa]" }
export function splitName(name) {
  if (name === "white") return { family: "white", scale: "100" };
  if (name === "black") return { family: "black", scale: "0" };
  const brand = parseBrandPrimitiveName(name);
  if (brand) return { family: brand.family, scale: brand.scale };
  const match = name.match(/^(.+?)-(\d+(?:-a\d+)?)$/);
  if (match) return { family: match[1], scale: match[2] };
  const [family, ...scale] = name.split("-");
  return { family, scale: scale.join("-") };
}

export function buildPrimitiveColorContract(conversions) {
  const color = {};
  for (const conv of conversions) {
    const { family, scale } = splitName(conv.name);
    color[family] ??= {};
    color[family][scale] = { $type: "color", $value: conv.cssValue ?? conv.hex };
  }
  return color;
}

function mergeSourceContracts(contract, conversions) {
  contract.primitive = contract.primitive ?? {};
  contract.primitive.color = buildPrimitiveColorContract(conversions);
  return contract;
}

function mergeW3cContracts(contract, conversions) {
  contract.color = contract.color ?? {};
  contract.color.primitive = buildPrimitiveColorContract(conversions);
  delete contract.primitive;
  return contract;
}

function primitiveAlias(varName, format) {
  const { family, scale } = splitName(varName);
  return format === "w3c"
    ? `{color.primitive.${family}.${scale}}`
    : `{primitive.color.${family}.${scale}}`;
}

// Preserve the semantic role segment (foreground-default is one brand role,
// not two nested objects). Numeric color-first names remain primitives.
function colorReference(varName, format) {
  const match = varName.match(/^(foreground|syntax|spectrum|background|border|status|state|action|brand-color)-(.+)$/);
  const isPrimitive = primitiveLightness(varName) !== null;
  if (match && !isPrimitive) {
    const group = semanticColorGroup(match[1]);
    return format === "w3c"
      ? `{color.semantic.${group}.${match[2]}}`
      : `{semantic.color.${group}.${match[2]}}`;
  }
  return primitiveAlias(varName, format);
}

const LIGHT_DARK_DECL =
  /--(?<category>foreground|syntax|spectrum|background|border|status|diff|writing|chart|state|action|brand-color)-(?<name>[a-z0-9-]+)\s*:\s*light-dark\((?<pair>[^;]+)\)\s*;/g;

// Surface Semantic values contain nested color-mix/relative-color functions.
// Split only the outer light-dark comma, then retain every Primitive reference
// in the expression instead of dropping the Semantic from generated contracts.
function* lightDarkDeclarations(text) {
  for (const match of text.matchAll(LIGHT_DARK_DECL)) {
    const { pair, ...groups } = match.groups;
    let depth = 0;
    for (let index = 0; index < pair.length; index += 1) {
      if (pair[index] === '(') depth += 1;
      else if (pair[index] === ')') depth -= 1;
      else if (pair[index] === ',' && depth === 0) {
        yield { groups: { ...groups, light: pair.slice(0, index).trim(), dark: pair.slice(index + 1).trim() } };
        break;
      }
    }
  }
}

function semanticColorExpression(value, format) {
  return value.replace(/var\(--([a-z0-9-]+)\)/g, (_, ref) => colorReference(ref, format));
}

const SIMPLE_VAR_DECL =
  /--(?<category>foreground|syntax|spectrum|state|action|brand-color)-(?<name>[a-z0-9-]+)\s*:\s*var\(--(?<ref>[a-z0-9-]+)\)\s*;/g;

// Brand roles and brand-scope remaps reference brand primitives like every
// other semantic. A literal color in a semantic declaration is a
// build error, not a contract value.
const LITERAL_SEMANTIC_COLOR = /^\s*--(?:foreground|syntax|spectrum|background|border|status|diff|writing|chart|state|action|brand-color)-[a-z0-9-]+\s*:[^;]*(?:oklch|hsl|rgb)a?\(|^\s*--(?:foreground|syntax|spectrum|background|border|status|diff|writing|chart|state|action|brand-color)-[a-z0-9-]+\s*:[^;]*#[0-9a-f]{3,8}\b/im;

// An opaque relative color of one Primitive is still a Primitive reference; the
// brand scope composites translucent Brand surfaces over System surfaces with it.
const OPAQUE_PRIMITIVE_REFERENCE = /oklch\(from var\(--[a-z0-9-]+\) l c h \/ 100%\)/g;

export function assertNoLiteralSemanticColor(text, label) {
  const match = text.replace(OPAQUE_PRIMITIVE_REFERENCE, "var(--opaque-primitive)").match(LITERAL_SEMANTIC_COLOR);
  if (match) throw new Error(`${label}: semantic color must reference a primitive, found "${match[0].trim()}"`);
}

const BORDER_DEFAULT_DECL =
  /--border\s*:\s*var\(--(?<ref>[a-z0-9-]+)\)\s*;/;

function semanticColorGroup(category) {
  return category === "status" ? "system" : category;
}

// Spectrum hues carry no meaning; the contract says so where an agent reads them.
const SPECTRUM_METADATA = Object.freeze({
  "$description": "Spectrum hue: tells things apart and decorates; its hue is a chart series hue through the chart tokens. One value in both themes.",
  "$extensions": {
    usage: ["illustration marks", "confetti", "the hue of a chart series, through --chart-categorical-*"],
    constraints: [
      "no-meaning",
      "not-for-status-brand-syntax-text-or-the-only-signal",
      "never-a-chart-mark-directly",
    ],
  },
});

// Writing colors are the colors a writer gives text; the contract
// says what each paints and which pairs keep their contrast.
const WRITING_INK_METADATA = Object.freeze({
  "$description": "Writing text color: the ink a writer gives words or a block (a notes app's Text color). 4.5:1 and Lc 60 on background-default, dim1 and dim2 in both themes.",
  "$extensions": {
    usage: ["a run of text or a block a writer colored", "the letter of a text color swatch"],
    constraints: [
      "chosen-by-the-writer-only",
      "not-for-status-diff-link-syntax-or-chart",
      "on-another-writing-container-not-guaranteed-in-light",
    ],
  },
});
const WRITING_CONTAINER_METADATA = Object.freeze({
  "$description": "Writing background color: the plane under words or a block a writer colored (a notes app's Background color), the ink's primitive at 20% Light, 24% Dark. foreground-default and foreground-dim2 keep 4.5:1 on it over background-default and dim1.",
  "$extensions": {
    usage: ["the plane under a run of text or a block a writer colored", "the fill of a background color swatch"],
    constraints: [
      "chosen-by-the-writer-only",
      "translucent-over-the-page",
      "not-for-status-diff-highlight-or-selection",
    ],
  },
});

// Chart series colors paint data marks, never text; the contract says so.
const CHART_CATEGORICAL_METADATA = Object.freeze({
  "$description": "Chart series mark: Spectrum's hue, contrast-gated, for lines, markers, keys and the edge of a bar. Fixed order rose, butter, mint, sky, lilac, peach; never cycled. Hue alone does not tell the six apart for every viewer (deuteranopia merges sky and lilac).",
  "$extensions": {
    usage: ["chart lines and markers", "legend and readout keys", "the 2px edge of a bar"],
    constraints: [
      "marks-only-never-text",
      "not-for-status-or-brand",
      "pair-with-a-marker-shape-a-legend-or-a-label",
    ],
  },
});
const CHART_FILL_METADATA = Object.freeze({
  "$description": "Chart bar fill: the Spectrum pastel inside a categorical bar. Not gated alone, so it is never drawn without the 2px edge in its series mark color.",
  "$extensions": {
    usage: ["the inside of a categorical bar and its key"],
    constraints: [
      "never-without-the-mark-color-edge",
      "no-text-on-it",
      "not-for-status-or-brand",
    ],
  },
});
const CHART_SEQUENTIAL_METADATA = Object.freeze({
  "$description": "Chart sequential step: one sky ramp for ordered series or magnitude. 1 is the least and nearest the surface, 5 the most.",
  "$extensions": {
    usage: ["ordered chart series", "magnitude fills"],
    constraints: [
      "marks-only-never-text",
      "not-for-status-or-brand",
      "step-1-needs-a-label-or-the-data-table",
    ],
  },
});

const BORDER_METADATA = {
  default: {
    "$description": "Foreground-aligned default neutral keyline.",
    "$extensions": {
      usage: ["default foreground-strength neutral boundary"],
      constraints: [
        "neutral-keylines-only",
        "not-for-background-fills-focus-status-or-brand-edges",
      ],
    },
  },
  a04: {
    "$description": "Quietest decorative keyline for background-pattern marks.",
    "$extensions": {
      usage: [
        "src/capabilities/surface/background-pattern/_index.scss intensity 04",
      ],
      constraints: [
        "decorative-background-patterns-only",
        "not-for-text-focus-status-selected-active-validation-or-surface-fills",
      ],
    },
  },
  a08: {
    "$description": "Default decorative keyline for background-pattern marks.",
    "$extensions": {
      usage: [
        "src/capabilities/surface/background-pattern/_index.scss intensity 08",
      ],
      constraints: [
        "decorative-background-patterns-only",
        "not-for-text-focus-status-selected-active-validation-or-surface-fills",
      ],
    },
  },
  a10: {
    "$description": "Floating hairline: the 1px keyline every floating surface pairs with its shadow. Also the strongest decorative keyline for background-pattern marks.",
    "$extensions": {
      usage: [
        "src/foundations/semantics/surface/_container-style.scss elevated and filled-hairline hairline",
        "src/components/tooltip/_tooltip.scss elevated hairline",
        "src/components/media/_media.scss hairline",
        "src/capabilities/surface/background-pattern/_index.scss intensity 10",
      ],
      constraints: [
        "floating-hairlines-and-decorative-background-patterns-only",
        "not-for-text-focus-status-selected-active-validation-or-surface-fills",
      ],
    },
  },
  a20: {
    "$description": "Surface-blended low-emphasis keyline for table cell lines, dividers, and internal preview separators.",
    "$extensions": {
      usage: [
        "src/components/table/_table.scss cell lines",
        "src/components/card/_card.scss row separators",
        "src/components/list/_list.scss item dividers",
        "src/components/table/_table.scss preview-table internal separators",
        "src/components/button-group/_button-group.scss separator",
        "src/components/combobox/_combobox.scss separator",
        "src/components/select/_select.scss separator",
      ],
      constraints: [
        "low-emphasis-keylines-only",
        "not-for-focus-status-selected-active-or-validation-edges",
      ],
    },
  },
  a40: {
    "$description": "Surface-blended subtle frame for table, card, list, and preview outer edges.",
    "$extensions": {
      usage: [
        "src/components/table/_table.scss table frame",
        "src/components/card/_card.scss card frame",
        "src/components/table/_table.scss preview-table frame",
      ],
      constraints: [
        "subtle-frames-only",
        "not-for-focus-status-selected-active-or-validation-edges",
      ],
    },
  },
  a60: {
    "$description": "Surface-blended stronger alpha keyline reserved for high-emphasis neutral edges.",
    "$extensions": {
      usage: ["reserved"],
      constraints: [
        "strong-alpha-keylines-only",
        "not-for-focus-status-selected-active-or-validation-edges",
      ],
    },
  },
  a80: {
    "$description": "Surface-blended strongest alpha keyline for the highest neutral edge emphasis.",
    "$extensions": {
      usage: ["strongest neutral keylines"],
      constraints: [
        "strong-alpha-keylines-only",
        "not-for-focus-status-selected-active-or-validation-edges",
      ],
    },
  },
};

export function semanticColorMetadata(category, name) {
  const named = brandSemanticInfo(category + '-' + name);
  if (named) {
    const metadata = BRAND_METADATA[named.role];
    return { ...metadata, $extensions: { ...metadata.$extensions, brandSemantic: { systemToken: '--' + named.systemToken, brandCode: named.brandCode } } };
  }

  if (category === "brand-color") {
    const metadata = BRAND_METADATA[name];
    if (!metadata) {
      throw new Error(
        `Brand binding --brand-color-${name} has no metadata/application contract in scripts/lib/brand-application.mjs`,
      );
    }
    return {
      ...metadata,
      $description: `Component binding; canonical Brand names follow the System Semantic plus brandCode. ${metadata.$description}`,
    };
  }
  if (category === "spectrum") return SPECTRUM_METADATA;
  if (category === "writing") return name.endsWith("-container") ? WRITING_CONTAINER_METADATA : WRITING_INK_METADATA;
  if (category === "chart") {
    if (name.startsWith("sequential-")) return CHART_SEQUENTIAL_METADATA;
    return name.endsWith("-fill") ? CHART_FILL_METADATA : CHART_CATEGORICAL_METADATA;
  }
  return category === "border" ? (BORDER_METADATA[name] ?? {}) : {};
}

// The semantic color names the SCSS declares, per contract group.
function declaredSemanticColorNames(semanticTexts) {
  const declared = new Map();
  const declare = (category, name) => {
    const group = semanticColorGroup(category);
    if (!declared.has(group)) declared.set(group, new Set());
    declared.get(group).add(name);
  };
  for (const text of semanticTexts) {
    for (const { groups } of lightDarkDeclarations(text)) declare(groups.category, groups.name);
    for (const { groups } of text.matchAll(SIMPLE_VAR_DECL)) declare(groups.category, groups.name);
    if (BORDER_DEFAULT_DECL.test(text)) declare("border", "default");
  }
  return declared;
}

// Every group keeps only the names the SCSS declares, so a removed or renamed
// semantic leaves the contract; a declared token keeps the metadata already
// published for it. Keys starting with $ are group descriptions.
function keepDeclaredSemanticColors(semanticColor, semanticTexts) {
  const declared = declaredSemanticColorNames(semanticTexts);
  for (const [group, entries] of Object.entries(semanticColor)) {
    if (group.startsWith("$")) continue;
    const names = declared.get(group);
    if (!names) {
      delete semanticColor[group];
      continue;
    }
    for (const name of Object.keys(entries)) {
      if (!name.startsWith("$") && !names.has(name)) delete entries[name];
    }
  }
}

function updateTokensSourceSemanticColor(contract, semanticTexts) {
  const semanticColor = contract.semantic?.color;
  if (!semanticColor) return contract;
  keepDeclaredSemanticColors(semanticColor, semanticTexts);

  for (const text of semanticTexts) {
    for (const match of lightDarkDeclarations(text)) {
      const { category, name, light, dark } = match.groups;
      const group = semanticColorGroup(category);
      semanticColor[group] = semanticColor[group] ?? {};
      semanticColor[group][name] = {
        light: semanticColorExpression(light, "source"),
        dark: semanticColorExpression(dark, "source"),
      };
    }
  }

  for (const text of semanticTexts) {
    const match = text.match(BORDER_DEFAULT_DECL);
    if (!match) continue;
    semanticColor.border ??= {};
    semanticColor.border.default = `{semantic.color.${match.groups.ref.replaceAll("-", ".")}}`;
    break;
  }

  for (const text of semanticTexts) {
    for (const match of text.matchAll(SIMPLE_VAR_DECL)) {
      const { category, name, ref } = match.groups;
      const group = semanticColorGroup(category);
      semanticColor[group] = semanticColor[group] ?? {};
      if (category === "brand-color" || category === "spectrum" || brandSemanticInfo(category + '-' + name)) {
        semanticColor[group][name] = colorReference(ref, "source");
        continue;
      }
      semanticColor[group][name] =
        ref === "status-error"
          ? "{semantic.color.system.error}"
          : `{semantic.color.${ref.replaceAll("-", ".")}}`;
    }
  }

  return contract;
}

export function updateTokensSemanticColor(contract, semanticTexts) {
  const semanticColor = contract.color?.semantic;
  if (!semanticColor) return contract;
  keepDeclaredSemanticColors(semanticColor, semanticTexts);

  for (const text of semanticTexts) {
    for (const match of lightDarkDeclarations(text)) {
      const { category, name, light, dark } = match.groups;
      const group = semanticColorGroup(category);
      semanticColor[group] = semanticColor[group] ?? {};
      semanticColor[group][name] = {
        ...(semanticColor[group][name] ?? {}),
        $type: "color",
        $value: {
          light: semanticColorExpression(light, "w3c"),
          dark: semanticColorExpression(dark, "w3c"),
        },
        ...semanticColorMetadata(category, name),
      };
    }
  }

  for (const text of semanticTexts) {
    const match = text.match(BORDER_DEFAULT_DECL);
    if (!match) continue;
    semanticColor.border ??= {};
    semanticColor.border.default = {
      $type: "color",
      $value: `{color.semantic.${match.groups.ref.replaceAll("-", ".")}}`,
      ...semanticColorMetadata("border", "default"),
    };
    break;
  }

  for (const text of semanticTexts) {
    for (const match of text.matchAll(SIMPLE_VAR_DECL)) {
      const { category, name, ref } = match.groups;
      const group = semanticColorGroup(category);
      semanticColor[group] = semanticColor[group] ?? {};
      if (category === "brand-color" || category === "spectrum" || brandSemanticInfo(category + '-' + name)) {
        semanticColor[group][name] = {
          ...(semanticColor[group][name] ?? {}),
          $type: "color",
          $value: colorReference(ref, "w3c"),
          ...semanticColorMetadata(category, name),
        };
        continue;
      }
      semanticColor[group][name] = {
        ...(semanticColor[group][name] ?? {}),
        $type: "color",
        $value:
          ref === "status-error"
            ? "{color.semantic.system.error}"
            : `{color.semantic.${ref.replaceAll("-", ".")}}`,
      };
    }
  }

  return contract;
}

// Record the [data-brand-color] remaps on the roles they change, so the
// contract lists the scoped values beside the :root default. The scope file is
// never merged into the :root mapping itself.
const SCOPE_BLOCK = /(?<selectors>\[data-brand-color~="[a-z]+"\][^{]*)\{(?<body>[^}]*)\}/g;

export function scopedRoleMappings(scopeText) {
  const mappings = [];
  for (const block of scopeText.matchAll(SCOPE_BLOCK)) {
    const scopes = [...block.groups.selectors.matchAll(/\[data-brand-color~="([a-z]+)"\]/g)].map((match) => match[1]);
    for (const match of lightDarkDeclarations(block.groups.body)) {
      const { category, name, light, dark } = match.groups;
      for (const scope of scopes) {
        mappings.push({
          scope,
          group: semanticColorGroup(category),
          name,
          light: semanticColorExpression(light, "w3c"),
          dark: semanticColorExpression(dark, "w3c"),
        });
      }
    }
    for (const match of block.groups.body.matchAll(SIMPLE_VAR_DECL)) {
      const { category, name, ref } = match.groups;
      const value = colorReference(ref, "w3c");
      for (const scope of scopes) {
        mappings.push({ scope, group: semanticColorGroup(category), name, light: value, dark: value });
      }
    }
  }
  return mappings;
}

export function applyScopeExtensions(semanticColor, scopeText) {
  if (!semanticColor) return;
  for (const group of Object.values(semanticColor)) {
    for (const token of Object.values(group ?? {})) {
      if (token?.$extensions?.brandScope) {
        delete token.$extensions.brandScope;
        if (!Object.keys(token.$extensions).length) delete token.$extensions;
      }
    }
  }
  for (const { scope, group, name, light, dark } of scopedRoleMappings(scopeText)) {
    const token = semanticColor[group]?.[name];
    if (!token) throw new Error(`Scoped brand role --${group}-${name} has no :root semantic`);
    // One mapping per scope value: what the role resolves to inside it.
    const mappings = { ...token.$extensions?.brandScope?.mappings, [scope]: { light, dark } };
    token.$extensions = {
      ...(token.$extensions ?? {}),
      brandScope: { ...BRAND_SCOPE_METADATA, mappings },
    };
  }
}

// -----------------------------------------------------------------------------
// Main
// -----------------------------------------------------------------------------

function readOrNull(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

// Brand source of truth: brand.config.json (the seed) + packages/brand/recipes.js
// (role rules) + packages/brand/system.js (system role references, written
// here from the semantic sources) → packages/brand/index.js calculates each
// role → scripts/lib/brand-core.mjs writes the semantic and scope files.
function readBrandConfig() {
  const text = readOrNull(BRAND_CONFIG_PATH);
  if (!text) throw new Error("brand.config.json is required");
  return JSON.parse(text);
}

// Serialize contract JSON with leaf token objects inlined on single lines
// (matches the human-maintained style of generated/contracts/*.json).
function formatContractJson(obj) {
  const pretty = JSON.stringify(obj, null, 2);
  // Collapse `{\n  "$type": "...",\n  "$value": "..."\n}` into one line.
  // Handle both leaf orders ($type first, $value first) and optional $description.
  const inlined = pretty
    // { "$type": ..., "$value": ... }
    .replace(
      /\{\n\s+"\$type":\s*("[^"]+"|[^,\n]+),\n\s+"\$value":\s*("[^"]+"|[^,\n]+)\n\s+\}/g,
      '{ "$type": $1, "$value": $2 }',
    )
    // { "$value": ... } (size semantic nodes)
    .replace(
      /\{\n\s+"\$value":\s*("[^"]+"|[^,\n]+)\n\s+\}/g,
      '{ "$value": $1 }',
    )
    // { "light": "...", "dark": "..." }
    .replace(
      /\{\n\s+"light":\s*("[^"]+"),\n\s+"dark":\s*("[^"]+")\n\s+\}/g,
      '{ "light": $1, "dark": $2 }',
    );
  return inlined + "\n";
}

function writeIfChanged(path, next, label) {
  const current = readOrNull(path);
  if (current === next) return { changed: false, path, label };
  writeFileSync(path, next);
  return { changed: true, path, label };
}

export function main() {
  const oklchText = readFileSync(OKLCH_PATH, "utf8");
  assertCanonicalColorPrimitives(oklchText, "src/foundations/primitives/color/_oklch.scss");
  assertFamilyColorPrimitives(oklchText, { label: "src/foundations/primitives/color/_oklch.scss" });
  const oklchDecls = extractOklchDecls(oklchText);
  const systemSemanticTexts = SYSTEM_SEMANTIC_SOURCES.map((path) => readFileSync(resolve(ROOT, path), "utf8"));
  const system = extractSystemRoles({
    primitiveText: oklchText,
    semanticTexts: systemSemanticTexts,
  });
  const core = deriveCoreBrand(readBrandConfig(), {
    system: system.roles,
    systemPrimitiveRefs: system.primitiveRefs,
    systemPrimitiveColors: system.primitiveColors,
  });
  for (const warning of core.theme.warnings) console.warn(`brand: ${warning}`);
  const brandPrimitiveText = renderCorePrimitiveFile(core);
  assertCanonicalColorPrimitives(brandPrimitiveText, "src/foundations/primitives/color/_brand.scss");
  assertFamilyColorPrimitives(brandPrimitiveText, { label: "src/foundations/primitives/color/_brand.scss", brandSeed: core.theme.seed.requested });
  const brandSemanticText = renderCoreSemanticFile(core);
  const brandScopeText = renderCoreScopeFile(core);
  const semanticTexts = [...systemSemanticTexts, brandSemanticText];
  // Every authored System Semantic and generated Brand Semantic must resolve to a
  // Primitive; a literal color would otherwise be skipped silently by role extraction.
  for (const [text, label] of [
    ...SYSTEM_SEMANTIC_SOURCES.map((path, index) => [systemSemanticTexts[index], path]),
    [brandSemanticText, "semantics/color/_brand.scss"],
    [brandScopeText, "semantics/color/_brand-scope.scss"],
  ]) {
    assertNoLiteralSemanticColor(text, label);
  }

  const allDecls = oklchDecls;

  if (allDecls.length === 0) {
    console.error("No OKLCH declarations found. Aborting.");
    process.exit(1);
  }

  const conversions = allDecls.map(computeConversion);
  const byName = new Map(conversions.map((c) => [c.name, c]));

  if (VERBOSE) {
    console.log("Token                         OKLCH               hex        HSL");
    console.log("─".repeat(78));
    for (const c of conversions) {
      const oklchCell = `oklch(${c.L}% ${c.C} ${c.H})`.padEnd(20);
      console.log(
        `${("--" + c.name).padEnd(30)}${oklchCell}${c.hex.padEnd(11)}${c.hslStr}`,
      );
    }
  }

  const newHsl = regenerateHslFromOklch(oklchText, HSL_HEADER, byName);

  // Brand primitives keep the exact effective engine output. Converting them
  // to 8-bit HEX here would introduce a second precision/deduplication policy,
  // especially for alpha. System conversions and HSL fallback stay unchanged.
  const contractConversions = [...conversions.map((conv) => ({ ...conv, cssValue: formatOklch(conv) })), ...core.palette.primitives
    .filter(({ source }) => source !== "system")
    .map(({ name, cssValue }) => ({ name, cssValue }))];

  const tokensSrc = JSON.parse(readFileSync(TOKENS_SRC_PATH, "utf8"));
  const nextTokensSrc = updateTokensSourceSemanticColor(mergeSourceContracts(tokensSrc, contractConversions), semanticTexts);
  const newTokensSrcText = formatContractJson(nextTokensSrc);

  const tokens = JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
  const nextTokens = updateTokensSemanticColor(mergeW3cContracts(tokens, contractConversions), semanticTexts);
  applyScopeExtensions(nextTokens.color?.semantic, brandScopeText);
  const newTokensText = formatContractJson(nextTokens);

  const results = [
    writeIfChanged(HSL_PATH, newHsl, "_hsl.scss"),
    writeIfChanged(BRAND_SYSTEM_PATH, renderSystemModule(system), "packages/brand/system.js"),
    writeIfChanged(BRAND_PRIMITIVE_PATH, brandPrimitiveText, "primitives/color/_brand.scss"),
    writeIfChanged(BRAND_SEMANTIC_PATH, brandSemanticText, "semantics/color/_brand.scss"),
    writeIfChanged(BRAND_SCOPE_PATH, brandScopeText, "semantics/color/_brand-scope.scss"),
    writeIfChanged(TOKENS_SRC_PATH, newTokensSrcText, "tokens.source.json"),
    writeIfChanged(TOKENS_PATH, newTokensText, "tokens.json"),
  ];

  const changed = results.filter((r) => r.changed);

  if (changed.length === 0) {
    console.log(`sync-color-primitives: no changes (${conversions.length} tokens).`);
    return;
  }

  console.log(`sync-color-primitives: updated ${changed.length} file(s):`);
  for (const r of changed) console.log(`  - ${r.label}`);
  console.log(`  (${conversions.length} primitive color tokens)`);
}

// Run only when this file is the process entrypoint, so the module stays
// importable by tests. Both sides are resolved through realpath: import.meta.url
// already reports the real path while process.argv[1] keeps whatever symlinked
// path the caller typed, and comparing the two raw would make main() silently
// skip — turning `tokens:sync:check` into a green no-op — under pnpm stores,
// symlinked `file:` consumers, and macOS /tmp -> /private/tmp.
function isProcessEntrypoint() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isProcessEntrypoint()) {
  main();
}
