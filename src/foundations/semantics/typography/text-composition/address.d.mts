export type TextCompositionGap = "4" | "6" | "8" | "10" | "12" | "14" | "16" | "20" | "24" | "28" | "32" | "40" | "fluid-24-40";
export type TextCompositionForeground = "default" | "dim1" | "dim2" | "dim3" | "dim4" | "dim5" | "inverse";
export type TextCompositionTypographyRole =
  | "display"
  | "headline"
  | "title"
  | "body"
  | "label"
  | "mono";
export type TextCompositionComponentRole = "tag" | "avatar" | "icon" | "button" | "checkbox";
export type TextCompositionAddress = `g${TextCompositionGap}/${string}:${string}`;
/** Canonical one-line or semicolon-delimited human-readable address input. */
export type TextCompositionAddressInput = string;
export type TextCompositionScale = "fluid-28-64";
export type TextCompositionSpacing = Exclude<TextCompositionGap, "fluid-24-40"> | "0" | "2" | "6";
export type TextCompositionLineSettings = {
  gapBefore?: TextCompositionSpacing;
  inlineGap?: TextCompositionSpacing;
  wrapGap?: TextCompositionSpacing;
};
export type TextCompositionElement = "strong" | "span";

export type TextCompositionAddressAxes =
  ({ size: string; scale?: never } | { size?: never; scale: TextCompositionScale }) & {
    groupGap?: TextCompositionSpacing;
  };

export declare const TEXT_COMPOSITION_SPACING_VALUES: readonly TextCompositionSpacing[];
export declare const TEXT_COMPOSITION_SCALE_VALUES: readonly TextCompositionScale[];
export declare const TEXT_COMPOSITION_GAP_VALUES: readonly TextCompositionGap[];
export declare const TEXT_COMPOSITION_FOREGROUND_VALUES: readonly TextCompositionForeground[];
export declare const TEXT_COMPOSITION_TYPOGRAPHY_ROLES: Readonly<Record<
  TextCompositionTypographyRole,
  { readonly sizes: readonly string[]; readonly defaultElement: TextCompositionElement }
>>;
export declare const TEXT_COMPOSITION_COMPONENT_ROLES: Readonly<Record<
  TextCompositionComponentRole,
  { readonly sizes: readonly string[]; readonly component: TextCompositionComponentRole }
>>;
export declare const TEXT_COMPOSITION_ADDRESS_PATTERN: RegExp;

export type TextCompositionAddressSlot = {
  role: string;
  foreground: TextCompositionForeground;
  line: number;
  index: number;
  groupGap?: TextCompositionSpacing;
} & ({ size: string; scale?: never } | { size?: never; scale: TextCompositionScale });

export declare function parseTextCompositionAddress(address: TextCompositionAddressInput): Readonly<{
  id: TextCompositionAddress;
  gap: string;
  lineSettings?: readonly TextCompositionLineSettings[];
  lines: readonly (readonly TextCompositionAddressSlot[])[];
  slots: readonly TextCompositionAddressSlot[];
}>;

export declare function deriveTextCompositionAddress(input: {
  gap: string;
  lines?: readonly TextCompositionLineSettings[];
  slots: readonly ({
    role: string;
    foreground?: TextCompositionForeground;
    line?: number;
    groupGap?: TextCompositionSpacing;
  } & ({ size: string; scale?: never } | { size?: never; scale: TextCompositionScale }))[];
}): TextCompositionAddress;

export declare function formatTextCompositionAddress(address: TextCompositionAddressInput): string;

/** Shared address-axis validation used by the pattern record normalizer. */
export declare function normalizeTextCompositionAddressAxes(
  slot: { role: string; size?: string; scale?: string; groupGap?: string },
  index: number,
): TextCompositionAddressAxes;

/** Canonicalize line settings without introducing renderer dependencies. */
export declare function normalizeTextCompositionLineSettings(
  settings: readonly TextCompositionLineSettings[] | undefined,
  lineCount: number,
  gap: string,
): readonly Readonly<TextCompositionLineSettings>[];

/** Resolve a slot's visual line while preserving contiguous line order. */
export declare function resolveTextCompositionLine(
  value: number | string | undefined,
  index: number,
  previousLine: number,
): number;
