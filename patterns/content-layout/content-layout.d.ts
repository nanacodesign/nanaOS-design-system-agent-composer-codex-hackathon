import type {
  ContentBlockHeadingSize,
  ContentBlockMarkupKind,
  ContentBlockSize,
  ContentBlockTextKind,
} from "../content-blocks/content-blocks.d.ts";

export type ContentLayoutLane = "600" | "720" | "800" | "1000" | "1200" | "1600" | "2000" | "full";
export type ContentLayoutTextSize = ContentBlockSize;
export type ContentLayoutTextKind = ContentBlockTextKind;
export type ContentLayoutBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32";
/** `text-composition` places an address-backed Text Composition as an opaque child. */
export type ContentLayoutMarkupKind = ContentBlockMarkupKind | "header" | "text-composition";
export type ContentLayoutLeafBlockKind = ContentLayoutMarkupKind | ContentLayoutTextKind;
export type ContentLayoutBlockKind = ContentLayoutLeafBlockKind | "section" | "columns";
export type ContentLayoutTextSlot = "prose";

export interface ContentLayoutConfig {
  /** System neutral by default; brand opts into the active Brand palette. */
  appearance?: "neutral" | "brand";
  /** Body typography size. */
  size?: ContentLayoutTextSize;
  lane?: ContentLayoutLane;
  /**
   * The composition's one corner radius. No default: when given, Media, Card,
   * Callout, Table and Diagram inside paint it in place of their own radius
   * (--border-radius-context); when omitted, each block keeps its own.
   */
  borderRadius?: ContentLayoutBorderRadius;
}

export interface ContentLayoutBlockAttributes {
  [name: string]: string | boolean | null | undefined;
}

export type ContentLayoutSectionAttributes = ContentLayoutBlockAttributes & (
  | { "aria-labelledby": string; "aria-label"?: string }
  | { "aria-label": string; "aria-labelledby"?: string }
);

export interface ContentLayoutMarkupBlock {
  kind: ContentLayoutMarkupKind;
  lane?: ContentLayoutLane;
  /** text-composition only: prose gives a composition rendered with format prose the layout's article typography and margins. */
  slot?: ContentLayoutTextSlot;
  /** Existing public component markup; for diagram, pass the complete public n-diagram markup. */
  markup: string;
  /** Pattern-owned wrapper attributes; Content Layout's hooks win on collision. */
  attributes?: ContentLayoutBlockAttributes;
}

export interface ContentLayoutTextBlock {
  kind: ContentLayoutTextKind;
  /** Visual typography and spacing, independent of semantic heading rank. */
  headingSize?: ContentBlockHeadingSize;
  text: string;
  lane?: ContentLayoutLane;
  attributes?: ContentLayoutBlockAttributes;
}
export type ContentLayoutLeafBlock = ContentLayoutMarkupBlock | ContentLayoutTextBlock;

export interface ContentLayoutSection {
  kind: "section";
  /** Stable section id used by headings, links, and in-page navigation. */
  id: string;
  /** Opaque section intro markup; prefer native semantic headings and body text. */
  introMarkup?: string;
  /** Leaf blocks and columns blocks; nested sections are intentionally invalid. */
  blocks: readonly (ContentLayoutLeafBlock | ContentLayoutColumns)[];
  /** Must include a non-empty aria-labelledby or aria-label accessible name. */
  attributes: ContentLayoutSectionAttributes;
}

export interface ContentLayoutColumn {
  /** This column's share of the width: a positive number, 1 when omitted. Only proportions matter (2 and 1, or 66 and 34). */
  share?: number;
  /** Leaf blocks only; a column never holds a section or another columns block. */
  blocks: readonly ContentLayoutLeafBlock[];
}

/** Two or three columns side by side; a layout 600px or narrower stacks them in source order. */
export interface ContentLayoutColumns {
  kind: "columns";
  columns: readonly [ContentLayoutColumn, ContentLayoutColumn] | readonly [ContentLayoutColumn, ContentLayoutColumn, ContentLayoutColumn];
  /** The width of the whole block; columns divide it. */
  lane?: ContentLayoutLane;
  /** start (default) keeps every column at the top; center puts a shorter column at the middle of a taller one. */
  alignItems?: "start" | "center";
  attributes?: ContentLayoutBlockAttributes;
}

export type ContentLayoutBlock = ContentLayoutLeafBlock | ContentLayoutSection | ContentLayoutColumns;

/** Text context for a standalone leaf/section; whole layouts supply their config size. */
export interface ContentLayoutRenderContext {
  size?: ContentLayoutTextSize;
}

export interface RenderContentLayoutOptions {
  config?: ContentLayoutConfig;
  blocks?: readonly ContentLayoutBlock[];
  attributes?: ContentLayoutBlockAttributes;
  /**
   * Wrap the root in its `n-content-layout` host (default). The host carries
   * the requested size and the width container; an element that
   * already is the host passes `false` to render the inner root alone.
   */
  host?: boolean;
}

/** The text size a config requested, or undefined when it follows the context. */
export declare function requestedContentLayoutSize(config?: ContentLayoutConfig): ContentLayoutTextSize | undefined;

