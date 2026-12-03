export type SelectionListSize = "14" | "16" | "18";
export type SelectionListAttributes = Record<string, string | number | boolean | null | undefined>;
export type SelectionListAppearance = "neutral" | "brand";
export type SelectionListSurface = "outlined" | "elevated" | "transparent";
export type SelectionListBorderRadius = "0" | "8" | "16" | "24" | "32";
/** The exact Scroll Area max-block literals; none shows every row at full content height. */
export type SelectionListMaxBlock = "240" | "320" | "400" | "480" | "600" | "none";
/** Frame width: full fills the parent, content fits the widest row between 240 and 480, numbers are fixed layout widths clamped to the parent. */
export type SelectionListWidth = "full" | "content" | "240" | "320" | "400" | "480";
/** Title anatomy: tag nests one public label-only Tag (filled, dim1, rectangle, list size) in the title band; text keeps direct dim1 text. */
export type SelectionListTitleKind = "tag" | "text";
/** How a row's copy line ends: none wraps it, ellipsis keeps it to one line and cuts it with an ellipsis, fade keeps it to one line and fades out the end of a line that runs past the row. */
export type SelectionListTruncate = "none" | "ellipsis" | "fade";

/** Selection-panel presentation; rows retain the canonical Radio List style. */
export interface SelectionListPresentation {
  appearance?: SelectionListAppearance;
  /** Outer panel surface only. Radio List and Button list rows remain borderless. */
  surface?: SelectionListSurface;
  size?: SelectionListSize;
  borderRadius?: SelectionListBorderRadius;
  /** Defaults to none. fade needs the n-selection-list element, which marks the lines that run past the row; a panel mounted alone clips them. */
  truncate?: SelectionListTruncate;
  /** Show authored leading icons. Defaults to true. */
  startIcon?: boolean;
  /** Show authored trailing icons. The Radio selected check is independent. */
  endIcon?: boolean;
}

/** Frame-only presentation. Rows always fill the frame; helpers never forward these. */
export interface SelectionListFramePresentation extends SelectionListPresentation {
  /** Frame width only (data-selection-list-width). Inside a Popover, the Popover sets the width. Defaults to full. */
  width?: SelectionListWidth;
  /** Titles inside a scroll segment stay at its top while their rows pass under them; the next title pushes them away. Needs a numeric maxBlock. Defaults to true. */
  stickyTitles?: boolean;
  /** Title anatomy inside the unchanged title band. tag titles stay on one line, so keep them to short category names. Defaults to tag. */
  titleKind?: SelectionListTitleKind;
}

export declare const SELECTION_LIST_DIVIDER_DEFAULT: true;
export declare const SELECTION_LIST_DEFAULTS: Readonly<Required<SelectionListFramePresentation>>;
export declare function normalizeSelectionListPresentation(options?: SelectionListFramePresentation): Required<SelectionListFramePresentation>;

export interface SelectionListItem {
  value?: string;
  label: string;
  description?: string;
  icon?: string;
  endIcon?: string;
  disabled?: boolean;
  attributes?: SelectionListAttributes;
  /** Optional trusted Mustache feature identifier for option or action rows. */
  when?: string;
}

export interface SelectionListSlotBase {
  /**
   * Optional product-authored visible title in a band at the list's body size: a dim1 Tag by default, or direct dim1 text with titleKind text.
   * A non-empty string makes the group titled; it is the accessible name when label is omitted.
   */
  title?: string;
  /** Hooks on the dynamic content container of a selection slot. */
  bodyAttributes?: SelectionListAttributes;
  /** Section hooks. data-selection-list-after-body continues the body, so no Divider precedes that slot. */
  attributes?: SelectionListAttributes;
  /** Trusted Mustache feature identifier for authored templates. */
  when?: string;
}

export interface SelectionListSearchSlot extends SelectionListSlotBase {
  type: "search";
  label?: string;
  placeholder?: string;
  value?: string;
  shape?: "rectangle" | "round";
  border?: boolean;
  expandable?: boolean;
}

export interface SelectionListGroupSelectionSlot extends SelectionListSlotBase {
  type: "group-selection";
  /** Accessible group name: label, then title, then "Options". Include a visible title's text. */
  label?: string;
  items?: SelectionListItem[];
  value?: string;
  name?: string;
  /** Trusted authored content, replacing the item renderer. */
  body?: string;
  /** Hooks forwarded to the public Radio Group. */
  groupAttributes?: SelectionListAttributes;
}

export interface SelectionListSingleSelectionSlot extends SelectionListSlotBase {
  type: "single-selection";
  /** Accessible command group name: label, then title, then "Actions". Include a visible title's text. */
  label?: string;
  item?: SelectionListItem;
  items?: SelectionListItem[];
  /** Trusted authored content, replacing the command renderer. */
  body?: string;
  listAttributes?: SelectionListAttributes;
}

export type SelectionListSlot = SelectionListSearchSlot | SelectionListGroupSelectionSlot | SelectionListSingleSelectionSlot;

export interface SelectionListRenderOptions extends SelectionListFramePresentation {
  /** Any number of ordered Search, Group Selection, and Single Selection slots. */
  slots?: SelectionListSlot[];
  /** Include a solid Divider at every boundary between present sections, group to group included. Defaults to true. */
  divider?: boolean;
  edgeFade?: boolean;
  /** Cap for each scrolling group region; Search and fixed footers stay outside it. Defaults to "240". */
  maxBlock?: SelectionListMaxBlock;
  className?: string;
  attributes?: SelectionListAttributes;
  scrollAttributes?: SelectionListAttributes;
}

export interface SelectionListOptionsOptions extends SelectionListPresentation {
  label?: string;
  value?: string;
  name?: string;
  attributes?: SelectionListAttributes;
}

export interface SelectionListActionsOptions extends SelectionListPresentation {
  label?: string;
  attributes?: SelectionListAttributes;
  /** Product-owned text composition; defaults to inline. */
  descriptionLayout?: "stacked" | "inline";
}

/** Render a selection panel; use surface=transparent within an already framed Popover. */
export declare function renderSelectionList(options?: SelectionListRenderOptions): string;
/** Title band markup; size follows the list size and accepts the "{{size}}" template. kind defaults to tag, one public label-only Tag at that size. An omitted size bakes none: the title and its Tag read the list's size context. */
export declare function renderSelectionListHeading(label: string, size?: SelectionListSize | "{{size}}", options?: { kind?: SelectionListTitleKind }): string;
/** One row's inline copy, label then dim3 description, for a host that draws its own rows. */
export declare function renderSelectionListCopy(item: Pick<SelectionListItem, "label" | "description">, size?: SelectionListSize | "{{size}}"): string;
export declare function renderSelectionListOptions(items?: SelectionListItem[], options?: SelectionListOptionsOptions): string;
export declare function renderSelectionListActions(items?: SelectionListItem[], options?: SelectionListActionsOptions): string;
/** Register public children/frame, inherit presentation and enforce selection-row invariants, mount Search; return an idempotent disposer. */
export declare function mountSelectionList(root: Element | null | undefined): () => void;
