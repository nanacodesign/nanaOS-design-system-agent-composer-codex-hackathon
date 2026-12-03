export type PatternAppearance = "neutral" | "brand";
export declare const PATTERN_APPEARANCES: readonly PatternAppearance[];
export declare function normalizePatternAppearance(value?: unknown): PatternAppearance;
export declare function forwardPatternAppearance(markup: string, appearance?: PatternAppearance): string;
export declare function mountPatternAppearance(root: Element, options?: {
  appearance?: PatternAppearance;
  childRoots?: Element[];
}): () => void;
