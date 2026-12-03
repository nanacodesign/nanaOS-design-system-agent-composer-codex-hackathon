export interface SearchDialogMountOptions {
  /** Defaults to the authored data-appearance value, then neutral. */
  appearance?: "neutral" | "brand";
  /**
   * A captured surface: the n-dialog.search-dialog (kind popup) or the
   * n-drawer.search-dialog (kind full-page), useful when a Dialog has already
   * portaled or a renderer mounts one surface at a time. A surface of the other
   * kind authored inside the root is found there.
   */
  dialog?: Element | null;
}

/**
 * Mount Search Dialog triggers and optional data-search-dialog-controlled results.
 * The surface follows data-kind: popup opens the Dialog, full-page the Drawer;
 * with both authored, the content moves to the surface of its kind.
 * grouped, preview, and filters are independent data attributes with
 * true/false values; data-result-slots names the row parts shown
 * (start-icon title path snippet). Authored rows supply data-result-group,
 * data-created, and data-edited. The host owns real result data and navigation.
 * The module is inert until called and returns an idempotent disposer.
 */
export declare function mountSearchDialog(
  root: ParentNode | Element | null | undefined,
  options?: SearchDialogMountOptions,
): () => void;

/**
 * Point the full-page close ([data-search-dialog-close]) at the Drawer's side
 * and put it at the end of the query row nearest that edge: arrow_back before
 * the Input for left; arrow_forward, arrow_upward or arrow_downward after it
 * for right, top or bottom. mountSearchDialog calls it whenever the
 * kind or the Drawer's side changes; a close already in place is not moved.
 */
export declare function placeSearchDialogClose(
  content: ParentNode | null | undefined,
  side: "left" | "right" | "top" | "bottom" | (string & {}),
  options?: { rtl?: boolean },
): void;
