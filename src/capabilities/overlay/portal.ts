// =============================================================================
// Portal capability — move an element into a different mount container
//
// nanaOS components default to light-DOM (shadow: false) so a "portal" is
// simply a relocation of the element into a different ancestor. The original
// position is preserved through a sentinel comment node so cleanup can return
// the element to its source location.
// =============================================================================

import { preservePortalMotionPolicy } from "../motion/policy";
import { preservePortalColorScope } from "./color-scope";
import { PORTAL_ANCHOR, PORTALED_ELEMENT, portaledElementOf, type PortalAnchor, type PortaledElement } from "./portal-anchor";

type PortalContainer = HTMLElement | ShadowRoot | "body";

type StatefulParentNode = ParentNode & {
  moveBefore?: (node: Node, child: Node | null) => void;
};

type PortalReleaseOptions = {
  restore?: boolean;
};

export type PortalHandle = {
  release(options?: PortalReleaseOptions): void;
};

/**
 * `root.querySelector(selector)` that also finds elements portaled out of
 * `root`, in their source position. A child defined before its host can load
 * and portal itself before the host looks for it.
 */
export function querySelectorThroughPortals<T extends Element = Element>(root: ParentNode, selector: string): T | null {
  for (let node = root.firstChild; node; node = node.nextSibling) {
    const element = node.nodeType === 1 ? node as Element : portaledElementOf(node);
    if (!element) continue;
    if (element.matches(selector)) return element as T;
    const nested = querySelectorThroughPortals<T>(element, selector);
    if (nested) return nested;
  }
  return null;
}

function resolveContainer(container: PortalContainer, ownerDocument: Document): HTMLElement | ShadowRoot | null {
  if (container === "body") return ownerDocument.body;
  return container;
}

function moveNodeBefore(parent: ParentNode, node: Node, reference: Node | null): void {
  const moveBefore = (parent as StatefulParentNode).moveBefore;
  if (typeof moveBefore === "function") {
    try {
      moveBefore.call(parent, node, reference);
      return;
    } catch {
      // Keep the established DOM move as the compatibility path when a partial
      // implementation rejects this tree or cross-root move.
    }
  }

  parent.insertBefore(node, reference);
}

/**
 * Put an overlay that is opening above every overlay already open. Overlays
 * at the body (portaled there, or written there) share one stacking level, so
 * the one later in the body paints on top: a Dialog portaled at page load sat
 * under a Drawer opened after it, and a Dialog opened from that Drawer drew
 * under the Drawer's scrim. The move is a state-preserving move where the
 * browser has one. An element elsewhere is left where it is.
 */
export function raiseOverlay(element: HTMLElement): void {
  const parent = element.parentNode;
  const doc = element.ownerDocument;
  if (!parent || (parent !== doc.body && !(element as PortaledElement)[PORTAL_ANCHOR])) return;
  if (!element.nextElementSibling) return;
  moveNodeBefore(parent, element, null);
}

export function installPortal(element: HTMLElement, container: PortalContainer = "body"): PortalHandle {
  const ownerDocument = element.ownerDocument;
  const target = resolveContainer(container, ownerDocument);
  const parent = element.parentNode;
  if (!target || !parent || parent === target || target === element || element.contains(target)) {
    return { release: () => {} };
  }

  const sentinel: PortalAnchor = ownerDocument.createComment("nanaos-portal-anchor");
  sentinel[PORTALED_ELEMENT] = element;
  (element as PortaledElement)[PORTAL_ANCHOR] = sentinel;
  parent.insertBefore(sentinel, element);
  const colorScope = preservePortalColorScope(element, sentinel);
  const motionPolicy = preservePortalMotionPolicy(element, () => sentinel.parentElement
    ?? (sentinel.parentNode && "host" in sentinel.parentNode ? (sentinel.parentNode as ShadowRoot).host : null));
  let released = false;
  let pending = 0;
  const win = ownerDocument.defaultView;
  // A body portal would be behind/inert outside a native modal or fullscreen
  // owner. Keep the requested escape from local stacking contexts inside the
  // nearest top-layer owner, including when a Live View moves the source.
  const mountTarget = (): HTMLElement | ShadowRoot => {
    if (container !== "body") return target;
    // Only a shadow root continues to its host; a detached element host
    // exposes itself as `host`.
    for (let node: Node | null = sentinel.parentNode; node; node = node.parentNode ?? (node.nodeType === 11 && "host" in node ? (node as ShadowRoot).host : null)) {
      if (node.nodeType !== 1) continue;
      const owner = node as HTMLElement;
      if (owner === ownerDocument.fullscreenElement || owner.matches("dialog:modal")) return owner;
    }
    return target;
  };
  const syncMount = (): void => {
    pending = 0;
    if (released || !element.isConnected || !sentinel.isConnected) return;
    const destination = mountTarget();
    if (element.parentNode !== destination) moveNodeBefore(destination, element, null);
  };
  const queueMount = (): void => {
    if (released || pending || !win) return;
    pending = win.requestAnimationFrame(syncMount);
  };
  const initialTarget = mountTarget();
  if (element.parentNode !== initialTarget) moveNodeBefore(initialTarget, element, null);
  // The source left the document: whoever owned it (a Repeater, a Media
  // Library, a page the shell replaced) was removed. The element goes back to
  // its source position and leaves with it, so its own disconnect cleanup
  // runs instead of the element staying behind in <body>. Checked when a
  // task's mutations are delivered, so a move of the owner within the
  // document (insertBefore, moveBefore) is not a removal.
  const sourceWasConnected = sentinel.isConnected;
  const followSource = (): void => {
    if (released) return;
    if (sourceWasConnected && !sentinel.isConnected) {
      handle.release({ restore: true });
      return;
    }
    queueMount();
  };
  const observer = container === "body" ? new MutationObserver(followSource) : null;
  const observation = { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] };
  observer?.observe(ownerDocument.documentElement, observation);
  const sourceRoot = sentinel.getRootNode();
  if (sourceRoot !== ownerDocument) observer?.observe(sourceRoot, observation);
  ownerDocument.addEventListener("fullscreenchange", queueMount);

  const handle: PortalHandle = {
    release(options: PortalReleaseOptions = {}): void {
      if (released) return;
      released = true;
      observer?.disconnect();
      ownerDocument.removeEventListener("fullscreenchange", queueMount);
      if (pending) win?.cancelAnimationFrame(pending);
      motionPolicy.release();
      colorScope.release();
      if (options.restore !== false && sentinel.parentNode && element.isConnected) {
        moveNodeBefore(sentinel.parentNode, element, sentinel);
      }
      delete sentinel[PORTALED_ELEMENT];
      if ((element as PortaledElement)[PORTAL_ANCHOR] === sentinel) delete (element as PortaledElement)[PORTAL_ANCHOR];
      sentinel.remove();
    },
  };
  return handle;
}
