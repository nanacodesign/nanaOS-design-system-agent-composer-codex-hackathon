// Preserve the logical color scope when an overlay is physically relocated.
// The hidden context node stays next to the portal anchor and resolves the
// same public scope attributes as the source. It performs no color calculation.
import { PORTAL_CONTEXT_ATTRIBUTE } from "./portal-anchor";

const attributes = ["data-brand-color", "data-appearance", "data-theme", "data-surface-levels"] as const;
const colorProperty = /^(?:--brand-|--action-(?:primary|link)(?:-|$)|--background-|--state-)/;
type StyleOwnership = {
  original: Map<string, { value: string; priority: string }>;
  written: Map<string, string>;
};

function releaseStyles(target: HTMLElement, ownership: StyleOwnership): void {
  for (const [name, value] of ownership.written) {
    if (target.style.getPropertyValue(name) !== value) continue;
    const original = ownership.original.get(name);
    if (original?.value) target.style.setProperty(name, original.value, original.priority);
    else target.style.removeProperty(name);
  }
}

function logicalParent(node: Node): Node | null {
  if (node.parentNode) return node.parentNode;
  // Only a shadow root continues to its host. A detached element host exposes
  // itself as `host`, which would repeat forever.
  return node.nodeType === 11 && "host" in node ? (node as ShadowRoot).host : null;
}

function closestAttribute(element: Element, name: string): Element | null {
  for (let node: Node | null = element; node; node = logicalParent(node)) {
    if (node.nodeType === 1 && (node as Element).hasAttribute(name)) return node as Element;
  }
  return null;
}

export function preservePortalColorScope(element: HTMLElement, anchor: Comment): { release(): void } {
  const doc = element.ownerDocument;
  const win = doc.defaultView;
  if (!win || !anchor.parentNode) return { release() {} };

  const context = doc.createElement("span");
  context.hidden = true;
  context.setAttribute(PORTAL_CONTEXT_ATTRIBUTE, "");
  const originalAttributes = new Map(attributes.map((name) => [name, element.getAttribute(name)]));
  const writtenAttributes = new Map<string, string | null>();
  for (const [name, value] of originalAttributes) if (value !== null) context.setAttribute(name, value);
  const originalStyles = new Map<string, { value: string; priority: string }>();
  const writtenStyles = new Map<string, string>();
  const descendantStyles = new Map<HTMLElement, StyleOwnership>();
  for (let index = 0; index < element.style.length; index += 1) {
    const name = element.style.item(index);
    if (colorProperty.test(name) || name === "color-scheme") {
      context.style.setProperty(name, element.style.getPropertyValue(name), element.style.getPropertyPriority(name));
    }
  }
  // Resolve the logical source's Brand palette through its existing CSS. A
  // nested neutral component remains neutral, but a Brand child inside it must
  // be able to opt back into this palette after leaving a scoped tenant theme.
  const brandContext = doc.createElement("span");
  brandContext.setAttribute("data-appearance", "brand");
  context.appendChild(brandContext);
  anchor.parentNode.insertBefore(context, anchor);
  let released = false;
  let pending = 0;

  const writeStyle = (target: HTMLElement, ownership: StyleOwnership, name: string, value: string, preserveAuthored = false): void => {
    if (!ownership.original.has(name)) ownership.original.set(name, {
      value: target.style.getPropertyValue(name), priority: target.style.getPropertyPriority(name),
    });
    const previous = ownership.written.get(name);
    if (preserveAuthored && previous === undefined && ownership.original.get(name)?.value) return;
    // A consumer's new explicit override remains authoritative while portaled.
    if (previous !== undefined && target.style.getPropertyValue(name) !== previous) return;
    if (target.style.getPropertyValue(name) !== value) {
      target.style.setProperty(name, value, ownership.original.get(name)?.priority ?? "");
    }
    ownership.written.set(name, value);
  };

  const copyPalette = (target: HTMLElement, style: CSSStyleDeclaration, ownership: StyleOwnership, preserveAuthored = false): void => {
    const properties = new Set<string>();
    for (let index = 0; index < style.length; index += 1) {
      const name = style.item(index);
      if (colorProperty.test(name)) properties.add(name);
    }
    // Remove properties whose primitive names disappeared after a seed edit.
    for (const name of ownership.written.keys()) if (name !== "color-scheme") properties.add(name);
    for (const name of properties) {
      const value = style.getPropertyValue(name).trim();
      writeStyle(target, ownership, name, value, preserveAuthored);
    }
  };

  const sync = (): void => {
    pending = 0;
    if (released || !context.isConnected) return;
    for (const name of attributes) {
      const prior = writtenAttributes.get(name);
      if (writtenAttributes.has(name) && element.getAttribute(name) !== prior) {
        const value = element.getAttribute(name);
        if (value === null) context.removeAttribute(name);
        else context.setAttribute(name, value);
        continue;
      }
      const source = closestAttribute(context, name);
      const value = source?.getAttribute(name) ?? null;
      if (element.getAttribute(name) !== value) {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      }
      writtenAttributes.set(name, value);
    }
    const style = win.getComputedStyle(context);
    const ownership = { original: originalStyles, written: writtenStyles };
    copyPalette(element, style, ownership);
    writeStyle(element, ownership, "color-scheme", style.colorScheme);

    const brandTargets = new Set(element.querySelectorAll<HTMLElement>('[data-appearance="brand"]'));
    for (const [target, owned] of descendantStyles) {
      if (brandTargets.has(target)) continue;
      releaseStyles(target, owned);
      descendantStyles.delete(target);
    }
    const brandStyle = win.getComputedStyle(brandContext);
    for (const target of brandTargets) {
      let owned = descendantStyles.get(target);
      if (!owned) {
        owned = { original: new Map(), written: new Map() };
        descendantStyles.set(target, owned);
      }
      // Component boundaries deliberately redeclare their palette. Preserve the
      // source palette at those same roots, rather than relying on inheritance.
      copyPalette(target, brandStyle, owned, true);
    }
  };
  const queueSync = (): void => { if (!released && !pending) pending = win.requestAnimationFrame(sync); };
  sync();
  const observer = new MutationObserver((records) => {
    const ancestors = new Set<Node>();
    for (let node: Node | null = context.parentNode; node; node = logicalParent(node)) ancestors.add(node);
    if (records.some(({ target }) => ancestors.has(target) || doc.head?.contains(target) || target === element || element.contains(target))) queueSync();
  });
  const observation = {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ["style", "class", ...attributes],
  };
  observer.observe(doc.documentElement, observation);
  const sourceRoot = context.getRootNode();
  if (sourceRoot !== doc) observer.observe(sourceRoot, observation);
  const scheme = win.matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", queueSync);

  return {
    release(): void {
      if (released) return;
      released = true;
      observer.disconnect();
      scheme.removeEventListener("change", queueSync);
      if (pending) win.cancelAnimationFrame(pending);
      releaseStyles(element, { original: originalStyles, written: writtenStyles });
      for (const [target, ownership] of descendantStyles) releaseStyles(target, ownership);
      for (const [name, value] of writtenAttributes) {
        if (element.getAttribute(name) !== value) continue;
        const original = originalAttributes.get(name as typeof attributes[number]);
        if (original == null) element.removeAttribute(name);
        else element.setAttribute(name, original);
      }
      context.remove();
    },
  };
}
