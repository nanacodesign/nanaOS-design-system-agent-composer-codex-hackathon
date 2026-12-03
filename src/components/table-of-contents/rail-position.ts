import { clamp } from "./rail-geometry";

export type RailEdge = "left" | "right";
export type RailReference = "viewport" | "content";

export type RailPlacement = {
  reference: RailReference;
  edge: RailEdge;
};

export type VisibleRect = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type InlineExtent = {
  left: number;
  right: number;
};

const CLIPPING_OVERFLOW = /^(auto|scroll|hidden|clip)$/;
const SCROLLING_OVERFLOW = /^(auto|scroll)$/;

/** Walk through shadow hosts as well as ordinary element parents. */
function parentElement(element: Element): HTMLElement | null {
  if (element.parentElement) return element.parentElement;
  const root = element.getRootNode();
  return root instanceof ShadowRoot && root.host instanceof HTMLElement ? root.host : null;
}

export function ancestors(element: Element): HTMLElement[] {
  const result: HTMLElement[] = [];
  for (let parent = parentElement(element); parent; parent = parentElement(parent)) result.push(parent);
  return result;
}

/** The padding box excludes borders and scrollbars, including scaled containers. */
export function clientRect(element: HTMLElement): VisibleRect {
  const rect = element.getBoundingClientRect();
  const scaleX = element.offsetWidth ? rect.width / element.offsetWidth : 1;
  const scaleY = element.offsetHeight ? rect.height / element.offsetHeight : 1;
  const left = rect.left + element.clientLeft * scaleX;
  const top = rect.top + element.clientTop * scaleY;
  return {
    left,
    top,
    right: left + element.clientWidth * scaleX,
    bottom: top + element.clientHeight * scaleY,
  };
}

/**
 * The scrollport an element reads in: its nearest scrolling ancestor, or the
 * document viewport when the page itself scrolls.
 */
export function scrollportFor(element: Element): HTMLElement {
  const document = element.ownerDocument;
  const view = document.defaultView;
  const parent = ancestors(element).find((candidate) => {
    if (candidate === document.documentElement || candidate === document.body) return false;
    const style = view?.getComputedStyle(candidate);
    return Boolean(style && (SCROLLING_OVERFLOW.test(style.overflowY) || SCROLLING_OVERFLOW.test(style.overflowX)));
  });
  return parent ?? document.documentElement;
}

/**
 * The part of the layout viewport where `element` can be seen: the visual
 * viewport intersected with every clipping ancestor's padding box.
 */
export function visibleRectFor(element: Element): VisibleRect {
  const document = element.ownerDocument;
  const view = document.defaultView;
  const viewport = view?.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  const visible: VisibleRect = {
    left,
    top,
    right: left + (viewport?.width ?? document.documentElement.clientWidth),
    bottom: top + (viewport?.height ?? document.documentElement.clientHeight),
  };
  if (!view) return visible;
  for (const parent of ancestors(element)) {
    // The document scrollport is the viewport; body can be shorter than it.
    if (parent === document.documentElement || parent === document.body) continue;
    const style = view.getComputedStyle(parent);
    const rect = clientRect(parent);
    if (CLIPPING_OVERFLOW.test(style.overflowX)) {
      visible.left = Math.max(visible.left, rect.left);
      visible.right = Math.min(visible.right, rect.right);
    }
    if (CLIPPING_OVERFLOW.test(style.overflowY)) {
      visible.top = Math.max(visible.top, rect.top);
      visible.bottom = Math.min(visible.bottom, rect.bottom);
    }
  }
  return visible;
}

/** Resolve the existing --spacing-8 token to pixels for measured insets. */
export function spacingInset(element: Element): number {
  return tokenLength(element, "--spacing-8");
}

/** Resolve a length token (px, rem, or em) to pixels. */
export function tokenLength(element: Element, token: string): number {
  const view = element.ownerDocument.defaultView;
  if (!view) return 0;
  const style = view.getComputedStyle(element);
  const value = style.getPropertyValue(token).trim();
  const amount = Number.parseFloat(value);
  if (!Number.isFinite(amount)) return 0;
  if (value.endsWith("rem")) return amount * Number.parseFloat(view.getComputedStyle(element.ownerDocument.documentElement).fontSize);
  if (value.endsWith("em")) return amount * Number.parseFloat(style.fontSize);
  return Math.max(0, amount);
}

/**
 * Horizontal rail position for one placement. The rail is `width` wide and
 * `inset` is the token-derived gap from the reference edge.
 *
 * - viewport-*: the rail's outer edge sits `inset` inside the visible scrollport edge.
 * - content-*: the rail sits `inset` outside the content edge, then stays inside the
 *   visible scrollport so a narrow window never pushes it off screen.
 */
