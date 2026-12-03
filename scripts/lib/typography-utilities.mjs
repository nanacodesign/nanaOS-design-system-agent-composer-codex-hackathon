// =============================================================================
// scripts/lib/typography-utilities.mjs
//
// Bidirectional parity guard for the published `.typography-*` utility surface.
//
// The surface has one source of truth: the `$utilities` map in
// src/foundations/semantics/typography/_default.scss. Both compilation entries
// (`src/index.scss` for the dev bundle and catalog, `src/_layers/tokens.scss`
// for the published package) emit it through the same `typography.utilities`
// mixin. This module proves that what actually landed in a built bundle equals
// what the map declares — in both directions:
//
//   missing → a class the map declares but the bundle does not carry. The
//             catalog documents it, consumers get nothing. This is the
//             `.typography-headline-20` bug: present in src/index.scss (which
//             builds the catalog) and absent from src/_layers/tokens.scss
//             (which builds the published CSS), so it rendered in the catalog
//             and silently no-op'd in every consumer product.
//
//   extra   → a `.typography-*` class in the bundle that the map does not
//             declare. Catching this direction is what makes the guard real:
//             a one-way "every mapped class ships" check would still pass if
//             someone hand-wrote classes into one entry only, and a role × size
//             loop would quietly drop the weight variants
//             (`.typography-mono-12-strong`) that are not on the size axis.
//
// Prior art: scripts/build-package.mjs `assertAllComponentsPresent`, added
// after 0.4.0 shipped 27 components with zero CSS because three hand-maintained
// publish lists drifted. Same lesson — assert the artifact's *contents*, never
// the length of a list that is itself hand-maintained.
// =============================================================================

import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as sass from "sass";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../..");

const TYPOGRAPHY_DIR = path.join(
  repoRoot,
  "src/foundations/semantics/typography",
);

// A utility class is `.typography-<role>-<variant>`: at least two
// dash-separated segments after the prefix. The shape deliberately excludes the
// Text Composition surface that shares the prefix but is not part of the scale
// — `.typography-composition` (one segment) and its BEM children
// (`.typography-composition__tag-row`). The trailing lookahead stops the match
// from ending mid-word, so `.typography-body-14` never matches inside a longer
// identifier.
const UTILITY_PATTERN = /\.typography-[a-z0-9]+(?:-[a-z0-9]+)+(?![\w-])/g;

// Marker declaration the probe stylesheet emits once per map entry, so we can
// prove the extractor saw every entry rather than silently dropping one whose
// name does not fit UTILITY_PATTERN.
const PROBE_MARKER = "--nanaos-utility";

/**
 * Every `.typography-*` utility class present in a compiled stylesheet, in
 * source order, deduplicated. Works on expanded and compressed CSS alike.
 */
export function extractUtilityClasses(css) {
  return [...new Set(css.match(UTILITY_PATTERN) ?? [])];
}

/**
 * The utility classes the `$utilities` map declares.
 *
 * Read by compiling a probe stylesheet against the real module rather than by
 * regexing the map's source text, so the actual Sass parser resolves the map
 * and this cannot drift from how the `utilities` mixin reads it.
 */
export function expectedUtilityClasses() {
  const probe = `
    @use "default" as typography;

    @each $role, $variants in typography.$utilities {
      @each $variant in $variants {
        .typography-#{$role}-#{$variant} { ${PROBE_MARKER}: 1; }
      }
    }
  `;

  const { css } = sass.compileString(probe, {
    loadPaths: [TYPOGRAPHY_DIR],
    url: pathToFileURL(path.join(TYPOGRAPHY_DIR, "__utilities-probe.scss")),
    style: "expanded",
  });

  const declared = (css.match(new RegExp(PROBE_MARKER, "g")) ?? []).length;
  const classes = extractUtilityClasses(css);

  // Without this, a map entry whose name does not fit UTILITY_PATTERN would be
  // dropped from `expected` and the parity check would pass vacuously for it.
  if (classes.length !== declared) {
    throw new Error(
      `typography $utilities declares ${declared} entrie(s) but only ${classes.length} produced a recognizable ` +
        `.typography-<role>-<variant> class name. Every entry must yield a class matching ${UTILITY_PATTERN}.`,
    );
  }
  if (classes.length === 0) {
    throw new Error(
      "typography $utilities resolved to zero classes; the map in " +
        "src/foundations/semantics/typography/_default.scss is empty or unreadable.",
    );
  }

  return classes;
}

/**
 * Assert a built bundle's `.typography-*` surface equals the map, both ways.
 * Throws with the full diff; returns the class count on success.
 */
export function assertUtilityParity(css, label, expected = expectedUtilityClasses()) {
  const actual = extractUtilityClasses(css);
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);

  const missing = expected.filter((c) => !actualSet.has(c));
  const extra = actual.filter((c) => !expectedSet.has(c));

  if (missing.length === 0 && extra.length === 0) return expected.length;

  const lines = [
    `${label}: .typography-* utility surface does not match the $utilities map ` +
      `(expected ${expected.length}, found ${actual.length}).`,
  ];
  if (missing.length) {
    lines.push(
      `  Missing from the bundle (${missing.length}): ${missing.join(", ")}`,
      "    These are documented utilities that would silently do nothing in a consumer's product.",
    );
  }
  if (extra.length) {
    lines.push(
      `  Not declared in the map (${extra.length}): ${extra.join(", ")}`,
      "    Utilities must be emitted from the map, not hand-written into an entry point.",
    );
  }
  lines.push(
    "  Source of truth: $utilities in src/foundations/semantics/typography/_default.scss.",
    "  Both src/index.scss and src/_layers/tokens.scss must emit it via `@include typography.utilities`.",
  );

  throw new Error(lines.join("\n"));
}
