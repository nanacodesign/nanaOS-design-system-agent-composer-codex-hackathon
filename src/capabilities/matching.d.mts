/** How several chosen values, or several conditions, join: or keeps any, and requires every one. */
export type Matching = "or" | "and";

export declare const MATCHING_VALUES: readonly Matching[];
export declare function normalizeMatching(value: unknown, fallback?: Matching): Matching;
/** The trigger's glyph for each rule: join for or, join_inner for and. */
export declare const MATCHING_ICONS: Readonly<Record<Matching, string>>;
/** The words of the two choices, as the Radio Group shows them. */
export declare const MATCHING_LABELS: Readonly<Record<Matching, string>>;
/** The trigger's accessible name: the heading and the rule in force. */
export declare function matchingName(heading: string, value: unknown): string;
