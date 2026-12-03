#!/usr/bin/env node
// =============================================================================
// generate-contracts — sync generated/contracts/ from authored source.
//
// left the full contract generator as follow-up work. This script owns
// the currently source-backed contract surface: motion tokens from SCSS plus
// sanity checks for the existing generated JSON contracts.
// =============================================================================

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadTypographyModel, typographyContracts } from "./lib/typography-values.mjs";
import { SYSTEM_COLOR_FAMILIES } from "./lib/color-family-policy.mjs";
import { writeAtomicJson } from "./lib/atomic-json-write.mjs";
import { runSteps } from "./lib/run-steps.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const r = (...segments) => path.join(root, ...segments);

const BRAND_DESCRIPTIONS = {
  constraints: "nanaOS — Machine-readable constraints for AI agents",
  tokens: "nanaOS — W3C Design Tokens Format. AI agents: read $extensions for intent, usage, and constraints.",
  tokensSource: "nanaOS — token snapshot in W3C Design Tokens Format. Derived from src/foundations/ SCSS; code is the source of truth.",
  components: "nanaOS — Component API surface index. Aggregation of per-component contract.json files.",
  taxonomy: "nanaOS — Token naming taxonomy. AI agents: use this to generate consistent new token names.",
};

const CONTRACT_FILES = [
  "generated/contracts/tokens.source.json",
  "generated/contracts/tokens.json",
  "generated/contracts/components.json",
  "generated/contracts/constraints.json",
  "generated/contracts/taxonomy.json",
];

const MOTION_PRIMITIVE_FILE = "src/foundations/primitives/motion/_index.scss";
const MOTION_SEMANTIC_FILE = "src/foundations/semantics/motion/_index.scss";

// Motion physics system: semantic intent tokens carry composite
// `<duration> <easing>` values. The intent names below are not prefixed with
// `motion-` and are emitted as W3C Design Tokens Format `{ type: "transition" }`.
const MOTION_POLICY = JSON.parse(await fs.readFile(r("src/foundations/semantics/motion/motion-policy.json"), "utf8"));
const MOTION_COMPOSITE_INTENTS = new Set(Object.keys(MOTION_POLICY.intents));

// Non-composite semantic motion tokens that ride along in the same files.
// These keep their primitive type (dimension / number).
const MOTION_NON_COMPOSITE_SEMANTICS = new Set([
  "overlay-presence-offset",
  "overlay-presence-fade",
  "focus-ring-pulse-size",
  "scroll-step-ramp",
  "scroll-step-ramp-rate",
]);

const PRIMITIVE_SIZE_FILE = "src/foundations/primitives/size/_size.scss";
const PRIMITIVE_TYPOGRAPHY_FILE = "src/foundations/primitives/typography/_typography.scss";

const SEMANTIC_SIZE_FILES = {
  spacing: "src/foundations/semantics/spacing/_spacing.scss",
  dimension: "src/foundations/semantics/dimension/_dimension.scss",
  lane: "src/foundations/semantics/lane/_lane.scss",
  container: "src/foundations/semantics/container/_container.scss",
  track: "src/foundations/semantics/track/_track.scss",
  shape: "src/foundations/semantics/shape/_shape.scss",
  breakpoint: "src/foundations/semantics/breakpoints/_breakpoints.scss",
  targetSize: "src/foundations/semantics/target-size/_target-size.scss",
};

function sortObject(value) {
  if (Array.isArray(value)) return value.map(sortObject);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, child]) => [key, sortObject(child)]),
  );
}

async function readJson(file) {
  return JSON.parse(await fs.readFile(r(file), "utf8"));
}

async function writeJson(file, value) {
  const target = r(file);
  const formatted = file.includes("tokens") ? formatContractJson(value) : `${JSON.stringify(value, null, 2)}\n`;
  await writeAtomicJson(target, formatted);
}