export function railLeft(placement: RailPlacement, visible: VisibleRect, content: InlineExtent | null, width: number, inset: number, contentGap = inset): number {
  const min = visible.left + inset;
  const max = Math.max(min, visible.right - inset - width);
  if (placement.reference === "content" && content) {
    const ideal = placement.edge === "right" ? content.right + contentGap : content.left - contentGap - width;
    return clamp(ideal, min, max);
  }
  return placement.edge === "left" ? min : max;
}

export type PanelSide = "left" | "right";

/**
 * Which side of the rail the panel opens on.
 *
 * Viewport rails sit at the window edge, so their panel opens inward. Content
 * rails sit beside the text, so their panel opens outward into the margin and
 * does not cover the content; the panel narrows to that margin. Only a margin
 * below the minimum readable width, with more room on the other side, opens
 * inward instead.
 */
export function panelSide(placement: RailPlacement, space: { left: number; right: number }, minimumWidth: number): PanelSide {
  if (placement.reference === "viewport") return placement.edge === "right" ? "left" : "right";
  const outward: PanelSide = placement.edge;
  const inward: PanelSide = outward === "right" ? "left" : "right";
  return space[outward] < minimumWidth && space[inward] > space[outward] ? inward : outward;
}

/**
 * Pin a rail beside its viewport or content edge and centre it vertically in
 * the visible scrollport.
 *
 * The caller promotes nav with popover="manual" when supported. Top-layer
 * rendering preserves inherited tokens while escaping ancestor clipping and
 * transformed fixed containing blocks. Without it, this helper also corrects
 * translation/scale offsets, but cannot escape an ancestor's CSS clipping.
 */
