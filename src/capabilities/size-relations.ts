/**
 * Metadata contract for a visual size axis and the anatomy that intentionally
 * scales with it.
 *
 * Geometry relations are metadata. Composition bindings are resolved by the
 * shared capability; neither creates additional component props or CSS tokens.
 */

import {
  resolveSizeRelationCompositions,
  type TextCompositionSizeBinding,
  type TextCompositionSize,
} from "./text-composition-size.mjs";

export const SIZE_RELATION_KINDS = [
  "semantic-token",
  "typography-style",
  "component-size",
] as const;

export type SizeRelationKind = (typeof SIZE_RELATION_KINDS)[number];

export const SIZE_RELATION_PROGRESSIONS = ["strict", "nondecreasing"] as const;

/**
 * How a `component-size` relation reaches the child: `inherit` means
 * the child reads the pattern's context and nothing is forwarded; `fixed` means
 * the pattern renders that child's explicit size; `map` means the pattern
 * writes the mapped context on the child's parent wrapper from these values.
 */
export const SIZE_RELATION_RESOLUTIONS = ["inherit", "fixed", "map"] as const;

export type SizeRelationResolution = (typeof SIZE_RELATION_RESOLUTIONS)[number];

export type SizeRelationProgression =
  (typeof SIZE_RELATION_PROGRESSIONS)[number];

export type SizeRelation = {
  kind: SizeRelationKind;
  family: string;
  progression: SizeRelationProgression;
  values: Readonly<Record<string, string>>;
  note?: string;
  resolution?: SizeRelationResolution;
};

export type SizeRelations = {
  axis: "size" | string;
  anchor: string;
  relations: Readonly<Record<string, SizeRelation>>;
  invariants?: Readonly<Record<string, string>>;
  compositions?: Readonly<Record<string, TextCompositionSizeBinding>>;
  context?: SizeContext;
};

/**
 * The size axis as a context. A participant resolves its requested
 * size, else the nearest `--size-context`, else `fallback`. `governs` names the
 * region the axis reaches. `markers` are the root\'s explicit size selectors
 * with `{size}` in place of the value; the generated boundary rule adds the
 * host\'s `[size="{size}"]` itself.
 */
export type SizeContext = {
  participates: boolean;
  fallback: string;
  governs: string;
  markers?: readonly string[];
  /** `root` keeps the boundary off the host when the host wraps content the axis does not govern (a Tooltip's trigger); `none` for an owner whose size is a dimension, which reads a context and never sets one. */
  boundary?: "host" | "root" | "none";
  /** A dimension axis reads the text context through this map: the step 14, 16 or 18 to one of the owner's own size values (Avatar 24/32/44). */
  map?: Readonly<Record<"14" | "16" | "18", string>>;
};

export type SizeRelationsRecipeContext = {
  props?: ReadonlyArray<{
    name: string;
    type: string | readonly string[];
    default?: unknown;
  }>;
  variants?: Readonly<Record<string, readonly (string | number)[]>>;
  defaults?: Readonly<Record<string, unknown>>;
};

const FORMULA_RE = /\bcalc\s*\(|\bvar\s*\(|(?:^|\s)[+*/](?:\s|$)|(?:^|\s)-\s*\d/iu;
const HARD_CODED_LENGTH_RE = /^-?\d+(?:\.\d+)?(?:px|rem|em|ex|ch|vh|vw|vmin|vmax|%|pt|pc|in|cm|mm)$/iu;
const PRIMITIVE_SIZE_TOKEN_RE = /^--size-/iu;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function fail(message: string): never {
  throw new Error(`Size Relations: ${message}`);
}

function assertNonEmptyString(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.trim() === "") {
    fail(`${label} must be a non-empty string.`);
  }
}

function assertReference(value: unknown, label: string): asserts value is string {
  assertNonEmptyString(value, label);
  if (
    FORMULA_RE.test(value) ||
    HARD_CODED_LENGTH_RE.test(value.trim()) ||
    PRIMITIVE_SIZE_TOKEN_RE.test(value.trim())
  ) {
    fail(
      `${label} must reference a named semantic value, not a formula, hardcoded length, or primitive size token (received "${value}").`,
    );
  }
}

function assertKnownValue<T extends readonly string[]>(
  value: unknown,
  allowed: T,
  label: string,
): asserts value is T[number] {
  if (typeof value !== "string" || !allowed.includes(value)) {
    fail(`${label} must be one of ${allowed.join(", ")} (received "${String(value)}").`);
  }
}

function normalizeKeys(values: Record<string, unknown>, label: string): string[] {
  const keys = Object.keys(values);
  if (keys.length === 0) fail(`${label} must contain at least one entry.`);
  for (const key of keys) assertNonEmptyString(key, `${label} key`);
  return keys;
}

function duplicateValues(values: Readonly<Record<string, string>>): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of Object.values(values)) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

