// =============================================================================
// Modal inert: while a modal Dialog or Drawer shows, everything outside it is
// inert, as the platform's own modal dialog makes the rest of its
// document inert. aria-modal alone is unevenly supported by screen readers,
// and the focus trap covers Tab only: inert also keeps the virtual cursor, a
// press and every other way in out of the page behind.
//
// The topmost modal decides. Along the chain from its outermost element (the
// portaled host or viewport) up to the body, every sibling element is made
// inert, except:
// - an overlay opened from inside it (a portaled element whose portal anchor
//   sits inside it), whenever it arrives;
// - a document-level announcement layer: a live region (aria-live polite or
//   assertive, or role status, alert or log), or a host whose own child is one
//   (Toast's region), so a status message is still announced;
// - an element marked with MODAL_INERT_EXEMPT_ATTRIBUTE (the keyboard stand-in);
// - an element an author made inert, which keeps its own inert.
// A lower modal is outside the one above it until that one closes. Only the
// inert this module set is ever removed, so every element gets back exactly
// the state it had.
// =============================================================================

import { PORTAL_ANCHOR, containsThroughPortals, type PortaledElement } from "./portal-anchor";

/** Marks an element the modal never makes inert (focus-trap's keyboard stand-in). */
export const MODAL_INERT_EXEMPT_ATTRIBUTE = "data-nanaos-inert-exempt";

export type ModalInertHandle = {
  release(): void;
};

type Scope = {
  stack: HTMLElement[];
  ours: Set<Element>;
  observer: MutationObserver | null;
  queued: boolean;
};

const SCOPES_KEY = "__nanaosModalInert__";
const scopeOf = (doc: Document): Scope => {
  const holder = globalThis as unknown as Record<string, WeakMap<Document, Scope> | undefined>;
  const scopes = (holder[SCOPES_KEY] ??= new WeakMap());
  let scope = scopes.get(doc);
  if (!scope) scopes.set(doc, (scope = { stack: [], ours: new Set(), observer: null, queued: false }));
  return scope;
};

const NEVER_INERT = new Set(["SCRIPT", "STYLE", "TEMPLATE", "LINK", "META", "NOSCRIPT", "BASE", "TITLE"]);

function isLiveRegion(element: Element): boolean {
  const live = element.getAttribute("aria-live");
  if (live && live !== "off") return true;
  return /^(status|alert|log)$/.test(element.getAttribute("role") ?? "");
}

function isAnnouncementLayer(element: Element): boolean {
  return isLiveRegion(element) || Array.from(element.children).some(isLiveRegion);
}

// The modal's outermost element: the portaled host or viewport, or the child
// of the body (or of a native modal owner the portal mounted it in).
function outermost(root: HTMLElement): HTMLElement {
  let node: HTMLElement = root;
  while (node.parentElement && node.parentElement !== node.ownerDocument.body && !(node as PortaledElement)[PORTAL_ANCHOR]) {
    node = node.parentElement;
  }
  return node;
}

function desiredFor(top: HTMLElement): Set<Element> {
  const desired = new Set<Element>();
  const doc = top.ownerDocument;
  for (let node: Element = top; node.parentElement && node !== doc.documentElement; node = node.parentElement) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node || NEVER_INERT.has(sibling.tagName)) continue;
      if (sibling.hasAttribute(MODAL_INERT_EXEMPT_ATTRIBUTE) || isAnnouncementLayer(sibling)) continue;
      if (containsThroughPortals(top, sibling)) continue;
      desired.add(sibling);
    }
    if (node.parentElement === doc.body) break;
  }
  return desired;
}

function apply(doc: Document): void {
  const scope = scopeOf(doc);
  scope.queued = false;
  const top = [...scope.stack].reverse().find((element) => element.isConnected);
  const desired = top ? desiredFor(top) : new Set<Element>();
  for (const element of Array.from(scope.ours)) {
    if (desired.has(element)) continue;
    element.removeAttribute("inert");
    scope.ours.delete(element);
  }
  for (const element of desired) {
    // An author's inert stays the author's: it is neither claimed nor removed.
    if (element.hasAttribute("inert")) continue;
    element.setAttribute("inert", "");
    scope.ours.add(element);
  }
  // Elements that arrive beside the chain while it shows follow the rule.
  scope.observer?.disconnect();
  scope.observer = null;
  if (!top) return;
  const win = doc.defaultView;
  if (!win) return;
  const observer = new win.MutationObserver(() => queue(doc));
  for (let node: Element = top; node.parentElement && node !== doc.documentElement; node = node.parentElement) {
    observer.observe(node.parentElement, { childList: true });
    if (node.parentElement === doc.body) break;
  }
  scope.observer = observer;
}

function queue(doc: Document): void {
  const scope = scopeOf(doc);
  if (scope.queued) return;
  scope.queued = true;
  queueMicrotask(() => apply(doc));
}

/**
 * Make everything outside the modal whose popup is `root` inert until the
 * handle is released. The modal is its outermost element (see outermost);
 * stacked modals stack, and only the topmost decides.
 */
export function installModalInert(root: HTMLElement): ModalInertHandle {
  const doc = root.ownerDocument;
  if (!doc?.body || !root.isConnected) return { release() {} };
  const scope = scopeOf(doc);
  const top = outermost(root);
  scope.stack.push(top);
  apply(doc);
  let released = false;
  return {
    release(): void {
      if (released) return;
      released = true;
      const index = scope.stack.lastIndexOf(top);
      if (index >= 0) scope.stack.splice(index, 1);
      apply(doc);
    },
  };
}
