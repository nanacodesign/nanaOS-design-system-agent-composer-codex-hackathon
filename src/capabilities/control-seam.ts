/**
 * Metadata contract for a Control Seam: two or more sibling components that a
 * Pattern places on one row so their edges read as a single control.
 *
 * A seam is a height contract, not a naming contract. Two components whose
 * public axes carry the same number do not necessarily render at the same
 * block-size, because each component derives its own height from its own
 * anatomy. Input's value text is fixed at `label-14` regardless of density
 *, so only its padding scales; Button scales label typography and
 * padding together. Their ladders therefore rise at different rates and
 * intersect at only a few heights.
 *
 * This metadata records the pair a Pattern actually selected so the choice is
 * inspectable and measurable. Like Size Relations it creates no
 * component props, DOM attributes, CSS custom properties, or generated CSS.
 */

export const CONTROL_SEAM_PARITIES = ["block-size"] as const;

export type ControlSeamParity = (typeof CONTROL_SEAM_PARITIES)[number];

export type ControlSeamMember = {
  /** Component slug, as published in the generated registry. */
  component: string;
  /** The child's public axis this Pattern selects, e.g. `size` or `density`. */
  axis: string;
  /** Selector for the painted control box to measure inside the member host. */
  element: string;
  /** Per-public-value axis selection. Covers the Pattern axis exactly once each. */
  values: Readonly<Record<string, string>>;
  /** Optional `sizeRelations` relation that must resolve to the same values. */
  relation?: string;
  note?: string;
};

export type ControlSeam = {
  /** The Pattern's public axis that selects the seam pair. */
  axis: string;
  /** What must match across members at every axis value. */
  parity: ControlSeamParity;
  /** Selector for the Pattern-owned row that hosts the seam. */
  scope: string;
  /** Pattern layout values that place the members on one row. */
  layouts: readonly string[];
  members: readonly ControlSeamMember[];
  note?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function fail(message: string): never {
  throw new Error(`Control Seam: ${message}`);
}

function assertNonEmptyString(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.trim() === "") {
    fail(`${label} must be a non-empty string.`);
  }
}

/**
 * Validate the shape that is independent of a particular Pattern guide.
 *
 * Coverage against the Pattern's public axis values, child-axis support, and
 * the measured height parity itself are checked by `audit:control-seam` and
 * `verify:control-seam-parity`, which can read the registry and the browser.
 */
export function validateControlSeam(value: unknown): asserts value is ControlSeam {
  if (!isRecord(value)) fail("metadata must be an object.");

  assertNonEmptyString(value.axis, "axis");
  assertNonEmptyString(value.scope, "scope");

  if (typeof value.parity !== "string" || !CONTROL_SEAM_PARITIES.includes(value.parity as ControlSeamParity)) {
    fail(`parity must be one of ${CONTROL_SEAM_PARITIES.join(", ")} (received "${String(value.parity)}").`);
  }

  if (!Array.isArray(value.layouts) || value.layouts.length === 0) {
    fail("layouts must list at least one Pattern layout value that puts the members on one row.");
  }
  for (const layout of value.layouts) assertNonEmptyString(layout, "layouts entry");

  if (!Array.isArray(value.members) || value.members.length < 2) {
    fail("members must list at least two components; a seam needs two sides.");
  }

  const seen = new Set<string>();
  let coverage: string[] | null = null;

  for (const rawMember of value.members) {
    if (!isRecord(rawMember)) fail("each member must be an object.");
    assertNonEmptyString(rawMember.component, "member component");
    assertNonEmptyString(rawMember.axis, "member axis");
    assertNonEmptyString(rawMember.element, "member element");
    if (rawMember.relation !== undefined) {
      assertNonEmptyString(rawMember.relation, `member "${rawMember.component}" relation`);
    }
    if (rawMember.note !== undefined) {
      assertNonEmptyString(rawMember.note, `member "${rawMember.component}" note`);
    }

    const key = `${rawMember.component}.${rawMember.axis}`;
    if (seen.has(key)) fail(`member "${key}" is declared more than once.`);
    seen.add(key);

    if (!isRecord(rawMember.values)) fail(`member "${key}" values must be an object.`);
    const keys = Object.keys(rawMember.values);
    if (keys.length === 0) fail(`member "${key}" values must contain at least one entry.`);
    for (const axisValue of keys) {
      assertNonEmptyString(rawMember.values[axisValue], `member "${key}" value for "${axisValue}"`);
    }

    if (coverage === null) {
      coverage = keys;
    } else if (
      keys.length !== coverage.length ||
      !keys.every((axisValue) => coverage!.includes(axisValue))
    ) {
      fail(
        `member "${key}" covers [${keys.join(", ")}] but an earlier member covers [${coverage.join(", ")}]; every member maps the same public axis values.`,
      );
    }
  }
}

/**
 * Validate a seam block and return it unchanged so a source file keeps its
 * authored key ordering in generated contracts.
 */
export function defineControlSeam<T extends ControlSeam>(seam: T): T {
  validateControlSeam(seam);
  return seam;
}