export declare const CONTENT_LAYOUT_LANES: readonly ContentLayoutLane[];
export declare const CONTENT_LAYOUT_TEXT_SIZES: readonly ContentLayoutTextSize[];
export declare const CONTENT_LAYOUT_TEXT_KINDS: readonly ContentLayoutTextKind[];
export declare const CONTENT_LAYOUT_RADII: readonly ContentLayoutBorderRadius[];
export declare const CONTENT_LAYOUT_BLOCK_KINDS: readonly ContentLayoutBlockKind[];
export declare const CONTENT_LAYOUT_LEAF_BLOCK_KINDS: readonly ContentLayoutLeafBlockKind[];
export declare const CONTENT_LAYOUT_TEXT_SLOTS: readonly ContentLayoutTextSlot[];

export declare function normalizeContentLayoutConfig(
  config?: ContentLayoutConfig,
): Readonly<{
  appearance: "neutral" | "brand";
  size: ContentLayoutTextSize;
  lane: ContentLayoutLane;
  /** Undefined when the config gave none (or gave a value outside CONTENT_LAYOUT_RADII). */
  borderRadius: ContentLayoutBorderRadius | undefined;
}>;

type NormalizedLeaf<T> = T extends ContentLayoutLeafBlock
  ? Readonly<Omit<T, "lane" | "attributes"> & {
      lane?: ContentLayoutLane;
      attributes: Readonly<ContentLayoutBlockAttributes>;
    }>
  : never;
export type NormalizedContentLayoutLeafBlock = NormalizedLeaf<ContentLayoutLeafBlock>;

export type NormalizedContentLayoutSection = Readonly<
  Omit<ContentLayoutSection, "introMarkup" | "blocks" | "attributes"> & {
    introMarkup: string;
    blocks: readonly (NormalizedContentLayoutLeafBlock | NormalizedContentLayoutColumns)[];
    attributes: Readonly<ContentLayoutSectionAttributes>;
  }
>;

export type NormalizedContentLayoutColumns = Readonly<{
  kind: "columns";
  alignItems: "start" | "center";
  lane?: ContentLayoutLane;
  columns: readonly Readonly<{ share: number; blocks: readonly NormalizedContentLayoutLeafBlock[] }>[];
  attributes: Readonly<ContentLayoutBlockAttributes>;
}>;

export declare const CONTENT_LAYOUT_COLUMN_COUNTS: readonly [2, 3];
export declare const CONTENT_LAYOUT_COLUMN_ALIGNMENTS: readonly ["start", "center"];

export declare function normalizeContentLayoutColumns(
  block: ContentLayoutColumns,
  index?: number,
): NormalizedContentLayoutColumns;

export declare function renderContentLayoutColumns(
  block: ContentLayoutColumns,
  index?: number,
  context?: ContentLayoutRenderContext,
): string;

export declare function normalizeContentLayoutLeafBlock(
  block: ContentLayoutLeafBlock,
  index?: number,
): NormalizedContentLayoutLeafBlock;

export declare function renderContentLayoutLeafBlock(
  block: ContentLayoutLeafBlock,
  index?: number,
  context?: ContentLayoutRenderContext,
): string;

export declare function normalizeContentLayoutSection(
  section: ContentLayoutSection,
  index?: number,
): NormalizedContentLayoutSection;

export declare function renderContentLayoutSection(
  section: ContentLayoutSection,
  index?: number,
  context?: ContentLayoutRenderContext,
): string;

export declare function normalizeContentLayoutBlock(
  block: ContentLayoutLeafBlock,
  index?: number,
): NormalizedContentLayoutLeafBlock;
export declare function normalizeContentLayoutBlock(
  block: ContentLayoutSection,
  index?: number,
): NormalizedContentLayoutSection;
export declare function normalizeContentLayoutBlock(
  block: ContentLayoutColumns,
  index?: number,
): NormalizedContentLayoutColumns;
export declare function normalizeContentLayoutBlock(
  block: ContentLayoutBlock,
  index?: number,
): NormalizedContentLayoutLeafBlock | NormalizedContentLayoutSection | NormalizedContentLayoutColumns;

export declare function renderContentLayoutBlock(
  block: ContentLayoutBlock,
  index?: number,
  context?: ContentLayoutRenderContext,
): string;

export declare function renderContentLayout(
  options?: RenderContentLayoutOptions,
): string;

export declare function getContentLayoutMetadata(): Readonly<{
  /** borderRadius has no default, so it is not listed here. */
  defaults: Readonly<{
    appearance: "neutral" | "brand";
    size: ContentLayoutTextSize;
    lane: ContentLayoutLane;
  }>;
  textSizes: readonly ContentLayoutTextSize[];
  lanes: readonly ContentLayoutLane[];
  textKinds: readonly ContentLayoutTextKind[];
  borderRadii: readonly ContentLayoutBorderRadius[];
  appearances: readonly ("neutral" | "brand")[];
  blockKinds: readonly ContentLayoutBlockKind[];
  columnCounts: readonly [2, 3];
  columnAlignments: readonly ["start", "center"];
  leafBlockKinds: readonly ContentLayoutLeafBlockKind[];
  textSlots: readonly ContentLayoutTextSlot[];
  public: Readonly<{
    rootClass: "content-layout";
    appearanceAttribute: "data-appearance";
    textSizeAttribute: "data-size";
    laneAttribute: "data-lane";
    borderRadiusAttribute: "data-border-radius";
    blockAttribute: "data-content-layout-block";
    sectionAttribute: "data-content-layout-section";
    columnsAttribute: "data-content-layout-columns";
    columnsClass: "content-layout__columns";
    columnClass: "content-layout__column";
    columnShareProperty: "--content-layout-column-share";
    kindAttribute: "data-content-kind";
    slotAttribute: "data-content-layout-slot";
    proseClass: "content-layout__block--prose";
  }>;
}>;
