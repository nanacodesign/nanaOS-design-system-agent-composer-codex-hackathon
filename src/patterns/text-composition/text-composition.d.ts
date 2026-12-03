import type {
  TextCompositionGap,
  TextCompositionForeground,
  TextCompositionTypographyRole,
  TextCompositionComponentRole,
  TextCompositionAddress,
  TextCompositionAddressInput,
  TextCompositionScale,
  TextCompositionSpacing,
  TextCompositionLineSettings,
  TextCompositionElement,
  TextCompositionAddressSlot,
} from "../../foundations/semantics/typography/text-composition/address.mjs";

export type {
  TextCompositionGap,
  TextCompositionForeground,
  TextCompositionTypographyRole,
  TextCompositionComponentRole,
  TextCompositionAddress,
  TextCompositionAddressInput,
  TextCompositionScale,
  TextCompositionSpacing,
  TextCompositionLineSettings,
  TextCompositionElement,
  TextCompositionAddressSlot,
} from "../../foundations/semantics/typography/text-composition/address.mjs";

export {
  TEXT_COMPOSITION_SPACING_VALUES,
  TEXT_COMPOSITION_SCALE_VALUES,
  TEXT_COMPOSITION_GAP_VALUES,
  TEXT_COMPOSITION_FOREGROUND_VALUES,
  TEXT_COMPOSITION_TYPOGRAPHY_ROLES,
  TEXT_COMPOSITION_COMPONENT_ROLES,
  TEXT_COMPOSITION_ADDRESS_PATTERN,
  parseTextCompositionAddress,
  deriveTextCompositionAddress,
  formatTextCompositionAddress,
} from "../../foundations/semantics/typography/text-composition/address.mjs";

export type TextCompositionCategory =
  | "display"
  | "heading"
  | "title"
  | "label"
  | "body"
  | "mono"
  | "mixed";

export type TextCompositionRenderElement =
  | TextCompositionElement
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "p";
export type TextCompositionRenderFormat = "stack" | "prose";
export type TextCompositionProseBlockName = "h2" | "h3" | "h4" | "p" | "ol" | "ul" | "li";
export type TextCompositionProseInlineName = "a" | "strong" | "em" | "code" | "sup";
export type TextCompositionProseSpacing =
  | "0" | "1" | "2" | "4" | "6" | "8" | "10" | "12" | "14" | "16"
  | "20" | "24" | "32" | "36" | "40" | "44" | "48" | "56" | "60"
  | "64" | "72" | "80" | "96" | "160" | "200" | "320" | "400";

export type TextCompositionProseTypography = {
  role: TextCompositionTypographyRole;
  size: string;
  utility?: string;
};

export type TextCompositionProseMargin = {
  blockStart: TextCompositionProseSpacing;
  blockEnd: TextCompositionProseSpacing;
  tokens?: {
    blockStart: string;
    blockEnd: string;
  };
};

export type TextCompositionProseBlock = {
  typography: TextCompositionProseTypography;
  foreground: TextCompositionForeground;
  margin: TextCompositionProseMargin;
  listStyleType?: "decimal" | "disc";
};

export type TextCompositionProseBlocks = Readonly<Record<TextCompositionProseBlockName, TextCompositionProseBlock>>;

export type TextCompositionProseInline = {
  a: {
    foreground: "action-link";
    hoverForeground: "action-link-hover";
    textDecoration: "underline";
    textDecorationThickness: "0.08em";
    textUnderlineOffset: "0.18em";
    textDecorationSkipInk: "none";
    motion: "enter-150";
  };
  strong: { fontWeight: "600" };
  em: { fontStyle: "italic" };
  code: { typography: TextCompositionProseTypography };
  sup: { typography: TextCompositionProseTypography; foreground: "dim1" };
};

export type TextCompositionProseOverrideBlock = {
  typography?: TextCompositionProseTypography;
  margin?: TextCompositionProseMargin;
};

export type TextCompositionProseResponsiveOverride = {
  breakpoint: "600" | "1200";
  blocks: Readonly<{
    h2: TextCompositionProseOverrideBlock;
    h3: TextCompositionProseOverrideBlock;
    h4: TextCompositionProseOverrideBlock;
  }>;
};

export type TextCompositionProseBoundaryOwner =
  | "content-layout" | "text-composition" | "typography" | "native-html"
  | "media" | "diagram" | "table" | "callout" | "card-grid" | "quote" | "code";