/**
 * Validate the shape that is independent of a particular recipe.
 *
 * The helper deliberately returns the input unchanged so recipes can keep a
 * readable source block while retaining its exact key ordering in generated
 * contracts.
 */
export function defineSizeRelations<T extends SizeRelations>(relations: T): T {
  validateSizeRelations(relations);
  return relations;
}

export function validateSizeRelations(value: unknown): asserts value is SizeRelations {
  if (!isRecord(value)) fail("metadata must be an object.");

  assertNonEmptyString(value.axis, "axis");
  assertNonEmptyString(value.anchor, "anchor");

  if (!isRecord(value.relations)) fail("relations must be an object.");
  const relationKeys = normalizeKeys(value.relations, "relations");
  if (!relationKeys.includes(value.anchor)) {
    fail(`anchor "${value.anchor}" must name an entry in relations.`);
  }
  if (relationKeys.includes(value.axis)) {
    fail(
      `relation key "${value.axis}" conflicts with the public axis; relation names describe internal anatomy only.`,
    );
  }

  for (const [name, rawRelation] of Object.entries(value.relations)) {
    if (!isRecord(rawRelation)) fail(`relation "${name}" must be an object.`);
    assertKnownValue(rawRelation.kind, SIZE_RELATION_KINDS, `relation "${name}" kind`);
    assertNonEmptyString(rawRelation.family, `relation "${name}" family`);
    assertKnownValue(
      rawRelation.progression,
      SIZE_RELATION_PROGRESSIONS,
      `relation "${name}" progression`,
    );
    if (!isRecord(rawRelation.values)) {
      fail(`relation "${name}" values must be an object.`);
    }
    const keys = normalizeKeys(rawRelation.values, `relation "${name}" values`);
    for (const key of keys) {
      assertReference(rawRelation.values[key], `relation "${name}" value for "${key}"`);
    }
    if (rawRelation.note !== undefined) {
      assertNonEmptyString(rawRelation.note, `relation "${name}" note`);
    }
    if (rawRelation.resolution !== undefined) {
      assertKnownValue(rawRelation.resolution, SIZE_RELATION_RESOLUTIONS, `relation "${name}" resolution`);
      if (rawRelation.kind !== "component-size") {
        fail(`relation "${name}" declares a resolution, which only a component-size relation carries.`);
      }
    } else if (rawRelation.kind === "component-size") {
      fail(`relation "${name}" is a component-size relation and must declare resolution: inherit, fixed or map.`);
    }

    const duplicates = duplicateValues(rawRelation.values as Readonly<Record<string, string>>);
    if (duplicates.length > 0 && rawRelation.progression === "strict") {
      fail(
        `relation "${name}" declares strict progression but repeats ${duplicates
          .map((entry) => `"${entry}"`)
          .join(", ")}.`,
      );
    }
    if (
      duplicates.length > 0 &&
      rawRelation.progression === "nondecreasing" &&
      typeof rawRelation.note !== "string"
    ) {
      fail(
        `relation "${name}" repeats a value; nondecreasing progression requires a local note explaining the cap.`,
      );
    }
  }

  if (value.invariants !== undefined) {
    if (!isRecord(value.invariants)) fail("invariants must be an object.");
    const invariantKeys = normalizeKeys(value.invariants, "invariants");
    for (const key of invariantKeys) {
      assertReference(value.invariants[key], `invariant "${key}"`);
    }
  }

  if (value.compositions !== undefined) {
    resolveSizeRelationCompositions(value as SizeRelations);
  }

  if (value.context !== undefined) {
    validateSizeContext(value.context, value.relations as Readonly<Record<string, SizeRelation>>);
  }
}

