// =============================================================================
// Positioning capability — first-frame geometry for floating overlays.
//
// Components call these helpers before exposing their `[data-open]` state so
// the first visible frame is already anchored to its trigger/control.
// =============================================================================

export type OverlayPositionStyle = {
  position?: "absolute" | "fixed";
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
  width?: string;
  inlineSize?: string;
};

export type AnchorSide = "top" | "right" | "bottom" | "left";
export type AnchorAlign = "start" | "center" | "end";
export type AnchorPlacement = `${AnchorSide}-${AnchorAlign}`;

export type AnchorPositionOptions = {
  placement?: AnchorPlacement;
  matchWidth?: boolean;
  /** The reading direction start and end follow on the top and bottom sides. Left to right by default. */
  direction?: "ltr" | "rtl";
};

export type PointPosition = {
  x: number;
  y: number;
};

/**
 * Keep anchored geometry current when content or loaded fonts reflow layout.
 *
 * `loadingdone` reports every finished font load, including one that starts
 * after this call. Never read `fonts.ready` here: outside a pending load the
 * getter recalculates style and layout synchronously, once per anchor, so a
 * page of closed Selects pays for a full recalculation each.
 */
export function observeAnchorLayout(anchor: HTMLElement, onChange: () => void): () => void {
  let released = false;
  const update = () => { if (!released && anchor.isConnected) onChange(); };
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
  observer?.observe(anchor);
  const fonts = anchor.ownerDocument.fonts;
  fonts?.addEventListener("loadingdone", update);
  return () => {
    released = true;
    observer?.disconnect();
    fonts?.removeEventListener("loadingdone", update);
  };
}

function px(value: number): string {
  return `${value}px`;
}

export function anchorPositionStyle(
  anchor: Pick<Element, "getBoundingClientRect"> | null | undefined,
  options: AnchorPositionOptions = {},
): OverlayPositionStyle {
  if (!anchor) return {};

  const { placement = "bottom-start", matchWidth = false, direction = "ltr" } = options;
  const rect = anchor.getBoundingClientRect();
  const style: OverlayPositionStyle = {};

  // The anchor point is the trigger edge for the chosen side, offset along the
  // cross axis by the align. The component's CSS `translate` then shifts the
  // box so the matching edge/corner sits on this point (see _popover.scss).
  // Sides are physical. On the top and bottom sides start and end follow the
  // reading direction: right to left, start is the anchor's right edge, its
  // leading edge (_anchored-surface.scss swaps the translate to match).
  const [side, align = "center"] = placement.split("-") as [AnchorSide, AnchorAlign];
  const crossStart = (start: number, size: number, edge: AnchorAlign = align) =>
    edge === "start" ? start : edge === "end" ? start + size : start + size / 2;

  if (side === "bottom" || side === "top") {
    const inline = direction === "rtl" && align !== "center" ? (align === "start" ? "end" : "start") : align;
    style.top = px(side === "bottom" ? rect.bottom : rect.top);
    style.left = px(crossStart(rect.left, rect.width, inline));
  } else {
    style.left = px(side === "right" ? rect.right : rect.left);
    style.top = px(crossStart(rect.top, rect.height));
  }

  if (matchWidth) {
    style.width = px(rect.width);
    style.inlineSize = px(rect.width);
  }

  return style;
}

export function pointPositionStyle(point: PointPosition): OverlayPositionStyle {
  return {
    left: px(point.x),
    top: px(point.y),
  };
}

export function isEmptyPositionStyle(style: OverlayPositionStyle): boolean {
  return !style.position && !style.top && !style.right && !style.bottom && !style.left && !style.width && !style.inlineSize;
}

export function samePositionStyle(a: OverlayPositionStyle, b: OverlayPositionStyle): boolean {
  return (
    a.position === b.position &&
    a.top === b.top &&
    a.right === b.right &&
    a.bottom === b.bottom &&
    a.left === b.left &&
    a.width === b.width &&
    a.inlineSize === b.inlineSize
  );
}
