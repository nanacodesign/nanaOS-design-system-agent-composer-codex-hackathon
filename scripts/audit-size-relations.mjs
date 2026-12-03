#!/usr/bin/env node
/**
 * Audit the recipe-side Size Relations contract.
 *
 * Named, mixed, and one-value axes remain outside v1.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveSizeRelationCompositions } from "../src/capabilities/text-composition-size.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const r = (...segments) => path.join(repoRoot, ...segments);

const KINDS = new Set(["semantic-token", "typography-style", "component-size"]);
const PROGRESSIONS = new Set(["strict", "nondecreasing"]);
const RESOLUTIONS = new Set(["inherit", "fixed", "map"]);
const CONTEXT_VALUES = new Set(["14", "16", "18"]);
const NUMERIC_VALUE = /^\d+$/u;
const FORMULA = /\bcalc\s*\(|\bvar\s*\(|(?:^|\s)[+*/](?:\s|$)|(?:^|\s)-\s*\d/iu;
const HARD_CODED_LENGTH = /^-?\d+(?:\.\d+)?(?:px|rem|em|ex|ch|vh|vw|vmin|vmax|%|pt|pc|in|cm|mm)$/iu;

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function strings(values) {
  return Array.isArray(values) ? values.map(String) : [];
}

function sameSet(left, right) {
  const a = strings(left);
  const b = strings(right);
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function numericAxis(values) {
  const normalized = strings(values);
  return normalized.length >= 2 && normalized.every((value) => NUMERIC_VALUE.test(value));
}

export function classifySizeAxis(values) {
  const normalized = strings(values);
  if (normalized.length === 0) return "absent";
  if (normalized.length < 2) return "single-value";
  if (normalized.every((value) => NUMERIC_VALUE.test(value))) return "eligible-numeric";
  if (normalized.some((value) => NUMERIC_VALUE.test(value))) return "mixed-layout-or-numeric";
  return "named-mode";
}

function relationSizeValues(recipe, relations) {
  const axis = String(relations?.axis ?? "size");
  return strings(recipe?.variants?.[axis]);
}

function suffixNumber(value) {
  const typography = String(value).match(/-(\d+)-style(?:-\d+)?$/u);
  if (typography) return Number(typography[1]);
  const match = String(value).match(/(?:^|-)(\d+)(?:-style)?$/u);
  return match ? Number(match[1]) : null;
}

function relationMagnitude(relation, value) {
  if (relation.kind === "component-size") {
    return NUMERIC_VALUE.test(String(value)) ? Number(value) : suffixNumber(value);
  }
  return suffixNumber(value);
}

function semanticTokenFamily(value) {
  const match = String(value).match(/^--([a-z][a-z0-9-]*)$/u);
  return match ? match[1] : null;
}

function relationFamilies(value) {
  return String(value)
    .split("/")
    .map((family) => family.trim())
    .filter(Boolean);
}

function addIssue(issues, message) {
  issues.push(message);
}

function validateReference(value, label, issues) {
  if (typeof value !== "string" || value.trim() === "") {
    addIssue(issues, `${label} must be a non-empty reference.`);
    return;
  }
  if (FORMULA.test(value) || HARD_CODED_LENGTH.test(value.trim())) {
    addIssue(issues, `${label} uses a formula or hardcoded length ("${value}").`);
  }
}

function validateShape(relations, issues) {
  if (!isRecord(relations)) {
    addIssue(issues, "sizeRelations must be an object.");
    return;
  }
  if (typeof relations.axis !== "string" || relations.axis.trim() === "") {
    addIssue(issues, "axis must be a non-empty string.");
  }
  if (typeof relations.anchor !== "string" || relations.anchor.trim() === "") {
    addIssue(issues, "anchor must be a non-empty string.");
  }
  if (!isRecord(relations.relations) || Object.keys(relations.relations).length === 0) {
    addIssue(issues, "relations must be a non-empty object.");
    return;
  }
  if (!Object.prototype.hasOwnProperty.call(relations.relations, relations.anchor)) {
    addIssue(issues, `anchor "${relations.anchor}" is not present in relations.`);
  }
  if (Object.prototype.hasOwnProperty.call(relations.relations, relations.axis)) {
    addIssue(issues, `relation key "${relations.axis}" conflicts with the public axis.`);
  }

  for (const [name, relation] of Object.entries(relations.relations)) {
    if (!isRecord(relation)) {
      addIssue(issues, `relation "${name}" must be an object.`);
      continue;
    }
    if (!KINDS.has(relation.kind)) {
      addIssue(issues, `relation "${name}" has unknown kind "${String(relation.kind)}".`);
    }
    if (typeof relation.family !== "string" || relation.family.trim() === "") {
      addIssue(issues, `relation "${name}" family must be non-empty.`);
    }
    if (!PROGRESSIONS.has(relation.progression)) {
      addIssue(issues, `relation "${name}" has unknown progression "${String(relation.progression)}".`);
    }
    if (!isRecord(relation.values) || Object.keys(relation.values).length === 0) {
      addIssue(issues, `relation "${name}" values must be a non-empty object.`);
      continue;
    }
    for (const [size, value] of Object.entries(relation.values)) {
      validateReference(value, `relation "${name}" value for ${size}`, issues);
    }
    if (relation.note !== undefined && (typeof relation.note !== "string" || relation.note.trim() === "")) {
      addIssue(issues, `relation "${name}" note must be non-empty when present.`);
    }
    if (relation.kind === "component-size") {
      if (!RESOLUTIONS.has(relation.resolution)) {
        addIssue(issues, `relation "${name}" is a component-size relation and must declare resolution: inherit, fixed or map.`);
      }
    } else if (relation.resolution !== undefined) {
      addIssue(issues, `relation "${name}" declares a resolution, which only a component-size relation carries.`);
    }
    const values = Object.values(relation.values).map(String);
    const repeated = values.filter((value, index) => values.indexOf(value) !== index);
    if (new Set(repeated).size > 0 && relation.progression === "strict") {
      addIssue(issues, `relation "${name}" repeats values under strict progression.`);
    }
    if (new Set(repeated).size > 0 && relation.progression === "nondecreasing" && !relation.note) {
      addIssue(issues, `relation "${name}" repeats a value without a nondecreasing cap note.`);
    }
  }

  if (relations.invariants !== undefined) {
    if (!isRecord(relations.invariants)) {
      addIssue(issues, "invariants must be an object.");
    } else {
      for (const [name, value] of Object.entries(relations.invariants)) {
        validateReference(value, `invariant "${name}"`, issues);
      }
    }
  }

  if (relations.context !== undefined) {
    const context = relations.context;
    if (!isRecord(context)) {
      addIssue(issues, "context must be an object.");
    } else {
      if (typeof context.participates !== "boolean") addIssue(issues, "context.participates must be a boolean.");
      if (context.map === undefined && !CONTEXT_VALUES.has(String(context.fallback))) addIssue(issues, "context.fallback must be 14, 16 or 18.");
      if (context.map !== undefined) {
        if (!isRecord(context.map) || Object.keys(context.map).sort().join(",") !== "14,16,18") addIssue(issues, "context.map must map exactly 14, 16 and 18.");
        if (context.boundary !== "none") addIssue(issues, "a mapped context sets no boundary: declare boundary none.");
      }
      if (typeof context.governs !== "string" || context.governs.trim() === "") addIssue(issues, "context.governs must be a non-empty string.");
      if (context.markers !== undefined) {
        if (!Array.isArray(context.markers) || context.markers.length === 0) addIssue(issues, "context.markers must be a non-empty array.");
        else for (const marker of context.markers) {
          if (typeof marker !== "string" || !marker.includes("{size}")) addIssue(issues, `context marker "${String(marker)}" must contain {size}.`);
        }
      }
      if (context.boundary !== undefined && !["host", "root", "none"].includes(context.boundary)) addIssue(issues, "context.boundary must be host, root or none.");
      if (context.boundary === "root" && !context.markers) addIssue(issues, "context.boundary root needs markers on the root.");
      for (const key of Object.keys(context)) {
        if (!["participates", "fallback", "governs", "markers", "boundary", "map"].includes(key)) addIssue(issues, `context has unknown key "${key}".`);
      }
    }
  }
}

function validateRecipeContext(recipe, relations, issues) {
  const axis = String(relations?.axis ?? "");
  const axisValues = relationSizeValues(recipe, relations);
  const props = Array.isArray(recipe?.props) ? recipe.props : [];
  const prop = props.find((candidate) => candidate?.name === axis);
  if (!Array.isArray(recipe?.variants?.[axis])) {
    addIssue(issues, `axis "${axis}" is missing from recipe variants.`);
  }
  if (new Set(axisValues).size !== axisValues.length) {
    addIssue(issues, `recipe axis "${axis}" contains duplicate public values.`);
  }
  if (!prop) {
    addIssue(issues, `axis "${axis}" is missing from recipe props.`);
  } else if (!Array.isArray(prop.type)) {
    addIssue(issues, `recipe prop "${axis}" must be an enum array.`);
  } else if (!sameSet(prop.type, axisValues)) {
    addIssue(issues, `recipe prop "${axis}" and variants values disagree.`);
  }
  const defaultValue = recipe?.defaults?.[axis];
  if (defaultValue === undefined || !axisValues.includes(String(defaultValue))) {
    addIssue(issues, `recipe default for "${axis}" is outside the public value set.`);
  }

  const publicProps = new Set(props.map((candidate) => candidate?.name).filter(Boolean));
  for (const name of Object.keys(relations?.relations ?? {})) {
    if (publicProps.has(name)) {
      addIssue(issues, `relation key "${name}" conflicts with a public prop.`);
    }
  }

  for (const [name, relation] of Object.entries(relations?.relations ?? {})) {
    const mapped = Object.keys(relation?.values ?? {});
    const missing = axisValues.filter((value) => !mapped.includes(value));
    const extra = mapped.filter((value) => !axisValues.includes(value));
    if (missing.length || extra.length) {
      addIssue(
        issues,
        `relation "${name}" key coverage mismatch (missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"}).`,
      );
    }
  }
}

function validateSemanticTokens(recipe, relations, semanticTokens, typographyStyles, recipes, issues) {
  for (const [name, relation] of Object.entries(relations?.relations ?? {})) {
    if (!isRecord(relation)) continue;
    for (const [size, rawValue] of Object.entries(relation.values ?? {})) {
      const value = String(rawValue);
      if (relation.kind === "semantic-token") {
        const family = semanticTokenFamily(value);
        const declaredFamilies = relationFamilies(relation.family);
        if (!family || !semanticTokens.has(value)) {
          addIssue(issues, `relation "${name}" ${size} references unknown semantic token "${value}".`);
        } else if (
          family === "size" ||
          !declaredFamilies.some(
            (declaredFamily) =>
              family === declaredFamily || family.startsWith(`${declaredFamily}-`),
          )
        ) {
          addIssue(issues, `relation "${name}" ${size} token "${value}" does not belong to family "${relation.family}".`);
        }
        if (value.startsWith("--size-")) {
          addIssue(issues, `relation "${name}" ${size} references primitive token "${value}".`);
        }
      } else if (relation.kind === "typography-style") {
        const declaredFamilies = relationFamilies(relation.family);
        if (!typographyStyles.has(value)) {
          addIssue(issues, `relation "${name}" ${size} references unknown typography style "${value}".`);
        }
        if (!declaredFamilies.some((family) => value.startsWith(`${family}-`))) {
          addIssue(issues, `relation "${name}" ${size} style "${value}" does not belong to family "${relation.family}".`);
        }
      } else if (relation.kind === "component-size") {
        const [targetSlug, targetAxis, ...extra] = String(relation.family).split(".");
        if (!targetSlug || targetAxis !== "size" || extra.length > 0) {
          addIssue(issues, `relation "${name}" has invalid component-size family "${relation.family}".`);
          continue;
        }
        const target = typeof recipes?.get === "function" ? recipes.get(targetSlug) : recipes?.[targetSlug];
        if (!target) {
          addIssue(issues, `relation "${name}" targets unknown component "${targetSlug}".`);
          continue;
        }
        const targetValues = Array.isArray(target?.variants?.[targetAxis])
          ? strings(target.variants[targetAxis])
          : [];
        const targetProp = Array.isArray(target?.props)
          ? target.props.find((candidate) => candidate?.name === targetAxis)
          : null;
        if (!targetProp || !Array.isArray(targetProp.type)) {
          addIssue(issues, `relation "${name}" targets non-public ${targetSlug}.${targetAxis}.`);
          continue;
        }
        if (!targetValues.includes(value)) {
          addIssue(issues, `relation "${name}" ${size} targets unsupported ${targetSlug}.${targetAxis} value "${value}".`);
        }
      }
    }
  }
  for (const [name, rawValue] of Object.entries(relations?.invariants ?? {})) {
    const value = String(rawValue);
    if (!value.startsWith("--")) continue;
    if (!semanticTokens.has(value)) {
      addIssue(issues, `invariant "${name}" references unknown semantic token "${value}".`);
    }
    if (value.startsWith("--size-")) {
      addIssue(issues, `invariant "${name}" references primitive token "${value}".`);
    }
  }
}

function validateProgression(recipe, relations, issues) {
  const axisValues = relationSizeValues(recipe, relations)
    .filter((value) => NUMERIC_VALUE.test(value))
    .sort((a, b) => Number(a) - Number(b));
  if (axisValues.length < 2) return;
  for (const [name, relation] of Object.entries(relations?.relations ?? {})) {
    if (!isRecord(relation)) continue;
    const magnitudes = axisValues.map((size) => relationMagnitude(relation, relation.values?.[size]));
    if (magnitudes.some((value) => value === null || Number.isNaN(value))) {
      addIssue(issues, `relation "${name}" values need numeric suffixes to prove ${relation.progression} progression.`);
      continue;
    }
    for (let index = 1; index < magnitudes.length; index += 1) {
      const previous = magnitudes[index - 1];
      const current = magnitudes[index];
      const valid = relation.progression === "strict" ? current > previous : current >= previous;
      if (!valid) {
        addIssue(
          issues,
          `relation "${name}" is not ${relation.progression} at public size ${axisValues[index]} (${previous} → ${current}).`,
        );
      }
    }
  }
}

function validateAnchor(recipe, relations, issues) {
  const axisValues = relationSizeValues(recipe, relations);
  const anchor = relations?.relations?.[relations?.anchor];
  if (!anchor || !numericAxis(axisValues)) return;
  if (anchor.kind !== "semantic-token" && anchor.kind !== "typography-style") return;
  for (const size of axisValues) {
    const value = anchor.values?.[size];
    const suffix = suffixNumber(value);
    if (suffix !== Number(size)) {
      addIssue(
        issues,
        `anchor "${relations.anchor}" does not mirror public size ${size} (resolved suffix: ${suffix ?? "none"}).`,
      );
    }
  }
}

/**
 * Validate the semantic and ordered parts of a Size Relations block after its
 * source-specific shape/context checks have run. Pattern guides reuse this
 * shared path so catalog validation cannot drift from the recipe audit.
 */
export function validateRecipeSizeRelationSemantics(
  recipe,
  relations = recipe?.sizeRelations,
  {
    semanticTokens = new Set(),
    typographyStyles = new Set(),
    recipes = new Map(),
  } = {},
) {
  const issues = [];
  if (!isRecord(relations)) return issues;
  if (relations.compositions !== undefined) {
    try {
      resolveSizeRelationCompositions(relations, relationSizeValues(recipe, relations));
    } catch (error) {
      addIssue(issues, error.message);
    }
  }
  validateSemanticTokens(recipe, relations, semanticTokens, typographyStyles, recipes, issues);
  validateProgression(recipe, relations, issues);
  validateAnchor(recipe, relations, issues);
  return issues;
}

export function auditRecipeSizeRelations(
  recipe,
  {
    semanticTokens = new Set(),
    typographyStyles = new Set(),
    recipes = new Map(),
  } = {},
) {
  const axisValues = recipe?.variants?.size;
  const classification = classifySizeAxis(axisValues);
  const eligible = classification === "eligible-numeric";
  const issues = [];
  if (recipe?.sizeRelations !== undefined) {
    validateShape(recipe.sizeRelations, issues);
    if (isRecord(recipe.sizeRelations)) {
      validateRecipeContext(recipe, recipe.sizeRelations, issues);
      issues.push(
        ...validateRecipeSizeRelationSemantics(recipe, recipe.sizeRelations, {
          semanticTokens,
          typographyStyles,
          recipes,
        }),
      );
    }
  }
  return { classification, eligible, optedIn: recipe?.sizeRelations !== undefined, issues };
}

async function pathExists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function collectFiles(dir, predicate) {
  if (!(await pathExists(dir))) return [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(file, predicate)));
    } else if (predicate(file)) {
      files.push(file);
    }
  }
  return files;
}

export async function semanticTokenSet() {
  const files = await collectFiles(r("src/foundations/semantics"), (file) => file.endsWith(".scss"));
  const tokens = new Set();
  for (const file of files) {
    const source = await fs.readFile(file, "utf8");
    for (const match of source.matchAll(/(--[a-z][a-z0-9-]*)\s*:/gu)) tokens.add(match[1]);
  }
  return tokens;
}

export async function typographyStyleSet() {
  const files = await collectFiles(r("src/foundations/semantics/typography"), (file) => file.endsWith(".scss"));
  const styles = new Set();
  for (const file of files) {
    const source = await fs.readFile(file, "utf8");
    for (const match of source.matchAll(/@mixin\s+([a-z][a-z0-9-]*-style(?:-\d+)?)\s*(?:\(|\{)/giu)) styles.add(match[1]);
  }
  return styles;
}
