// =============================================================================
// Portal anchors — the record a portal leaves at an element's source position
//
// A portal moves an element and leaves a comment where it was. The comment
// names the element and the element names the comment, so code that walks a
// host can follow a portal in either direction without the portal capability
// itself: the base element imports this module alone to tell that a node a
// Drawer moved to <body> still belongs to the Drawer. Every element bundle
// inlines it, so both links live under shared symbol keys that a host from
// another bundle can read.
// =============================================================================

export const PORTALED_ELEMENT = Symbol.for("nanaos.portal.element.v1");
export const PORTAL_ANCHOR = Symbol.for("nanaos.portal.anchor.v1");

/** Marks the hidden node the color scope keeps beside an anchor (color-scope.ts). */
export const PORTAL_CONTEXT_ATTRIBUTE = "data-nanaos-portal-context";

/** Marks the sentinel that tells whether a portaled element's place is rendered (portal-place.ts). */
export const PORTAL_PLACE_ATTRIBUTE = "data-nanaos-portal-place";

export type PortalAnchor = Comment & { [PORTALED_ELEMENT]?: HTMLElement };
export type PortaledElement = HTMLElement & { [PORTAL_ANCHOR]?: PortalAnchor };

/** The element a portal moved away from `node`, when `node` is its anchor. */
export function portaledElementOf(node: Node): HTMLElement | undefined {
  return node.nodeType === 8 ? (node as PortalAnchor)[PORTALED_ELEMENT] : undefined;
}

/** True for a node a portal leaves at the source: its anchor, the color context or the place sentinel beside it. */
export function isPortalMark(node: Node): boolean {
  if (node.nodeType === 8) return portaledElementOf(node) !== undefined;
  return node.nodeType === 1 && ((node as Element).hasAttribute(PORTAL_CONTEXT_ATTRIBUTE) || (node as Element).hasAttribute(PORTAL_PLACE_ATTRIBUTE));
}

/**
 * `root.contains(node)` that follows portals back to their source: a node
 * inside an element portaled out of `root` still counts, through every portal
 * on the way (a Drawer nested in another Drawer's body).
 */
export function containsThroughPortals(root: Node, node: Node): boolean {
  const followed = new Set<Node>();
  for (let current: Node | null = node; current; ) {
    if (root.contains(current)) return true;
    let moved: Node | null = current;
    while (moved && !(moved as PortaledElement)[PORTAL_ANCHOR]) moved = moved.parentNode;
    if (!moved || followed.has(moved)) return false;
    followed.add(moved);
    current = (moved as PortaledElement)[PORTAL_ANCHOR] ?? null;
  }
  return false;
}
