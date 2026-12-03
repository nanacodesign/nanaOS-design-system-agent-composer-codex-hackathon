export interface HeaderBehaviorOptions {
  /** Defaults to the authored data-appearance value, then neutral. */
  appearance?: "neutral" | "brand";
  /** Scroll source used by data-scroll="retract". Defaults to the owner window. */
  scrollTarget?: EventTarget & { scrollTop?: number };
  /** Optional position reader for virtual or non-standard scroll containers. */
  readScrollPosition?: (target: EventTarget) => number;
  /** Reflect horizontal overflow as data-header-overflow-menu for host styling. */
  trackOverflow?: boolean;
}

/**
 * Mount Header positioning, responsive Drawer, and retract-on-scroll behavior.
 * The module is inert until called and returns an idempotent disposer.
 */
export declare function mountHeaderBehavior(
  root: ParentNode | Element,
  options?: HeaderBehaviorOptions,
): () => void;