export function validateSizeContext(value: unknown, relations: Readonly<Record<string, SizeRelation>> = {}): asserts value is SizeContext {
  if (!isRecord(value)) fail("context must be an object.");
  if (typeof value.participates !== "boolean") fail("context.participates must be a boolean.");
  assertNonEmptyString(value.fallback, "context.fallback");
  if (value.map === undefined && !["14", "16", "18"].includes(value.fallback)) {
    fail(`context.fallback must be 14, 16 or 18 (received "${value.fallback}").`);
  }
  assertNonEmptyString(value.governs, "context.governs");
  if (value.markers !== undefined) {
    if (!Array.isArray(value.markers) || value.markers.length === 0) fail("context.markers must be a non-empty array.");
    for (const marker of value.markers) {
      assertNonEmptyString(marker, "context marker");
      if (!marker.includes("{size}")) fail(`context marker "${marker}" must contain {size}.`);
    }
  }
  if (value.boundary !== undefined) {
    assertKnownValue(value.boundary, ["host", "root", "none"] as const, "context.boundary");
    if (value.boundary === "root" && !value.markers) fail("context.boundary root needs markers on the root.");
  }
  if (value.map !== undefined) {
    if (!isRecord(value.map)) fail("context.map must be an object.");
    const keys = Object.keys(value.map).sort();
    if (keys.join(",") !== "14,16,18") fail("context.map must map exactly 14, 16 and 18.");
    for (const key of keys) assertNonEmptyString(value.map[key], `context.map ${key}`);
    if (value.boundary !== "none") fail("a mapped context (a dimension axis) sets no boundary: declare boundary none.");
  }
  const unknown = Object.keys(value).filter((key) => !["participates", "fallback", "governs", "markers", "boundary", "map"].includes(key));
  if (unknown.length > 0) fail(`context has unknown keys: ${unknown.join(", ")}.`);
  if (!value.participates) {
    const forwarded = Object.entries(relations).filter(([, relation]) => relation.kind === "component-size");
    if (forwarded.length > 0) {
      fail(`a non-participant cannot declare component-size relations (${forwarded.map(([name]) => name).join(", ")}).`);
    }
  }
}

function sameValues(left: readonly unknown[], right: readonly unknown[]): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => String(value) === String(right[index]))
  );
}

/**
 * Validate a Size Relations block against the public recipe axis.
 *
 * This is intentionally separate from `validateSizeRelations`: the latter is
 * usable by pattern tooling and AST consumers that do not have a recipe.
 */
export function validateSizeRelationsForRecipe(
  relations: unknown,
  recipe: SizeRelationsRecipeContext,
): asserts relations is SizeRelations {
  validateSizeRelations(relations);

  const axis = relations.axis;
  const variants = recipe?.variants;
  if (!isRecord(variants) || !Array.isArray(variants[axis])) {
    fail(`axis "${axis}" must exist in recipe variants.`);
  }

  const axisValues = variants[axis].map(String);
  if (relations.compositions !== undefined) {
    resolveSizeRelationCompositions(relations, axisValues as TextCompositionSize[]);
  }
  if (axisValues.length === 0) fail(`recipe axis "${axis}" must contain values.`);
  if (new Set(axisValues).size !== axisValues.length) {
    fail(`recipe axis "${axis}" must not contain duplicate values.`);
  }

  const props = Array.isArray(recipe?.props) ? recipe.props : [];
  const axisProp = props.find((prop) => prop?.name === axis);
  if (!axisProp) {
    fail(`axis "${axis}" must be declared in recipe props.`);
  }
  if (!Array.isArray(axisProp.type)) {
    fail(`recipe prop "${axis}" must expose an enum array that agrees with variants.`);
  }
  const propValues = axisProp.type.map(String);
  if (!sameValues(propValues, axisValues)) {
    fail(
      `recipe prop "${axis}" values (${propValues.join(", ")}) must exactly agree with variants (${axisValues.join(", ")}).`,
    );
  }

  const defaults = recipe?.defaults;
  const defaultValue = defaults?.[axis];
  if (defaultValue === undefined || !axisValues.includes(String(defaultValue))) {
    fail(`recipe default for "${axis}" must belong to its public value set.`);
  }

  const propNames = new Set(props.map((prop) => prop?.name).filter(Boolean));
  for (const relationName of Object.keys(relations.relations)) {
    if (propNames.has(relationName)) {
      fail(
        `relation key "${relationName}" conflicts with a public recipe prop; relation names describe internal anatomy only.`,
      );
    }
  }

  for (const [name, relation] of Object.entries(relations.relations)) {
    const relationValues = Object.keys(relation.values);
    const missing = axisValues.filter((value) => !relationValues.includes(value));
    const extra = relationValues.filter((value) => !axisValues.includes(value));
    if (missing.length || extra.length) {
      fail(
        `relation "${name}" must map exactly the public ${axis} values (missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"}).`,
      );
    }
  }
}
