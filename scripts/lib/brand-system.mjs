// =============================================================================
// brand-system — extract the system role references the brand engine reads
//
// The brand recipes (packages/brand/recipes.js) take lightness targets and
// contrast counterparts from existing system semantics. This module resolves
// those semantics from the canonical SCSS (primitives + semantic color files)
// and renders packages/brand/system.js, so the engine never carries a second,
// hand-maintained copy of the system values. scripts/sync-color-primitives.mjs
// writes the file; tokens:sync:check reports drift.
// =============================================================================

import { PROTECTED_COLOR_ROLE_IDS } from "../../packages/brand/protected-pairs.js";

export const SYSTEM_SEMANTIC_SOURCES = Object.freeze([
  "src/foundations/semantics/color/_action.scss",
  "src/foundations/semantics/color/_background.scss",
  "src/foundations/semantics/color/_foreground.scss",
  "src/foundations/semantics/color/_border.scss",
  "src/foundations/semantics/color/_status.scss",
  "src/foundations/semantics/color/_diff.scss",
  "src/foundations/semantics/color/_writing.scss",
  "src/foundations/semantics/color/_chart.scss",
  "src/foundations/semantics/color/_syntax.scss",
  "src/foundations/semantics/color/_spectrum.scss",
  "src/foundations/semantics/interaction/_focus.scss",
  "src/foundations/semantics/interaction/_states.scss",
]);

const PRIMITIVE_DECL = /--([a-z][a-z0-9-]*)\s*:\s*oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)%)?\s*\)/g;
const THEMED_DECL = /--([a-z][a-z0-9-]*)\s*:\s*light-dark\(\s*var\(--([a-z0-9-]+)\)\s*,\s*var\(--([a-z0-9-]+)\)\s*\)\s*;/g;
// A single var() alias names one value for both themes: `--background-thumb`
// pins a Primitive, and the state planes name one Dark-ladder rung.
const SINGLE_THEME_DECL = /--(?<role>[a-z][a-z0-9-]*)\s*:\s*var\(--(?<primitive>[a-z0-9-]+)\)\s*;/g;

/** System roles required by Brand recipes and protected-pair diagnostics. */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const BASE_SYSTEM_ROLES = [
  "action-primary", "action-primary-hover", "action-primary-active",
  "foreground-default", "foreground-inverse",
  "foreground-dim1", "foreground-dim2", "foreground-dim3", "background-default", "background-dim1",
  "background-dim2", "background-thumb",
  "state-hover-background", "state-active-background", "state-selected-background",
  // Also read through the Brand package by products (SYSTEM_ROLES,
  // SYSTEM_PRIMITIVE_REFS); these are not Brand recipes and allocate no Brand
  // colors or Primitives.
  ...Array.from({ length: 8 }, (_, index) => `background-dim${index + 3}`),
  "border-a60",
  ...["foreground", "comment", "keyword", "string", "number", "function", "variable", "type"].map((kind) => `syntax-${kind}`),
];
const SYSTEM_ROLE = new RegExp("^(?:" + [...new Set([...BASE_SYSTEM_ROLES, ...PROTECTED_COLOR_ROLE_IDS])].map(escapeRegex).join("|") + ")$");