function formatContractJson(obj) {
  const pretty = JSON.stringify(obj, null, 2);
  return pretty
    .replace(
      /\{\n\s+"\$type":\s*("[^"]+"|[^,\n]+),\n\s+"\$value":\s*("[^"]+"|[^,\n]+)\n\s+\}/g,
      '{ "$type": $1, "$value": $2 }',
    )
    .replace(
      /\{\n\s+"\$value":\s*("[^"]+"|[^,\n]+)\n\s+\}/g,
      '{ "$value": $1 }',
    )
    .replace(
      /\{\n\s+"light":\s*("[^"]+"),\n\s+"dark":\s*("[^"]+")\n\s+\}/g,
      '{ "light": $1, "dark": $2 }',
    ) + "\n";
}

function parseCustomProperties(source) {
  const withoutLineComments = source.replace(/^\s*\/\/.*$/gm, "");
  const tokens = [];
  const pattern = /--([a-z0-9-]+)\s*:\s*([^;]+);/g;
  let match;
  while ((match = pattern.exec(withoutLineComments))) {
    tokens.push({ name: match[1], value: match[2].trim().replace(/\s+/g, " ") });
  }
  return tokens;
}

async function parseFileTokens(file) {
  return parseCustomProperties(await fs.readFile(r(file), "utf8"));
}

function setPath(target, pathSegments, value) {
  let cursor = target;
  for (const segment of pathSegments.slice(0, -1)) {
    cursor[segment] ??= {};
    cursor = cursor[segment];
  }
  cursor[pathSegments.at(-1)] = value;
}

const COMPOSITE_VALUE_PATTERN = /^var\(--duration-[0-9]+\)\s+var\(--easing-[0-9]+\)$/;
const RAW_COMPOSITE_PATTERN = /^[0-9]+ms\s+(linear|cubic-bezier\(.+\))$/;

function isCompositeMotionValue(value) {
  return COMPOSITE_VALUE_PATTERN.test(value) || RAW_COMPOSITE_PATTERN.test(value);
}

function tokenType(name, value) {
  if (/^duration-\d+$/.test(name)) return "duration";
  if (/^easing-(?:inout-)?\d+$/.test(name)) return value.startsWith("cubic-bezier(") ? "cubicBezier" : "string";
  if (MOTION_COMPOSITE_INTENTS.has(name) || isCompositeMotionValue(value)) return "transition";
  if (/^-?\d+(\.\d+)?(px|rem|em|%)$/.test(value)) return "dimension";
  if (/^-?\d+(\.\d+)?$/.test(value)) return "number";
  return "string";
}

function sourcePrimitivePath(group, name) {
  if (group === "duration" && /^duration-\d+$/.test(name)) {
    return ["motion", "duration", name.replace("duration-", "")];
  }
  if (group === "easing" && /^easing-(?:inout-)?\d+$/.test(name)) {
    return ["motion", "easing", name.replace("easing-", "")];
  }
  return ["motion", group, name];
}

function sourceSemanticPath(name) {
  // Composite intent tokens land under their family, keyed by their step:
  // --enter-200 is motion.enter.200, --panel-expand-500 is motion.panel.expand-500.
  if (MOTION_COMPOSITE_INTENTS.has(name)) {
    const [, family, step] = /^(.+)-(\d+)$/.exec(name);
    for (const group of ["panel", "overlay", "focus-ring"]) {
      if (family.startsWith(`${group}-`)) return ["motion", group, `${family.slice(group.length + 1)}-${step}`];
    }
    return ["motion", family, step];
  }
  if (MOTION_NON_COMPOSITE_SEMANTICS.has(name)) {
    if (name.startsWith("overlay-")) {
      return ["motion", "overlay", name.replace("overlay-", "")];
    }
    if (name.startsWith("focus-ring-")) {
      return ["motion", "focus-ring", name.replace("focus-ring-", "")];
    }
  }
  return ["motion", name];
}

function w3cPrimitivePath(group, name) {
  return ["motion", "primitive", ...sourcePrimitivePath(group, name).slice(1)];
}

function w3cSemanticPath(name) {
  return ["motion", "semantic", ...sourceSemanticPath(name).slice(1)];
}

function aliasPathForVariable(varName) {
  if (/^duration-\d+$/.test(varName)) {
    return `motion.primitive.duration.${varName.replace("duration-", "")}`;
  }
  if (/^easing-(?:inout-)?\d+$/.test(varName)) {
    return `motion.primitive.easing.${varName.replace("easing-", "")}`;
  }
  if (MOTION_COMPOSITE_INTENTS.has(varName) || MOTION_NON_COMPOSITE_SEMANTICS.has(varName)) {
    return `motion.semantic.${sourceSemanticPath(varName).slice(1).join(".")}`;
  }
  return null;
}

function toTokenValue(value) {
  const varMatch = value.match(/^var\(--([a-z0-9-]+)\)$/);
  if (!varMatch) return value;
  const alias = aliasPathForVariable(varMatch[1]);
  return alias ? `{${alias}}` : value;
}

function parseCompositeMotionValue(value) {
  // Accepts `var(--duration-200) var(--easing-080)` and `0ms linear` /
  // `200ms cubic-bezier(...)` forms.
  const match = value.match(/^(var\(--duration-\d+\)|\d+ms)\s+(var\(--easing-(?:inout-)?\d+\)|linear|cubic-bezier\([^)]+\))$/);
  if (!match) return null;
  const [, duration, easing] = match;
  const aliasFor = (segment) => {
    const m = segment.match(/^var\(--([a-z0-9-]+)\)$/);
    if (!m) return segment;
    const alias = aliasPathForVariable(m[1]);
    return alias ? `{${alias}}` : segment;
  };
  return { duration: aliasFor(duration), timingFunction: aliasFor(easing) };
}