export function createRailPositioner(
  host: HTMLElement,
  nav: HTMLElement,
  getPlacement: () => RailPlacement,
  getContent: () => { extent: InlineExtent | null; elements: HTMLElement[] },
  onUpdate?: (visible: VisibleRect) => void,
  isList?: () => boolean,
): { update(): void; schedule(): void; destroy(): void; visible(): VisibleRect | null } {
  const document = host.ownerDocument;
  const view = document.defaultView;
  if (!view) return { update() {}, schedule() {}, destroy() {}, visible: () => null };

  const ownedStyles = [
    "position", "top", "right", "bottom", "left",
    "margin-top", "margin-right", "margin-bottom", "margin-left",
    "--toc-available-height", "--toc-available-width", "--toc-available-inline-size",
  ];
  const previousStyles = ownedStyles.map((name) => ({
    name,
    value: nav.style.getPropertyValue(name),
    priority: nav.style.getPropertyPriority(name),
  }));
  const previousHidden = nav.getAttribute("data-toc-anchor-hidden");
  const previousPanelSide = nav.getAttribute("data-panel-side");
  let frame = 0;
  let destroyed = false;
  let observed: HTMLElement[] = [];
  let lastVisible: VisibleRect | null = null;

  const schedule = () => {
    if (destroyed || frame) return;
    frame = view.requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  };

  // Size changes of the scrollport, the content lane, or any of their
  // ancestors (a collapsing sidebar resizes an ancestor, not the lane) move
  // the reference edge. Observing only fires on real box changes, and the
  // rail's own writes never resize an observed box, so no feedback loop forms.
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;

  const observe = (elements: HTMLElement[]) => {
    if (elements.length === observed.length && elements.every((element, index) => element === observed[index])) return;
    observer?.disconnect();
    for (const element of observed) element.removeEventListener("scroll", schedule);
    observed = elements;
    for (const element of observed) {
      observer?.observe(element);
      element.addEventListener("scroll", schedule, { passive: true });
    }
  };

  const update = () => {
    if (destroyed || !host.isConnected || !nav.isConnected) return;
    const placement = getPlacement();
    const content = placement.reference === "content" ? getContent() : { extent: null, elements: [] };
    const tracked = new Set<HTMLElement>([nav, ...ancestors(host)]);
    for (const element of content.elements) {
      tracked.add(element);
      for (const parent of ancestors(element)) tracked.add(parent);
    }
    observe([...tracked]);

    // Read phase. The visible scrollport is the viewport intersected with the
    // host's clipping ancestors, which include its nearest scroll container.
    const visible = visibleRectFor(host);
    const visibleWidth = Math.max(0, visible.right - visible.left);
    const visibleHeight = Math.max(0, visible.bottom - visible.top);
    const inset = spacingInset(nav);
    const horizontalInset = Math.min(inset, visibleWidth / 2);
    const verticalInset = Math.min(inset, visibleHeight / 2);

    // Write phase.
    let hidden = !visibleWidth || !visibleHeight;
    nav.style.setProperty("--toc-available-height", `${visibleHeight - verticalInset * 2}px`);
    nav.style.position = "fixed";
    nav.style.inset = "auto";
    nav.style.margin = "0";
    // An anchored List is the nav itself: fit it to the space beside its
    // reference before measuring, so a content position never has to overlap
    // the text. A margin below the minimum readable width falls back to the
    // visible width and the clamp in railLeft.
    // Content positions keep a wider --spacing-32 gap from the text than the
    // --spacing-8 inset used at viewport edges.
    const contentGap = Math.min(tokenLength(nav, "--spacing-32"), visibleWidth / 2);
    const besideContent = placement.reference === "content" && content.extent
      ? placement.edge === "right"
        ? visible.right - horizontalInset - (content.extent.right + contentGap)
        : content.extent.left - contentGap - (visible.left + horizontalInset)
      : null;
    if (isList?.()) {
      const full = Math.max(0, visibleWidth - horizontalInset * 2);
      const beside = besideContent ?? full;
      const fits = beside >= tokenLength(nav, "--container-160");
      nav.style.setProperty("--toc-available-inline-size", `${Math.max(0, fits ? beside : full)}px`);
    } else if (besideContent !== null) {
      // A content rail never covers the content, wide media included. Like
      // the anchored List and the panel, it narrows to the margin beside the
      // content, keeping the gap; a margin narrower than its resting tick
      // column hides it instead of clamping it over the content.
      hidden ||= besideContent < tokenLength(nav, "--spacing-24");
      nav.style.setProperty("--toc-available-inline-size", `${Math.max(0, besideContent)}px`);
    } else {
      nav.style.removeProperty("--toc-available-inline-size");
    }
    nav.toggleAttribute("data-toc-anchor-hidden", hidden);

    const size = nav.getBoundingClientRect();
    const left = railLeft(placement, visible, content.extent, size.width, horizontalInset, contentGap);
    // The panel never covers the rail; it may use the space between the rail
    // and the visible edge on the side it opens toward.
    const space = {
      left: Math.max(0, left - visible.left - horizontalInset),
      right: Math.max(0, visible.right - horizontalInset - (left + size.width)),
    };
    const side = panelSide(placement, space, tokenLength(nav, "--container-160"));
    nav.setAttribute("data-panel-side", side);
    nav.style.setProperty("--toc-available-width", `${space[side]}px`);
    const top = visible.top + Math.max(verticalInset, (visibleHeight - size.height) / 2);
    nav.style.left = `${left}px`;
    nav.style.top = `${top}px`;

    // Native fixed positioning is the fallback when top-layer APIs are absent.
    // Compensate an existing transformed containing block without moving nodes.
    const actual = nav.getBoundingClientRect();
    const scaleX = nav.offsetWidth ? actual.width / nav.offsetWidth : 1;
    const scaleY = nav.offsetHeight ? actual.height / nav.offsetHeight : 1;
    if (scaleX > 0 && Math.abs(actual.left - left) > 0.5) nav.style.left = `${left + (left - actual.left) / scaleX}px`;
    if (scaleY > 0 && Math.abs(actual.top - top) > 0.5) nav.style.top = `${top + (top - actual.top) / scaleY}px`;

    lastVisible = visible;
    onUpdate?.(visible);
  };

  view.addEventListener("scroll", schedule, { capture: true, passive: true });
  view.addEventListener("resize", schedule, { passive: true });
  view.visualViewport?.addEventListener("scroll", schedule, { passive: true });
  view.visualViewport?.addEventListener("resize", schedule, { passive: true });
  document.fonts?.addEventListener("loadingdone", schedule);
  update();

  return {
    update,
    schedule,
    visible: () => lastVisible,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (frame) view.cancelAnimationFrame(frame);
      observer?.disconnect();
      for (const element of observed) element.removeEventListener("scroll", schedule);
      view.removeEventListener("scroll", schedule, true);
      view.removeEventListener("resize", schedule);
      view.visualViewport?.removeEventListener("scroll", schedule);
      view.visualViewport?.removeEventListener("resize", schedule);
      document.fonts?.removeEventListener("loadingdone", schedule);
      for (const { name, value, priority } of previousStyles) {
        if (value) nav.style.setProperty(name, value, priority);
        else nav.style.removeProperty(name);
      }
      if (previousHidden === null) nav.removeAttribute("data-toc-anchor-hidden");
      else nav.setAttribute("data-toc-anchor-hidden", previousHidden);
      if (previousPanelSide === null) nav.removeAttribute("data-panel-side");
      else nav.setAttribute("data-panel-side", previousPanelSide);
    },
  };
}
