export type ContentBlockSize = "14" | "16" | "18";
export type ContentBlockHeadingSize = "large" | "medium" | "small";
export type ContentBlockTextKind = "h1" | "h2" | "h3" | "h4" | "body" | "caption";
export type ContentBlockMarkupKind =
  | "bulleted-list"
  | "numbered-list"
  | "to-do-list"
  | "collapsible-list"
  | "illustrated-list"
  | "code"
  | "quote"
  | "callout"
  | "table"
  | "divider"
  | "image"
  | "video"
  | "gallery"
  | "carousel"
  | "card-grid"
  | "diagram"
  /** A row of actions: one Button Group with wrap, holding action or link Buttons. */
  | "button-group"
  /** A call to action that closes its section (Subscribe). */
  | "subscribe";
export type ContentBlockKind = ContentBlockTextKind | ContentBlockMarkupKind;
/** Illustrated List columns as picture : words; set on the list as data-split. */
export type ContentBlockIllustratedListSplit = "1-2" | "1-1";
/** Remaining sibling opacity percentages; omit dim-siblings to disable. */
export type ContentBlockDimSiblings = "50" | "30";
export type ContentBlockRelationship = "h1" | "h2" | "h3" | "h4" | "body" | "block" | "cta";

export interface ContentBlockText {
  kind: ContentBlockTextKind;
  /** Optional visual heading size; the native tag and semantic kind stay aligned. */
  headingSize?: ContentBlockHeadingSize;
  /** Plain text, escaped by the renderer. */
  text: string;
}
export interface ContentBlockMarkup {
  kind: ContentBlockMarkupKind;
  /** Trusted public component/pattern markup. Returned unchanged, not sanitized. */
  markup: string;
}
export type ContentBlock = ContentBlockText | ContentBlockMarkup;

export interface ContentBlockAttributes {
  [name: string]: string | boolean | null | undefined;
}
export interface RenderContentBlockOptions {
  /** Body-size relationship; invalid runtime values fall back to 16. */
  size?: ContentBlockSize;
  /** Native text only; use the rich child's own public attributes in markup. */
  attributes?: ContentBlockAttributes;
}
export interface ContentBlockDefinition {
  readonly kind: ContentBlockKind;
  readonly label: string;
  readonly content: "text" | "markup";
  readonly owner: string;
  readonly relationship: ContentBlockRelationship;
  readonly element?: "p" | "h1" | "h2" | "h3" | "h4";
}

export declare const CONTENT_BLOCK_DEFINITIONS: Readonly<Record<ContentBlockKind, Readonly<ContentBlockDefinition>>>;
export declare const CONTENT_BLOCK_KINDS: readonly ContentBlockKind[];
export declare const CONTENT_BLOCK_TEXT_KINDS: readonly ContentBlockTextKind[];
export declare const CONTENT_BLOCK_MARKUP_KINDS: readonly ContentBlockMarkupKind[];
export declare const CONTENT_BLOCK_SIZES: readonly ContentBlockSize[];
export declare const CONTENT_BLOCK_HEADING_SIZES: readonly ContentBlockHeadingSize[];
export declare const CONTENT_BLOCK_ILLUSTRATED_LIST_SPLITS: readonly ContentBlockIllustratedListSplit[];
export declare const CONTENT_BLOCK_DIM_SIBLINGS: readonly ContentBlockDimSiblings[];

/** Normalize one document block; this is not a CMS storage schema. */
export declare function normalizeContentBlock<T extends ContentBlock>(
  block: T,
  label?: string,
): Readonly<T extends ContentBlockText ? ContentBlockText : ContentBlockMarkup>;

/** Escape native text; preserve opaque rich markup and its public component API. */
export declare function renderContentBlock(
  block: ContentBlock,
  options?: RenderContentBlockOptions,
): string;
