export type LightboxTrack = {
  src: string;
  kind: "captions" | "subtitles";
  srclang: string;
  label: string;
  default?: boolean;
};

export type LightboxMediaItem = {
  /** Omit for existing image items. Video items must explicitly use video. */
  type?: "image" | "video";
  src: string;
  /** Image alternative text or the accessible name of the video player. */
  alt: string;
  caption?: string;
  /** Optional video poster URL. */
  poster?: string;
  /**
   * Intrinsic pixel size of a video, so the stage fits the player before its
   * metadata loads (a phone loads none until a gesture) and a morph lands on
   * the player's shape. Without it the decoded poster's size is used. Images
   * read their own size.
   */
  width?: number;
  height?: number;
  /** Optional WebVTT captions or subtitles for video items. */
  tracks?: readonly LightboxTrack[];
};

/**
 * Live HTML presented at a fixed logical size, such as a diagram or a board.
 * The viewer fits the rectangle to the stage and keeps the scheme the trigger
 * renders in; the element keeps its own frame.
 */
export type LightboxElementItem = {
  type: "element";
  /** Builds a fresh element each time the item is shown. Never return a node already in the document. */
  render: (document: Document) => Element;
  /** Logical width in CSS pixels. */
  width: number;
  /** Logical height in CSS pixels. */
  height: number;
  /** Accessible name of the presented element. */
  alt: string;
  caption?: string;
};

export type LightboxItem = LightboxMediaItem | LightboxElementItem;

export interface LightboxDialogElement extends HTMLElement {
  open: boolean;
  size: "320" | "480" | "600" | "fluid-60" | "fluid-80" | "fullscreen";
  /** Lightbox presents the Dialog with `transparent` and restores the authored value on destroy. */
  surface?: "outlined" | "elevated" | "transparent";
  /** Honored when Lightbox routes Escape through its closing transition. */
  dismissOnEscape?: boolean;
  /** Honored when Lightbox routes empty-space presses through its closing transition. */
  dismissOnOutsidePress?: boolean;
  updateComplete?: Promise<unknown>;
}

export type LightboxTrigger = {
  element: HTMLElement;
  itemIndex: number;
};

export type LightboxPaginationKind = "numbered" | "counter";

export type LightboxMountOptions = {
  /** Public Dialog instance that owns open state, modal behavior, and dismissal. */
  dialog: LightboxDialogElement;
  /** Images, videos and live elements in navigation order. */
  items: readonly LightboxItem[];
  /** Explicit thumbnail-to-item mapping. */
  triggers?: readonly LightboxTrigger[];
  /** Kind of the composed Pagination component. Defaults to counter. */
  paginationKind?: LightboxPaginationKind;
};

export interface LightboxController {
  open(itemIndex: number): void;
  close(): void;
  next(): void;
  previous(): void;
  destroy(): void;
}

/**
 * Mount the media viewer into an empty root inside a public n-dialog body.
 * Element items render live HTML at a fixed logical size.
 * Videos use native controls, start playing when a trigger or open() opens them,
 * stay paused when browsed to, and pause on close or navigation.
 * The returned controller is safe to destroy more than once.
 */
export declare function mountLightbox(
  root: HTMLElement | null | undefined,
  options: LightboxMountOptions,
): LightboxController;
