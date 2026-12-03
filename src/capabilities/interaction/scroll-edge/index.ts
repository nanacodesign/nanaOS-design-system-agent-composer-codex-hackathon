/** Scroll affordances belong to a viewport, independently of its content semantics. */
export type ScrollEdgeHandle = { refresh(): void; release(): void };
export type ScrollEdgeOptions = { content?: HTMLElement };

const active = new WeakMap<HTMLElement, ScrollEdgeHandle>();
const edges = ["top", "right", "bottom", "left"] as const;
const epsilon = 1;
const number = (value: string) => Number.parseFloat(value) || 0;
const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));
const revealDelta = (start: number, end: number, clearStart: number, clearEnd: number) => {
  // A large interactive item cannot fit. Preserve its visible/native position
  // instead of jumping to the bottom and hiding a label at its leading edge.
  if (end - start > clearEnd - clearStart) {
    return end > clearStart && start < clearEnd ? 0 : start - clearStart;
  }
  return start < clearStart ? start - clearStart : Math.max(0, end - clearEnd);
};

export function installScrollEdge(viewport: HTMLElement, { content = viewport.firstElementChild as HTMLElement }: ScrollEdgeOptions = {}): ScrollEdgeHandle {
  active.get(viewport)?.release();
  const window = viewport.ownerDocument.defaultView!;
  const originalAttributes = new Map<string, string | null>();
  const originalStyles = new Map<string, { value: string; priority: string }>();
  let frame = 0;
  let released = false;
  let revealFocus = false;

  const attribute = (name: string, present: boolean) => {
    if (!originalAttributes.has(name)) originalAttributes.set(name, viewport.getAttribute(name));
    if (viewport.hasAttribute(name) !== present) viewport.toggleAttribute(name, present);
  };
  const style = (name: string, value: string) => {
    if (!originalStyles.has(name)) originalStyles.set(name, { value: viewport.style.getPropertyValue(name), priority: viewport.style.getPropertyPriority(name) });
    if (viewport.style.getPropertyValue(name) !== value) viewport.style.setProperty(name, value);
  };

  // An input may be visually hidden inside a larger focus boundary. Find the
  // painted boundary without importing or naming a component's internal anatomy.
  const focusBoundary = () => {
    const focused = viewport.ownerDocument.activeElement as HTMLElement | null;
    if (!focused || focused === viewport || !viewport.contains(focused)) return null;
    let element: HTMLElement | null = focused;
    while (element && element !== content && element !== viewport) {
      const css = window.getComputedStyle(element);
      if (css.outlineStyle !== "none" && number(css.outlineWidth) > 0) return element;
      element = element.parentElement;
    }
    return focused;
  };

  const measure = () => {
    const css = window.getComputedStyle(viewport);
    const maxX = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const maxY = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    const x = clamp(css.direction === "rtl" ? maxX + viewport.scrollLeft : viewport.scrollLeft, maxX);
    const y = clamp(viewport.scrollTop, maxY);
    return { css, maxX, maxY, x, y };
  };

  const update = () => {
    frame = 0;
    if (released) return;
    let { css, maxX, maxY, x, y } = measure();
    const visible = viewport.clientWidth > 0 && viewport.clientHeight > 0;
    if (visible && revealFocus) {
      const target = focusBoundary();
      if (target) {
        const box = viewport.getBoundingClientRect();
        const item = target.getBoundingClientRect();
        // Clearance follows scroll-padding, which consumers may widen past the fade.
        const top = box.top + viewport.clientTop + number(css.paddingTop) + (y > epsilon ? number(css.scrollPaddingTop) : 0);
        const bottom = box.top + viewport.clientTop + viewport.clientHeight - number(css.paddingBottom) - (maxY - y > epsilon ? number(css.scrollPaddingBottom) : 0);
        const left = box.left + viewport.clientLeft + number(css.paddingLeft) + (x > epsilon ? number(css.scrollPaddingLeft) : 0);
        const right = box.left + viewport.clientLeft + viewport.clientWidth - number(css.paddingRight) - (maxX - x > epsilon ? number(css.scrollPaddingRight) : 0);
        // Direct native scrolling is immediate, including under reduced motion.
        if (maxY > epsilon) viewport.scrollTop += revealDelta(item.top, item.bottom, top, bottom);
        if (maxX > epsilon) viewport.scrollLeft += revealDelta(item.left, item.right, left, right);
        ({ css, maxX, maxY, x, y } = measure());
      }
    }
    revealFocus = false;
    const distances = { top: y, right: maxX - x, bottom: maxY - y, left: x };
    // Fade depth comes from the registered extents (computed px); scroll-padding
    // above is focus clearance only and may be wider than the visible fade.
    const extent = (edge: (typeof edges)[number]) => number(css.getPropertyValue(`--scroll-edge-extent-${edge}`));
    const extents = { top: extent("top"), right: extent("right"), bottom: extent("bottom"), left: extent("left") };
    for (const edge of edges) {
      const present = visible && distances[edge] > epsilon;
      attribute(`data-scroll-edge-${edge}`, present);
      style(`--scroll-edge-${edge}`, `${present ? Math.min(distances[edge], extents[edge]) : 0}px`);
    }
    // Keep classic native scrollbar gutters opaque, including left-side RTL bars.
    const borderLeft = number(css.borderLeftWidth);
    const borderRight = number(css.borderRightWidth);
    const borderTop = number(css.borderTopWidth);
    const borderBottom = number(css.borderBottomWidth);
    const scrollbarWidth = Math.max(0, viewport.offsetWidth - viewport.clientWidth - borderLeft - borderRight);
    const scrollbarHeight = Math.max(0, viewport.offsetHeight - viewport.clientHeight - borderTop - borderBottom);
    style("--scroll-edge-scrollbar-width", `${scrollbarWidth}px`);
    style("--scroll-edge-scrollbar-height", `${scrollbarHeight}px`);
    style("--scroll-edge-scrollbar-x", viewport.clientLeft > borderLeft + epsilon ? "0%" : "100%");
    style("--scroll-edge-content-x", `${viewport.clientLeft}px`);
    // CSS percentages preserve fractional box sizes that clientWidth/Height round off.
    style("--scroll-edge-content-width", `calc(100% - ${borderLeft + borderRight + scrollbarWidth}px)`);
    style("--scroll-edge-content-height", `calc(100% - ${borderTop + borderBottom + scrollbarHeight}px)`);
  };

  const refresh = () => { if (!released && !frame) frame = window.requestAnimationFrame(update); };
  const onFocus = () => { revealFocus = true; refresh(); };
  const onResize = () => { revealFocus = true; refresh(); };
  const resize = new window.ResizeObserver(onResize);
  resize.observe(viewport);
  if (content) resize.observe(content);
  const mutations = new window.MutationObserver(refresh);
  if (content) mutations.observe(content, { childList: true, subtree: true, characterData: true, attributes: true });
  // Direction can change without resizing. Observe inherited inputs, never our
  // own measured style output, so updating a mask cannot trigger an observer loop.
  const ancestry = new window.MutationObserver(refresh);
  ancestry.observe(viewport, { attributes: true, attributeFilter: ["dir"] });
  for (let ancestor = viewport.parentElement; ancestor; ancestor = ancestor.parentElement) {
    ancestry.observe(ancestor, { attributes: true, attributeFilter: ["dir", "class", "style"] });
  }
  viewport.addEventListener("scroll", refresh, { passive: true });
  viewport.addEventListener("focusin", onFocus);
  window.addEventListener("resize", onResize);
  // `loadingdone` covers every finished font load; reading `fonts.ready` would
  // recalculate style and layout synchronously for each viewport.
  const fonts = viewport.ownerDocument.fonts;
  fonts?.addEventListener("loadingdone", refresh);
  const handle = {
    refresh,
    release() {
      if (released) return;
      released = true;
      window.cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      ancestry.disconnect();
      viewport.removeEventListener("scroll", refresh);
      viewport.removeEventListener("focusin", onFocus);
      window.removeEventListener("resize", onResize);
      fonts?.removeEventListener("loadingdone", refresh);
      for (const [name, value] of originalAttributes) {
        if (value === null) viewport.removeAttribute(name);
        else viewport.setAttribute(name, value);
      }
      for (const [name, previous] of originalStyles) {
        if (!previous.value) viewport.style.removeProperty(name);
        else viewport.style.setProperty(name, previous.value, previous.priority);
      }
      if (active.get(viewport) === handle) active.delete(viewport);
    },
  };
  active.set(viewport, handle);
  refresh();
  return handle;
}

