// =============================================================================
// Dismiss capability — escape-key and outside-press handlers for overlays.
// Returns a release function that detaches both listeners.
//
// Overlays stack: the one opened last is on top. One Escape closes only the
// topmost one, and a press inside an overlay opened later is never an outside
// press for one below it. Every open overlay listens on the document, so
// without that order one Escape reached them all and closed every layer.
// =============================================================================

import { containsThroughPortals } from "./portal-anchor";

export type DismissReason = "escape-key" | "outside-press";

export type DismissOptions = {
  escapeKey?: boolean;
  outsidePress?: boolean;
  isOutside?: (target: Node, root: HTMLElement) => boolean;
};

export type DismissHandle = {
  release(): void;
};

// Open Escape owners per document, oldest first. Owners that take Escape on
// their own host while it bubbles (an open Sidebar drawer or pinned peek panel)
// run before these document listeners, so they ask hasEscapeLayerWithin() and
// leave the key to an open owner nested inside them (a Popover in the drawer).
// The registry lives on globalThis so every bundled copy of this module shares it.
const LAYERS_KEY = "__nanaosDismissEscapeLayers__";
const layerRegistry = (): WeakMap<Document, HTMLElement[]> => {
  const scope = globalThis as unknown as Record<string, WeakMap<Document, HTMLElement[]> | undefined>;
  return (scope[LAYERS_KEY] ??= new WeakMap());
};
const layersOf = (doc: Document): HTMLElement[] => {
  const registry = layerRegistry();
  let layers = registry.get(doc);
  if (!layers) registry.set(doc, (layers = []));
  return layers;
};

/** Whether an open Escape owner other than `container` sits inside it. */
export function hasEscapeLayerWithin(container: HTMLElement): boolean {
  const doc = container.ownerDocument;
  if (!doc) return false;
  return layersOf(doc).some((root) => root !== container && root.isConnected && container.contains(root));
}

// Every open dismiss root per document (Escape owner or not), oldest first:
// the order the overlays opened in, which is the order they stack in.
const ROOTS_KEY = "__nanaosDismissRoots__";
const rootsOf = (doc: Document): HTMLElement[] => {
  const scope = globalThis as unknown as Record<string, WeakMap<Document, HTMLElement[]> | undefined>;
  const registry = (scope[ROOTS_KEY] ??= new WeakMap());
  let roots = registry.get(doc);
  if (!roots) registry.set(doc, (roots = []));
  return roots;
};

// One Escape is one dismissal: the layer that takes it marks the event, so a
// layer below that runs later in the same dispatch leaves it.
const HANDLED_KEY = "__nanaosDismissHandled__";
const handledEvents = (): WeakSet<Event> => {
  const scope = globalThis as unknown as Record<string, WeakSet<Event> | undefined>;
  return (scope[HANDLED_KEY] ??= new WeakSet());
};

/**
 * The open overlay on top: the last one opened that is still in the
 * document. One that does not close on Escape still keeps the key from the
 * layers below it.
 */
function topLayer(doc: Document): HTMLElement | undefined {
  const roots = rootsOf(doc);
  for (let index = roots.length - 1; index >= 0; index -= 1) {
    if (roots[index].isConnected) return roots[index];
  }
  return undefined;
}

// A tooltip shown on the focused control takes Escape first (WAI-ARIA
// Tooltip): no layer below it closes on that key. Read while the key is
// captured, before the tooltip's own handler hides it.
const TOOLTIP_KEY = "__nanaosDismissTooltipEscape__";
const tooltipEscapes = (): WeakSet<Event> => {
  const scope = globalThis as unknown as Record<string, WeakSet<Event> | undefined>;
  return (scope[TOOLTIP_KEY] ??= new WeakSet());
};
const WATCHED_KEY = "__nanaosDismissWatched__";
function watchTooltipEscape(doc: Document): void {
  const scope = globalThis as unknown as Record<string, WeakSet<Document> | undefined>;
  const watched = (scope[WATCHED_KEY] ??= new WeakSet());
  if (watched.has(doc)) return;
  watched.add(doc);
  doc.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !(event.target instanceof Element)) return;
    const described = (event.target.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    const shown = described.some((id) => {
      const tip = doc.getElementById(id);
      return tip?.getAttribute("role") === "tooltip" && tip.getClientRects().length > 0;
    });
    if (shown) tooltipEscapes().add(event);
  }, true);
}

export function installDismiss(
  root: HTMLElement,
  onDismiss: (reason: DismissReason, event: Event) => void,
  options: DismissOptions = {},
): DismissHandle {
  const { escapeKey = true, outsidePress = true, isOutside } = options;
  const doc = root.ownerDocument;

  if (!doc) {
    return {
      release(): void {},
    };
  }

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (!escapeKey) return;
    if (event.defaultPrevented) return;
    if (event.key !== "Escape") return;
    // Only the topmost layer, once per key, and never under a shown tooltip.
    if (handledEvents().has(event) || tooltipEscapes().has(event)) return;
    if (topLayer(doc) !== root) return;
    handledEvents().add(event);
    onDismiss("escape-key", event);
  };

  const handlePointerDown = (event: PointerEvent): void => {
    if (!outsidePress) return;
    if (event.defaultPrevented) return;
    if (!(event.target instanceof Node)) return;
    if (isOutside ? !isOutside(event.target, root) : root.contains(event.target)) return;
    // A press inside an overlay opened after this one is that overlay's.
    const target = event.target;
    const roots = rootsOf(doc);
    const above = roots.slice(roots.lastIndexOf(root) + 1);
    if (above.some((upper) => upper.isConnected && containsThroughPortals(upper, target))) return;
    onDismiss("outside-press", event);
  };

  rootsOf(doc).push(root);
  if (escapeKey) {
    watchTooltipEscape(doc);
    doc.addEventListener("keydown", handleKeyDown);
    layersOf(doc).push(root);
  }
  if (outsidePress) doc.addEventListener("pointerdown", handlePointerDown);

  let released = false;
  return {
    release(): void {
      if (released) return;
      released = true;
      const roots = rootsOf(doc);
      const at = roots.lastIndexOf(root);
      if (at >= 0) roots.splice(at, 1);
      if (escapeKey) {
        doc.removeEventListener("keydown", handleKeyDown);
        const layers = layersOf(doc);
        const index = layers.lastIndexOf(root);
        if (index >= 0) layers.splice(index, 1);
      }
      if (outsidePress) doc.removeEventListener("pointerdown", handlePointerDown);
    },
  };
}
