export interface CarouselController {
  /** Navigate to a one-based slide page. Values outside the slide range are bounded. */
  goTo(page: number): void;
  previous(): void;
  next(): void;
  /** Remove the scroll and navigation listeners. Safe to call more than once. */
  destroy(): void;
}

export type CarouselNavigation = "pagination" | "tabs";

/** Show only the active slide or include visual previews of its adjacent slides. */
export type CarouselSlideView = "single" | "peek";

/** Keep the 480px Tabs lane, or give a single-view Tabs slide the container's full inline size (data-slide-size). */
export type CarouselSlideSize = "fixed" | "fill";

export interface CarouselOptions {
  /** Show previous/next buttons. When omitted, use the root's data-arrows presence. */
  arrows?: boolean;
}

/**
 * Connect authored slides to the public navigation selected by the root's
 * data-navigation attribute. Omitted data-navigation keeps Pagination mode;
 * data-slide-view selects the slide presentation and defaults to peek;
 * data-slide-size='fill' lets a single-view Tabs slide fill the container.
 * options.arrows enables or disables previous/next buttons at the container edges. When omitted,
 * use the root's data-arrows presence (default false). Remount to change this option.
 */
export declare function mountCarousel(
  root: HTMLElement | null | undefined,
  options?: CarouselOptions,
): CarouselController;