export function extractSystemRoles({ primitiveText, semanticTexts }) {
  const primitives = new Map();
  for (const match of primitiveText.matchAll(PRIMITIVE_DECL)) {
    primitives.set(match[1], {
      L: Number(match[2]), C: Number(match[3]), H: Number(match[4]),
      ...(match[5] == null ? {} : { alpha: Number(match[5]) / 100 }),
    });
  }
  if (/--[a-z][a-z0-9-]*\s*:\s*var\(/.test(primitiveText)) {
    throw new Error("brand-system: Primitive color aliases are forbidden; use the token whose name matches its actual L.");
  }
  const themedReferences = new Map(semanticTexts.flatMap((text) => [...text.matchAll(THEMED_DECL)]
    .map(([, role, light, dark]) => [role, { light, dark }])));
  const singleReferences = new Map(semanticTexts.flatMap((text) => [...text.matchAll(SINGLE_THEME_DECL)]
    .map((match) => [match.groups.role, match.groups.primitive])));
  const resolve = (name, role, theme, seen = new Set()) => {
    const color = primitives.get(name);
    if (color) return { color, primitive: name };
    const reference = themedReferences.get(name)?.[theme] ?? singleReferences.get(name);
    if (!reference || seen.has(name)) throw new Error(`brand-system: --${role} references unknown or cyclic color --${name}`);
    return resolve(reference, role, theme, new Set([...seen, name]));
  };
  const roles = {};
  const primitiveRefs = {};
  for (const text of semanticTexts) {
    for (const [, role, light, dark] of text.matchAll(THEMED_DECL)) {
      if (!SYSTEM_ROLE.test(role) || Object.hasOwn(roles, role)) continue;
      const resolved = { light: resolve(light, role, 'light'), dark: resolve(dark, role, 'dark') };
      roles[role] = { light: resolved.light.color, dark: resolved.dark.color };
      primitiveRefs[role] = { light: resolved.light.primitive, dark: resolved.dark.primitive };
    }
    for (const match of text.matchAll(SINGLE_THEME_DECL)) {
      const { role, primitive: reference } = match.groups;
      if (!SYSTEM_ROLE.test(role) || Object.hasOwn(roles, role)) continue;
      const resolved = { light: resolve(reference, role, 'light'), dark: resolve(reference, role, 'dark') };
      roles[role] = { light: resolved.light.color, dark: resolved.dark.color };
      primitiveRefs[role] = { light: resolved.light.primitive, dark: resolved.dark.primitive };
    }
  }
  for (const required of ["action-primary", "action-primary-hover", "action-primary-active", "foreground-inverse", "background-default", "background-thumb"]) {
    if (!roles[required]) throw new Error(`brand-system: --${required} was not found in the semantic sources`);
  }
  const ordered = Object.keys(roles).sort(naturalRoleOrder);
  return {
    roles: Object.fromEntries(ordered.map((role) => [role, roles[role]])),
    primitiveRefs: Object.fromEntries(ordered.map((role) => [role, primitiveRefs[role]])),
    primitiveColors: Object.fromEntries([...primitives].sort(([a], [b]) => a.localeCompare(b))),
  };
}

function naturalRoleOrder(a, b) {
  const key = (role) => role.replace(/\d+$/, (n) => n.padStart(3, "0"));
  return key(a).localeCompare(key(b));
}

export function renderSystemModule({ roles, primitiveRefs, primitiveColors }) {
  const colorLiteral = (color) => `{ L: ${color.L}, C: ${color.C}, H: ${color.H}${color.alpha == null ? "" : `, alpha: ${color.alpha}`} }`;
  const roleLines = Object.entries(roles).map(([role, { light, dark }]) =>
    `  "${role}": { light: ${colorLiteral(light)}, dark: ${colorLiteral(dark)} },`);
  const referenceLines = Object.entries(primitiveRefs).map(([role, pair]) =>
    `  "${role}": { light: "${pair.light}", dark: "${pair.dark}" },`);
  const colorLines = Object.entries(primitiveColors).map(([name, color]) =>
    `  "${name}": { L: ${color.L}, C: ${color.C}, H: ${color.H}${color.alpha == null ? "" : `, alpha: ${color.alpha}`} },`);
  return [
    "// AUTO-GENERATED by scripts/sync-color-primitives.mjs from src/foundations/primitives/color/_oklch.scss",
    "// and src/foundations/semantics/color/*.scss. Do not edit; run npm run tokens:sync.",
    "// System role references the brand recipes read (lightness targets and contrast counterparts).",
    "export const SYSTEM_ROLES = Object.freeze({",
    ...roleLines,
    "});",
    "export const SYSTEM_PRIMITIVE_REFS = Object.freeze({",
    ...referenceLines,
    "});",
    "export const SYSTEM_PRIMITIVE_COLORS = Object.freeze({",
    ...colorLines,
    "});",
    "",
  ].join("\n");
}
