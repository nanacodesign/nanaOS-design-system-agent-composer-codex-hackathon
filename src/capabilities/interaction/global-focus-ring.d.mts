export interface GlobalFocusRingOptions {
  /** Called once for a new keyboard-focused target, never for layout refreshes. Own sound preferences here. */
  onFocus?: (target: Element) => void;
  /** Limit a mounted region to eligible controls. Omit to follow all visible keyboard focus. */
  filter?: (target: Element) => boolean;
  /** Additional product motion preference; system and nanaOS reduced motion always win. */
  motion?: () => boolean;
}

/**
 * Follow keyboard focus in a document or region. The returned cleanup function
 * releases this mount; the last release removes all listeners and decoration.
 * Requires nanaOS CSS. Mounting restores focus decoration without onFocus.
 */
export function mountGlobalFocusRing(root: Document | Element, options?: GlobalFocusRingOptions): () => void;
