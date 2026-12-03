/**
 * How several chosen values, or several conditions, join. OR keeps a record
 * that meets any of them; AND keeps only a record that meets every one. One
 * name and one pair of values system-wide: a Filter facet's
 * matching, and the matching of a Condition Builder's rows.
 */
export const MATCHING_VALUES = ["or", "and"];
Object.freeze(MATCHING_VALUES);

export function normalizeMatching(value, fallback = "or") {
  return MATCHING_VALUES.includes(value) ? value : fallback;
}

/**
 * The trigger's glyph draws the rule in force, not a generic settings glyph:
 * join is the whole union of the choices, join_inner only their intersection.
 */
export const MATCHING_ICONS = Object.freeze({ or: "join", and: "join_inner" });

/** The words of the two choices, as the Radio Group shows them. */
export const MATCHING_LABELS = Object.freeze({ or: "OR", and: "AND" });

/** The trigger's accessible name: the heading and the rule in force, so the glyph is never the only cue. */
export function matchingName(heading, value) {
  return `${heading}: ${MATCHING_LABELS[normalizeMatching(value)]}`;
}