/**
 * Text edges: marks every element in `root` matching `selector` whose one
 * line of text runs past its own box, with data-scroll-edge-right (left to
 * right) or data-scroll-edge-left (right to left), so the text-fade mixin
 * fades its end. One observer serves every matched text; rows added or
 * changed later are read again.
 */
const textActive = new WeakMap<HTMLElement, ScrollEdgeHandle>();

export function installTextEdges(root: HTMLElement, selector: string): ScrollEdgeHandle {
  textActive.get(root)?.release();
  const window = root.ownerDocument.defaultView!;
  const marked = new Set<HTMLElement>();
  let observed = new Set<HTMLElement>();
  let frame = 0;
  let released = false;

  const resize = new window.ResizeObserver(() => refresh());
  const collect = () => {
    const now = new Set(Array.from(root.querySelectorAll<HTMLElement>(selector)));
    for (const element of observed) if (!now.has(element)) resize.unobserve(element);
    for (const element of now) if (!observed.has(element)) resize.observe(element);
    observed = now;
  };
  const update = () => {
    frame = 0;
    if (released) return;
    collect();
    for (const element of marked) {
      if (!observed.has(element)) {
        element.removeAttribute("data-scroll-edge-right");
        element.removeAttribute("data-scroll-edge-left");
        marked.delete(element);
      }
    }
    for (const element of observed) {
      const over = element.clientWidth > 0 && element.scrollWidth - element.clientWidth > epsilon;
      const rtl = window.getComputedStyle(element).direction === "rtl";
      element.toggleAttribute("data-scroll-edge-right", over && !rtl);
      element.toggleAttribute("data-scroll-edge-left", over && rtl);
      if (over) marked.add(element);
      else marked.delete(element);
    }
  };
  const refresh = () => { if (!released && !frame) frame = window.requestAnimationFrame(update); };
  resize.observe(root);
  // Text, rows and direction change without resizing. Attributes this runtime
  // writes are not observed, so marking a text cannot loop.
  const mutations = new window.MutationObserver(refresh);
  mutations.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["dir", "class", "hidden", "aria-expanded"] });
  const fonts = root.ownerDocument.fonts;
  fonts?.addEventListener("loadingdone", refresh);
  const handle = {
    refresh,
    release() {
      if (released) return;
      released = true;
      window.cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      fonts?.removeEventListener("loadingdone", refresh);
      for (const element of marked) {
        element.removeAttribute("data-scroll-edge-right");
        element.removeAttribute("data-scroll-edge-left");
      }
      marked.clear();
      if (textActive.get(root) === handle) textActive.delete(root);
    },
  };
  textActive.set(root, handle);
  refresh();
  return handle;
}