export type TextCompositionProseComponentBoundary = Readonly<{
  measure: TextCompositionProseBoundaryOwner;
  residual: TextCompositionProseBoundaryOwner;
  flow: TextCompositionProseBoundaryOwner;
  typography: TextCompositionProseBoundaryOwner;
  footnote: TextCompositionProseBoundaryOwner;
  list: TextCompositionProseBoundaryOwner;
  link: TextCompositionProseBoundaryOwner;
  media: TextCompositionProseBoundaryOwner;
  diagram: TextCompositionProseBoundaryOwner;
  table: TextCompositionProseBoundaryOwner;
  callout: TextCompositionProseBoundaryOwner;
  cardGrid: TextCompositionProseBoundaryOwner;
  quote: TextCompositionProseBoundaryOwner;
  code: TextCompositionProseBoundaryOwner;
}>;

export type TextCompositionProseViewport = {
  source: string;
  viewportPx: number;
  body: { xPx: number; widthPx: number };
  reading: { xPx: number; widthPx: number };
  residualPx: number;
  pageWrapper?: { xPx: number; widthPx: number; paddingInlinePx: number };
  firstFigure?: { xPx: number; widthPx: number };
};

export type TextCompositionProseEvidence = Readonly<{
  measuredOn: string;
  sources: readonly { id: string; url: string }[];
  referenceMeasurePx: number;
  body: { fontSizePx: number; lineHeight: string; lineHeightPx: number };
  viewports: readonly TextCompositionProseViewport[];
  headingResponsive: {
    breakpointPx: number;
    compact: Readonly<Record<"h2FontSizePx" | "h3FontSizePx" | "h4FontSizePx" | "h2LineHeightPx" | "h3LineHeightPx" | "h4LineHeightPx", number>>;
    wide: Readonly<Record<"h2FontSizePx" | "h3FontSizePx" | "h4FontSizePx" | "h2LineHeightPx" | "h3LineHeightPx" | "h4LineHeightPx", number>>;
  };
  rhythm: {
    headings: Readonly<Record<"h2" | "h3" | "h4", { marginBlockStartPx: number; marginBlockEndPx: number }>>;
    postText: { firstMarginBlockStartPx: number; marginBlockEndPx: number; adjacentMarginBlockStartPx: number; marginsCollapse: boolean };
    list: { marginBlockStartPx: number; marginBlockEndPx: number; itemMarginBlockEndPx: number; indent: string; markerInheritsBody: boolean };
    link: { foreground: string; hoverForeground: string; underline: boolean; thickness: string; offset: string; skipInk: string; transition: string };
    sup: { fontSizePx: number; lineHeightPx: number; trackingPx: number; foreground: string; decoration: string };
  };
  observations: {
    summary: string;
    footnote: string;
    componentOwned: string;
  };
}>;

export type TextCompositionProseProfile = Readonly<{
  kind: "reading-flow";
  layoutSlot: "prose";
  edgeMargins: "trim";
  postText: {
    elements: readonly ["p", "ol", "ul"];
    adjacentMarginBlockStart: TextCompositionProseSpacing;
    token?: string;
  };
  blocks: TextCompositionProseBlocks;
  inline: TextCompositionProseInline;
  responsive: Readonly<{
    compact: TextCompositionProseResponsiveOverride;
    wide: TextCompositionProseResponsiveOverride;
  }>;
  componentBoundary: TextCompositionProseComponentBoundary;
  evidence: TextCompositionProseEvidence;
}>;

export type TextCompositionTypographySlot = {
  id: string;
  /** Zero-based visual line. Omit to place this slot on a new line. */
  line?: number;
  kind: "typography";
  role: TextCompositionTypographyRole;
  foreground?: TextCompositionForeground;
  element?: TextCompositionElement;
  contentKey: string;
  utility?: string;
} & ({ size: string; scale?: never } | { role: "display"; scale: TextCompositionScale; size?: never });

export type TextCompositionTagProps = {
  count?: string;
  surface?: "filled" | "outlined";
  emphasis?: "base" | "dim1" | "dim2" | "dim3";
  shape?: "round" | "rectangle";
  size?: string;
  startIcon?: string;
  endIcon?: string;
};

export type TextCompositionAdjacentTypographyProps = {
  textRole?: TextCompositionTypographyRole;
  textSize?: string;
  textForeground?: TextCompositionForeground;
};

export type TextCompositionAvatarProps = TextCompositionAdjacentTypographyProps & {
  src?: string;
  fallback?: string;
  alt?: string;
  size?: string;
};

export type TextCompositionIconProps = TextCompositionAdjacentTypographyProps & {
  icon?: string;
  size?: string;
  fill?: boolean;
  decorative?: boolean;
  label?: string;
};

export type TextCompositionButtonProps = {
  as?: "button" | "a";
  type?: "button" | "submit" | "reset";
  href?: string;
  surface?: "filled" | "outlined" | "transparent" | "link";
  shape?: "rectangle" | "round";
  size?: "14" | "16" | "18";
  slots?: string;
  /** Authored copy supplies the default slot label and takes precedence. */
  label?: string;
  icon?: string;
  startIcon?: string;
  endIcon?: string;
  destructive?: boolean;
  disabled?: boolean;
};

