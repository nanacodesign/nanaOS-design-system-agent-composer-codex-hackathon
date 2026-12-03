import type {
  TextCompositionGap,
  TextCompositionSpacing,
  parseTextCompositionAddress,
} from "../foundations/semantics/typography/text-composition/address.mjs";

export type TextCompositionSize = "14" | "16" | "18";
export type TextCompositionSlotSizePolicy = "scale" | "fixed" | {
  readonly values: Readonly<Record<TextCompositionSize, string>>;
};
export type TextCompositionLineSizePolicy = {
  readonly gapBefore?: Readonly<Record<TextCompositionSize, TextCompositionSpacing>>;
  readonly inlineGap?: Readonly<Record<TextCompositionSize, TextCompositionSpacing>>;
  readonly wrapGap?: Readonly<Record<TextCompositionSize, TextCompositionSpacing>>;
};
export type TextCompositionSizeBinding = {
  readonly address: string;
  readonly baseSize: TextCompositionSize;
  readonly anchor?: string;
  readonly slots?: Readonly<Record<string, TextCompositionSlotSizePolicy>>;
  readonly overflow?: "error" | "clamp";
  readonly gap?: Readonly<Record<TextCompositionSize, TextCompositionGap>>;
  readonly lines?: readonly TextCompositionLineSizePolicy[];
  readonly note?: string;
};
export type ResolvedTextCompositionSize = ReturnType<typeof parseTextCompositionAddress>;
export const TEXT_COMPOSITION_SIZE_VALUES: readonly TextCompositionSize[];
export function textCompositionSlotIds(slots: ResolvedTextCompositionSize["slots"]): string[];
export function resolveTextCompositionSize(binding: TextCompositionSizeBinding, size: TextCompositionSize): ResolvedTextCompositionSize;
export function resolveTextCompositionSizeValues(binding: TextCompositionSizeBinding, sizes?: readonly TextCompositionSize[]): Record<string, string>;
export function resolveSizeRelationCompositions(sizeRelations?: {
  compositions?: Readonly<Record<string, TextCompositionSizeBinding>>;
}, sizes?: readonly TextCompositionSize[]): Record<string, Record<string, string>>;
