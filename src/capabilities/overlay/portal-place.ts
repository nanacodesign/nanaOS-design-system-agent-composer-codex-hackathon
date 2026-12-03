// =============================================================================
// Portal place — whether the place that holds a portaled overlay is rendered
//
// An open Dialog or Drawer moves to <body>, out of the place it was declared
// in, so a stylesheet that hides that place (a template's state, an ancestor
// with hidden, a closed menu) no longer hides it. It shows only while that
// place is rendered, as a modal <dialog> or a popover inside a
// display: none ancestor is not rendered either.
//
// The place keeps a sentinel beside the element, as the color scope keeps its
// context beside the portal anchor (color-scope.ts): a span marked as a portal
// mark, so a host that projects its children never takes it for content. It
// has a fixed 1px box, out of flow and scaled to nothing, so it moves no
// layout and adds no scroll size; it is invisible, aria-hidden and never
// focusable. A ResizeObserver reports that box: 1 by 1 while the place is
// rendered, 0 by 0 exactly while an ancestor is display: none, whatever hid
// it (hidden, a data-state rule, a class) and whether or not the place has a
// box of its own. visibility: hidden and content-visibility keep the box, so
// they do not count. No timer polls.
// =============================================================================

import { PORTAL_PLACE_ATTRIBUTE } from "./portal-anchor";

export type PortalPlace = {
  /** Whether the place is rendered now. Reads layout: call it when it decides something. */
  rendered(): boolean;
  /** Stops observing and removes the sentinel. */
  release(): void;
};

const SENTINEL_STYLE = [
  "position:fixed",
  "top:0",
  "left:0",
  "width:1px",
  "height:1px",
  "margin:0",
  "padding:0",
  "border:0",
  "transform:scale(0)",
  "visibility:hidden",
  "pointer-events:none",
  "contain:strict",
].join(";");

/**
 * Keeps a sentinel in `parent` before `reference` (the overlay's own place)
 * and calls `onChange` when that place starts or stops being rendered. The
 * native insertBefore is used, so an element that records its authored
 * children (NanaosElement) does not take the sentinel for one.
 */
export function observePortalPlace(parent: Node, reference: Node | null, onChange: (rendered: boolean) => void): PortalPlace {
  const doc = parent.ownerDocument ?? (parent as Document);
  const win = doc.defaultView;
  const sentinel = doc.createElement("span");
  sentinel.setAttribute(PORTAL_PLACE_ATTRIBUTE, "");
  sentinel.setAttribute("aria-hidden", "true");
  sentinel.style.cssText = SENTINEL_STYLE;
  Node.prototype.insertBefore.call(parent, sentinel, reference);

  let last: boolean | null = null;
  const report = (rendered: boolean): void => {
    if (rendered === last) return;
    last = rendered;
    onChange(rendered);
  };
  const Observer = (win as (Window & { ResizeObserver?: typeof ResizeObserver }) | null)?.ResizeObserver;
  const observer = Observer
    ? new Observer((entries) => {
        const box = entries[entries.length - 1]?.contentRect;
        if (box) report(box.width > 0 || box.height > 0);
      })
    : null;
  observer?.observe(sentinel);

  return {
    rendered(): boolean {
      // A box exists exactly while no ancestor is display: none.
      last = sentinel.isConnected && sentinel.getClientRects().length > 0;
      return last;
    },
    release(): void {
      observer?.disconnect();
      sentinel.remove();
    },
  };
}