export type TextCompositionCheckboxProps = {
  appearance?: "neutral" | "brand";
  size?: "14" | "16" | "18";
  name?: string;
  value?: string;
  required?: boolean;
  checked?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  /** The slot copy supplies the label when this override is empty or omitted. */
  label?: string;
  description?: string;
  /** Semantic ink for the normal option label; disabled and invalid states keep their own ink. */
  textForeground?: TextCompositionForeground;
};

export type TextCompositionComponentProps =
  | TextCompositionTagProps
  | TextCompositionAvatarProps
  | TextCompositionIconProps
  | TextCompositionButtonProps
  | TextCompositionCheckboxProps;

export type TextCompositionComponentSlot = {
  id: string;
  /** Zero-based visual line. Omit to place this slot on a new line. */
  line?: number;
  kind: "component";
  role: TextCompositionComponentRole;
  size: string;
  contentKey: string;
  props?: TextCompositionComponentProps;
  groupGap?: TextCompositionSpacing;
  component?: TextCompositionComponentRole;
};

export type TextCompositionSlot = TextCompositionTypographySlot | TextCompositionComponentSlot;

type TextCompositionRecordBase = {
  lines?: readonly TextCompositionLineSettings[];
  id: TextCompositionAddress;
  name: string;
  category?: TextCompositionCategory;
  purpose?: readonly string[];
  gap: TextCompositionGap | string;
  slots: readonly TextCompositionSlot[];
  copy: Readonly<Record<string, string>>;
  keywords?: readonly string[];
};

export type TextCompositionRecord = TextCompositionRecordBase & {
  prose?: TextCompositionProseProfile;
};

export type TextCompositionMetadata = {
  id: string;
  category: TextCompositionCategory;
  gap: {
    value: TextCompositionGap;
    token: string;
  };
  utilities: readonly string[];
  foregrounds: readonly string[];
  tokens: {
    gap: string;
    foregrounds: readonly string[];
  };
  slotSignature: string;
  public: {
    rootClass: "typography-composition";
    gapAttribute: "data-gap";
    idAttribute: "data-composition-id";
    roleAttribute: "data-composition-role";
    slotAttribute: "data-composition-slot";
    foregroundAttribute: "data-composition-foreground";
    formatAttribute: "data-composition-format";
  };
};

export type TextCompositionRenderOptions = {
  format?: TextCompositionRenderFormat;
  copy?: Readonly<Record<string, string>>;
  /** Per-consumer semantic tag overrides, keyed by typography slot id. */
  elements?: Readonly<Record<string, TextCompositionRenderElement>>;
  /** Per-consumer stable HTML ids, keyed by typography slot id. */
  ids?: Readonly<Record<string, string>>;
  /** Remove optional slots, then recalculate first visible row spacing. */
  hiddenSlots?: readonly string[];
};

export type TextCompositionRenderResult = {
  id: string;
  format: TextCompositionRenderFormat;
  metadata: TextCompositionMetadata;
  html: string;
};

export type TextCompositionOutput = {
  id: string;
  metadata: TextCompositionMetadata;
  html: string;
  prompt: string;
};

export declare function createTextCompositionRecordFromAddress(
  address: TextCompositionAddressInput,
  options?: {
    name?: string;
    description?: string;
    category?: TextCompositionCategory;
    purpose?: readonly string[];
    copy?: Readonly<Record<string, string>>;
    keywords?: readonly string[];
  },
): TextCompositionRecord;

export declare function normalizeTextComposition(
  record: TextCompositionRecord | TextCompositionAddressInput,
): Readonly<TextCompositionRecord & { metadata: TextCompositionMetadata }>;

export declare function getTextCompositionMetadata(
  record: TextCompositionRecord | TextCompositionAddressInput,
): TextCompositionMetadata;

export declare function escapeHtml(value: unknown): string;

export declare function renderTextComposition(
  record: TextCompositionRecord | TextCompositionAddressInput,
  options?: TextCompositionRenderOptions,
): TextCompositionRenderResult;

export declare function renderTextCompositionMarkup(
  record: TextCompositionRecord | TextCompositionAddressInput,
  options?: TextCompositionRenderOptions,
): string;

export declare function renderTextCompositionPrompt(
  record: TextCompositionRecord | TextCompositionAddressInput,
  options?: Pick<TextCompositionRenderOptions, "copy" | "format" | "hiddenSlots">,
): string;

export declare function createTextCompositionOutput(
  record: TextCompositionRecord | TextCompositionAddressInput,
  options?: TextCompositionRenderOptions,
): TextCompositionOutput;