function tokenNode(name, value) {
  const type = tokenType(name, value);
  if (type === "transition") {
    const parsed = parseCompositeMotionValue(value);
    return {
      "$type": "transition",
      "$value": parsed ?? { duration: value, timingFunction: "" },
    };
  }
  return {
    "$type": type,
    "$value": type === "number" ? Number(value) : toTokenValue(value),
  };
}

function numberFromCss(value) {
  if (value === "0") return 0;
  const match = value.match(/^-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : value;
}

function dimensionValue(value) {
  return value === "0" ? "0px" : value;
}

function cssVarAlias(value, sourcePrefix, w3cPrefix) {
  const match = value.match(/^var\(--([a-z0-9-]+)\)$/);
  if (!match) return null;
  const name = match[1];
  if (name.startsWith("size-")) {
    const key = name.replace("size-", "");
    return {
      source: `{${sourcePrefix}.${key}}`,
      w3c: `{${w3cPrefix}.${key}}`,
    };
  }
  return null;
}

function sourceReferenceNode(value) {
  const alias = cssVarAlias(value, "primitive.size", "spacing.primitive");
  return { "$value": alias?.source ?? value };
}

function w3cReferenceNode(value, type = "dimension") {
  const alias = cssVarAlias(value, "primitive.size", "spacing.primitive");
  return {
    "$type": type,
    "$value": alias?.w3c ?? dimensionValue(value),
  };
}

async function buildSizeContracts() {
  const sourcePrimitiveSize = {};
  const w3cPrimitiveSize = {};
  for (const token of await parseFileTokens(PRIMITIVE_SIZE_FILE)) {
    if (!token.name.startsWith("size-")) continue;
    const key = token.name.replace("size-", "");
    // A primitive that is not a pixel length (fr, %, viewport and query
    // container units) keeps its unit in source metadata.
    const relative = !/^-?\d+(\.\d+)?(px)?$/.test(token.value);
    sourcePrimitiveSize[key] = {
      "$type": relative ? "dimension" : "number",
      "$value": relative ? token.value : numberFromCss(token.value),
    };
    w3cPrimitiveSize[key] = {
      "$type": "dimension",
      "$value": dimensionValue(token.value),
    };
  }

  const sourceSemanticSize = {};
  const w3cSemantic = {};
  for (const [group, file] of Object.entries(SEMANTIC_SIZE_FILES)) {
    for (const token of await parseFileTokens(file)) {
      const name = token.name;
      if (group === "spacing" && name.startsWith("spacing-")) {
        const key = name.replace("spacing-", "");
        sourceSemanticSize.spacing ??= {};
        w3cSemantic.spacing ??= {};
        sourceSemanticSize.spacing[key] = sourceReferenceNode(token.value);
        w3cSemantic.spacing[key] = w3cReferenceNode(token.value);
      } else if (group === "dimension" && name.startsWith("dimension-")) {
        const key = name.replace("dimension-", "");
        sourceSemanticSize.dimension ??= {};
        w3cSemantic.dimension ??= {};
        sourceSemanticSize.dimension[key] = sourceReferenceNode(token.value);
        w3cSemantic.dimension[key] = w3cReferenceNode(token.value);
      } else if ((group === "lane" || group === "container" || group === "track") && name.startsWith(`${group}-`)) {
        // Three size families replace layout. Container style paint
        // shares the container- prefix and lives in another file.
        const key = name.replace(`${group}-`, "");
        sourceSemanticSize[group] ??= {};
        w3cSemantic[group] ??= {};
        sourceSemanticSize[group][key] = sourceReferenceNode(token.value);
        w3cSemantic[group][key] = w3cReferenceNode(token.value);
      } else if (group === "shape" && name.startsWith("border-radius-")) {
        const key = name.replace("border-radius-", "");
        sourceSemanticSize["border-radius"] ??= {};
        w3cSemantic["border-radius"] ??= {};
        sourceSemanticSize["border-radius"][key] = sourceReferenceNode(token.value);
        w3cSemantic["border-radius"][key] = w3cReferenceNode(token.value);
      } else if (group === "shape" && name.startsWith("border-width-")) {
        const key = name.replace("border-width-", "");
        sourceSemanticSize["border-width"] ??= {};
        w3cSemantic["border-width"] ??= {};
        sourceSemanticSize["border-width"][key] = sourceReferenceNode(token.value);
        w3cSemantic["border-width"][key] = w3cReferenceNode(token.value);
      } else if (group === "breakpoint" && name.startsWith("breakpoint-")) {
        const key = name.replace("breakpoint-", "");
        sourceSemanticSize.breakpoint ??= {};
        w3cSemantic.breakpoint ??= {};
        sourceSemanticSize.breakpoint[key] = sourceReferenceNode(token.value);
        w3cSemantic.breakpoint[key] = w3cReferenceNode(token.value);
      } else if (group === "targetSize" && name.startsWith("target-size-")) {
        const key = name.replace("target-size-", "");
        sourceSemanticSize["target-size"] ??= {};
        w3cSemantic["target-size"] ??= {};
        sourceSemanticSize["target-size"][key] = sourceReferenceNode(token.value);
        w3cSemantic["target-size"][key] = w3cReferenceNode(token.value);
      }
    }
  }

  return {
    sourcePrimitiveSize: sortObject(sourcePrimitiveSize),
    sourceSemanticSize: sortObject(sourceSemanticSize),
    w3cPrimitiveSize: sortObject(w3cPrimitiveSize),
    w3cSemanticSize: sortObject(w3cSemantic),
  };
}

function typographySourcePath(name) {
  if (name.startsWith("font-family-")) return ["font-family", name.replace("font-family-", "")];
  if (name.startsWith("font-weight-")) return ["font-weight", name.replace("font-weight-", "")];
  if (name.startsWith("font-size-")) return ["font-size", name.replace("font-size-", "")];
  if (name.startsWith("font-fluid-")) return ["font-fluid", name.replace("font-fluid-", "")];
  if (name.startsWith("line-height-")) return ["line-height", name.replace("line-height-", "")];
  if (name.startsWith("letter-spacing-")) return ["letter-spacing", name.replace("letter-spacing-", "")];
  return [name];
}

function fontFamilyList(value) {
  return value
    .split(",")
    .map((part) => part.trim().replace(/^"|"$/g, ""));
}

function w3cTypographyNode(name, value) {
  const rem = value.match(/^#\{px-to-rem\((\d+)\)\}$/)?.[1];
  if (rem) return { "$type": "dimension", "$value": `${Number(rem) / 16}rem` };
  if (name.startsWith("font-family-")) {
    return { "$type": "fontFamily", "$value": fontFamilyList(value) };
  }
  if (name.startsWith("font-size-")) {
    const px = value.match(/^#\{px-to-rem\((\d+)\)\}$/)?.[1];
    return { "$type": "dimension", "$value": px ? `${Number(px) / 16}rem` : value };
  }
  return tokenNode(name, value);
}

function sourceTypographyNode(name, value) {
  if (name.startsWith("font-size-")) {
    const px = value.match(/^#\{px-to-rem\((\d+)\)\}$/)?.[1];
    return px ? { "$type": "number", "$value": Number(px) } : tokenNode(name, value);
  }
  const rem = value.match(/^#\{px-to-rem\((\d+)\)\}$/)?.[1];
  if (rem) return { "$type": "dimension", "$value": `${Number(rem) / 16}rem` };
  return tokenNode(name, value);
}

async function buildTypographyContracts() {
  const sourceTypography = {};
  const w3cTypography = {};
  for (const token of await parseFileTokens(PRIMITIVE_TYPOGRAPHY_FILE)) {
    const pathSegments = typographySourcePath(token.name);
    if (pathSegments.length < 2) continue;
    setPath(sourceTypography, pathSegments, sourceTypographyNode(token.name, token.value));
    setPath(w3cTypography, pathSegments, w3cTypographyNode(token.name, token.value));
  }
  return {
    sourceTypography: sortObject(sourceTypography),
    w3cTypography: sortObject(w3cTypography),
  };
}

async function parseRootScopedTokens(file) {
  // Motion semantic files may declare scheme overrides under
  // `[data-motion-scheme="standard"] { ... }`. The contract documents the
  // default (`:root`) scheme; overrides are documented in the ADR + the
  // experiments/motion-physics/source.md note.
  const source = await fs.readFile(r(file), "utf8");
  const withoutLineComments = source.replace(/^\s*\/\/.*$/gm, "");
  const rootBlockPattern = /:root\s*\{([\s\S]*?)\}/g;
  const tokens = [];
  let blockMatch;
  while ((blockMatch = rootBlockPattern.exec(withoutLineComments))) {
    const body = blockMatch[1];
    const propPattern = /--([a-z0-9-]+)\s*:\s*([^;]+);/g;
    let propMatch;
    while ((propMatch = propPattern.exec(body))) {
      tokens.push({ name: propMatch[1], value: propMatch[2].trim().replace(/\s+/g, " ") });
    }
  }
  return tokens;
}

async function buildMotionContracts() {
  const sourceMotion = { primitive: {}, semantic: {} };
  const w3cMotion = {
    "$description": "Motion primitive and semantic tokens generated from src/foundations/*/motion/*.scss (Motion physics system). Semantic values reflect the default expressive/base policy. App controls, categories, and consumer mappings are published in contracts/motion.json and documented.",
    primitive: {},
    semantic: {},
  };

  for (const token of await parseFileTokens(MOTION_PRIMITIVE_FILE)) {
    const group = /^duration-\d+$/.test(token.name)
      ? "duration"
      : /^easing-(?:inout-)?\d+$/.test(token.name)
        ? "easing"
        : null;
    if (!group) continue;
    setPath(sourceMotion.primitive, sourcePrimitivePath(group, token.name), token.value);
    setPath(w3cMotion.primitive, w3cPrimitivePath(group, token.name).slice(2), tokenNode(token.name, token.value));
  }

  const defaultMotionTokens = Object.entries(MOTION_POLICY.intents).map(([name, intent]) => ({
    name,
    value: `var(${intent.duration}) ${intent.easing === "linear" ? "linear" : `var(${intent.easing})`}`,
  }));
  for (const token of [...defaultMotionTokens, ...await parseRootScopedTokens(MOTION_SEMANTIC_FILE)]) {
    const isCompositeIntent = MOTION_COMPOSITE_INTENTS.has(token.name);
    const isNonCompositeIntent = MOTION_NON_COMPOSITE_SEMANTICS.has(token.name);
    if (!isCompositeIntent && !isNonCompositeIntent) continue;
    setPath(sourceMotion.semantic, sourceSemanticPath(token.name), token.value);
    setPath(w3cMotion.semantic, w3cSemanticPath(token.name).slice(2), tokenNode(token.name, token.value));
  }

  return { sourceMotion: sortObject(sourceMotion), w3cMotion: sortObject(w3cMotion) };
}

function assertMotionContracts({ sourceMotion, w3cMotion }) {
  const required = [
    sourceMotion.primitive.motion?.duration?.["150"],
    sourceMotion.primitive.motion?.duration?.["500"],
    sourceMotion.primitive.motion?.easing?.["080"],
    sourceMotion.primitive.motion?.easing?.["121"],
    sourceMotion.semantic.motion?.panel?.["expand-500"],
    sourceMotion.semantic.motion?.panel?.["collapse-500"],
    sourceMotion.semantic.motion?.overlay?.["enter-150"],
    sourceMotion.semantic.motion?.overlay?.["exit-150"],
    w3cMotion.primitive.duration?.["150"]?.["$value"],
    w3cMotion.primitive.duration?.["500"]?.["$value"],
    w3cMotion.semantic.panel?.["expand-500"]?.["$value"],
    w3cMotion.semantic.panel?.["collapse-500"]?.["$value"],
    w3cMotion.semantic.overlay?.["enter-150"]?.["$value"],
  ];
  if (required.some((value) => value === undefined)) {
    throw new Error("Motion contract generation missed one or more required Motion physics system tokens.");
  }
}

async function validateExistingContracts() {
  for (const file of CONTRACT_FILES) {
    await readJson(file);
  }
}

async function generateContracts() {
  const constraints = await readJson("generated/contracts/constraints.json");
  constraints.rules["font-longhand"].description = "CSS font shorthand is prohibited";
  constraints.rules["brand-semantic-naming"] = {
    description: "Exact System Semantic name plus brandCode",
    enforcement: "strict",
    rule: "Use --{existing-system-semantic}-{brandCode}; strip the final suffix and require an exact authored System declaration. One System role and brand code own one editable value. A role/theme target belongs to one saved edit; a second edit of it fails explicitly without data loss. brand-color-* tokens are brandCode-free component bindings, never canonical names.",
    lint: "npm run tokens:sync",
  };
  constraints.rules["brand-primitive-naming"] = {
    description: "Color-first Brand Primitives with a final local brand code",
    enforcement: "strict",
    rule: "Use --{color}-{actual-L}[-c{C-times-10000}][-a{whole-percent}]-{brandCode}, e.g. --pink-77-a12-ba. Use a collision-only compact suffix with at least four digits: C0.0177 becomes c0177, C0.12 becomes c1200, and C0.0001 becomes c0001. Names are generated from saved colors, never stored. Save brandCode and explain its brand-name origin in exports. Codes are local to each download; consumers combining brands choose different codes, regenerate, and use separate theme scopes. Never emit Primitive aliases. Normalize integer L/H half-up, truncate C to four decimals, and alpha to whole percentages before naming.",
    lint: "npm run tokens:sync",
  };
  constraints.rules["surface-elevation"] = await readJson("src/rules/surface-elevation.contract.json");
  constraints.rules["oklch-precision"] = {
    description: "Mandatory System and Brand color coordinates",
    enforcement: "strict",
    rule: "Round L/H half-up to integer percent/degrees modulo 360; truncate C to at most four decimals and alpha to whole percentages. Achromatic H is 0. Normalize seeds and custom colors before derivation, naming, deduplication, serialization, display, and validation.",
    lint: "npm run tokens:sync",
  };
  constraints.rules["color-family"] = {
    description: "Stable System anchors and adaptive Brand chroma",
    enforcement: "strict",
    rule: "Primitive color aliases are forbidden; each numeric token name must equal actual L. System families retain authored C/H anchors. Brand hue follows the normalized Seed; generated Brand C follows available gamut at the target L. Explicit custom L/C/alpha are retained after normalization. Brand tones and feedback planes are opaque and keep the Seed's relative gamut saturation at full strength in Light and 60% in Dark. Final emitted paint is checked for gamut and contrast.",
    systemFamilies: SYSTEM_COLOR_FAMILIES,
    lint: "npm run tokens:sync",
  };
  await writeJson("generated/contracts/constraints.json", constraints);
  await validateExistingContracts();

  const { sourceMotion, w3cMotion } = await buildMotionContracts();
  assertMotionContracts({ sourceMotion, w3cMotion });
  const {
    sourcePrimitiveSize,
    sourceSemanticSize,
    w3cPrimitiveSize,
    w3cSemanticSize,
  } = await buildSizeContracts();
  const { sourceTypography, w3cTypography } = await buildTypographyContracts();
  const { source: semanticTypography, tokens: semanticTypographyTokens } = typographyContracts(loadTypographyModel(root));

  const tokensSource = await readJson("generated/contracts/tokens.source.json");
  tokensSource.$description = BRAND_DESCRIPTIONS.tokensSource;
  tokensSource.primitive ??= {};
  tokensSource.semantic ??= {};
  tokensSource.primitive.size = sourcePrimitiveSize;
  tokensSource.primitive.typography = sourceTypography;
  tokensSource.semantic.typography = semanticTypography;
  tokensSource.semantic.size = sourceSemanticSize;
  tokensSource.primitive.motion = sourceMotion.primitive.motion;
  tokensSource.semantic.motion = sourceMotion.semantic.motion;

  const tokens = await readJson("generated/contracts/tokens.json");
  tokens.$description = BRAND_DESCRIPTIONS.tokens;
  tokens.spacing ??= {};
  tokens.spacing.primitive = w3cPrimitiveSize;
  tokens.spacing.semantic = w3cSemanticSize.spacing;
  tokens.dimension = { semantic: w3cSemanticSize.dimension };
  tokens.lane = { semantic: w3cSemanticSize.lane };
  tokens.container = { semantic: w3cSemanticSize.container };
  tokens.track = { semantic: w3cSemanticSize.track };
  tokens.breakpoints = { semantic: w3cSemanticSize.breakpoint };
  tokens["target-size"] = { semantic: w3cSemanticSize["target-size"] };
  tokens.shape ??= {};
  tokens.shape.primitive = {
    "border-radius": w3cSemanticSize["border-radius"],
    "border-width": w3cSemanticSize["border-width"],
  };
  tokens.typography ??= {};
  tokens.typography.primitive = w3cTypography;
  tokens.typography.semantic = semanticTypographyTokens;
  tokens.motion = w3cMotion;

  const constraintsContract = await readJson("generated/contracts/constraints.json");
  constraintsContract.$description = BRAND_DESCRIPTIONS.constraints;
  const componentsContract = await readJson("generated/contracts/components.json");
  componentsContract.$description = BRAND_DESCRIPTIONS.components;
  const taxonomyContract = await readJson("generated/contracts/taxonomy.json");
  taxonomyContract.$description = BRAND_DESCRIPTIONS.taxonomy;
  taxonomyContract["naming-pattern"]["brand-semantic"] = "--{existing-system-semantic}-{brandCode}";
  taxonomyContract["naming-pattern"]["brand-primitive"] = "--{color}-{actual-L}[-a{alpha}]-{brandCode}";

  await writeJson("generated/contracts/constraints.json", constraintsContract);
  await writeJson("generated/contracts/components.json", componentsContract);
  await writeJson("generated/contracts/taxonomy.json", taxonomyContract);
  await writeJson("generated/contracts/tokens.source.json", tokensSource);
  await writeJson("generated/contracts/tokens.json", tokens);

  await validateExistingContracts();
  console.error("[generate-contracts] synced foundation tokens into generated/contracts/tokens*.json");
}

// `npm run contracts` runs this one process. Each step is the main() of the
// script it names, imported only when its turn comes so it reads what the
// earlier steps wrote; generateContracts() above is this script's own step.
const step = (name) => ({ name, run: async () => (await import(`./${name}.mjs`)).main() });

const CONTRACT_STEPS = [
  step("build-motion-policy"),
  step("build-container-style"),
  step("sync-color-primitives"),
  { name: "generate-contracts", run: generateContracts },
  step("generate-variant-notes"),
  step("generate-pattern-contracts"),
  step("generate-recommendations"),
  step("generate-motion-contract"),
  step("generate-media-scrim-contract"),
];

export async function main() {
  await runSteps(CONTRACT_STEPS);
}

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) await main();
