import { mountPatternAppearance } from "../pattern-appearance.mjs";

// The key a portal writes on the element it moves, naming the comment it left
// at the source (src/capabilities/overlay/portal-anchor.ts). Shared through
// Symbol.for, so this runtime follows a Drawer's portaled viewport home.
const PORTAL_ANCHOR = Symbol.for("nanaos.portal.anchor.v1");

/** `root.contains(node)` through every portal on the way back to `root`. */
function containsThroughPortals(root, node) {
  const followed = new Set();
  for (let current = node; current; ) {
    if (root.contains(current)) return true;
    let moved = current;
    while (moved && !moved[PORTAL_ANCHOR]) moved = moved.parentNode;
    if (!moved || followed.has(moved)) return false;
    followed.add(moved);
    current = moved[PORTAL_ANCHOR] ?? null;
  }
  return false;
}

// Component bundles (n-header) and source Pattern modules may contain distinct
// copies of this module. The root carries its active disposer under a global
// symbol, so the latest mount from any copy owns the Header.
const ACTIVE_BEHAVIOR = Symbol.for("nanaos.header.behavior.v1");

const noop = () => {};

function headerFrom(root) {
  if (!root || typeof root !== "object") return null;
  if (root.matches?.(".header")) return root;
  return root.querySelector?.(".header") ?? null;
}

function restoreAttribute(element, name, value) {
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

/**
 * Mount the framework-neutral structural behavior for one Header composition.
 * Importing this module has no document or window side effects.
 */
export function mountHeaderBehavior(root, options = {}) {
  const header = headerFrom(root);
  if (!header) return noop;

  header[ACTIVE_BEHAVIOR]?.();
  const disposeAppearance = mountPatternAppearance(header, { appearance: options.appearance });

  const ownerDocument = header.ownerDocument;
  const ownerWindow = ownerDocument?.defaultView;
  const listeners = [];
  const observers = [];
  const responsiveInitial = new Map();
  let disposed = false;
  const initial = {
    centerLayout: header.getAttribute("data-center-layout"),
    overflowMenu: header.getAttribute("data-header-overflow-menu"),
    retracted: header.getAttribute("data-retracted"),
    scrolled: header.getAttribute("data-scrolled"),
  };
  const on = (target, event, handler, eventOptions) => {
    if (!target?.addEventListener) return;
    target.addEventListener(event, handler, eventOptions);
    listeners.push(() => target.removeEventListener(event, handler, eventOptions));
  };

  const drawer = header.querySelector("n-drawer[data-header-disclosure]");
  const triggers = [...header.querySelectorAll("[data-header-disclosure-trigger]")];
  let activeTrigger = triggers[0] ?? null;
  const triggerExpanded = new Map(triggers.map(trigger => [trigger, trigger.getAttribute("aria-expanded")]));
  const disclosureContent = () => drawer && ownerDocument
    ? [...ownerDocument.querySelectorAll("[data-header-disclosure-owner]")]
      .filter(content => content.getAttribute("data-header-disclosure-owner") === drawer.id)
    : [];
  const syncExpanded = (open = drawer?.open) => {
    triggers.forEach(trigger => trigger.setAttribute("aria-expanded", String(Boolean(open))));
  };
  const syncResponsive = () => {
    if (!drawer || !ownerWindow) return;
    const mobile = header.querySelector('[data-mobile-placement="menu"]:not(.header__nav)');
    const isMobile = mobile ? ownerWindow.getComputedStyle(mobile).display === "none" : false;
    disclosureContent().forEach(content => {
      if (!responsiveInitial.has(content)) responsiveInitial.set(content, content.getAttribute("data-header-mobile"));
      content.toggleAttribute("data-header-mobile", isMobile);
    });
  };

  triggers.forEach(trigger => on(trigger, "click", () => {
    if (!drawer) return;
    activeTrigger = trigger;
    drawer.open = !drawer.open;
    syncExpanded();
    syncResponsive();
  }));
  if (drawer) {
    on(drawer, "drawer-change", event => {
      syncExpanded(event.detail?.open);
      syncResponsive();
      if (event.detail?.open === false) {
        // The trigger takes focus back only while the Drawer still holds it or
        // focus is lost to the page. A row that closes the Drawer and opens a
        // search in the same tap leaves focus in the search, and taking it
        // back would drop the phone keyboard the search raised.
        const active = ownerDocument.activeElement;
        const lost = !active || active === ownerDocument.body || active === ownerDocument.documentElement;
        if (!lost && !containsThroughPortals(drawer, active)) return;
        const focusTarget = activeTrigger?.querySelector?.("button, a, [tabindex]") ?? activeTrigger;
        focusTarget?.focus?.();
      }
    });
    [...ownerDocument.querySelectorAll("[data-header-disclosure-link]")]
      .filter(link => link.closest("[data-header-disclosure-owner]")?.getAttribute("data-header-disclosure-owner") === drawer.id)
      .forEach(link => {
        on(link, "click", () => { drawer.open = false; });
      });
    syncExpanded();
    syncResponsive();
  }

  const center = header.querySelector('.header-playground__group[data-position="center"]');
  const measure = () => {
    // Optional center regions do not own the responsive Drawer boundary.
    // Keep portaled actions synchronized even in a logo-and-action Header.
    syncResponsive();
    if (!center) return;
    // The overflow menu's CSS hides Menu-routed actions, so measure the full
    // row; otherwise the attribute removes the overflow that set it.
    if (options.trackOverflow) header.removeAttribute("data-header-overflow-menu");
    header.dataset.centerLayout = "pinned";
    const centerRect = center.getBoundingClientRect();
    const overlap = ["left", "right"].some(position => {
      const edge = header.querySelector(`[data-position="${position}"]`)?.getBoundingClientRect();
      return Boolean(edge && edge.width > 0 && centerRect.left < edge.right && centerRect.right > edge.left);
    });
    header.dataset.centerLayout = overlap ? "fallback" : "pinned";
    if (options.trackOverflow) {
      header.toggleAttribute("data-header-overflow-menu", header.scrollWidth > header.clientWidth + 1);
    }
  };
  measure();

  if (typeof ownerWindow?.ResizeObserver === "function") {
    const observer = new ownerWindow.ResizeObserver(measure);
    const contentBoxes = [
      header,
      ...header.querySelectorAll(":scope > .header-playground__group > *"),
    ];
    contentBoxes.forEach(element => observer.observe(element));
    observers.push(observer);
  }
  // `loadingdone` covers every finished font load; reading `fonts.ready` would
  // recalculate style and layout synchronously.
  on(ownerDocument?.fonts, "loadingdone", measure);

  const scrollTarget = options.scrollTarget ?? ownerWindow;
  const pinned = header.dataset.scroll === "retract" || header.dataset.scroll === "fixed";
  if (pinned && scrollTarget) {
    const readScrollPosition = options.readScrollPosition ?? (target =>
      target === ownerWindow ? ownerWindow.scrollY : Number(target.scrollTop ?? 0));
    let previousScroll = readScrollPosition(scrollTarget);
    const observe = () => {
      const current = readScrollPosition(scrollTarget);
      // Past its own height a pinned header stands over page content; the
      // scrolled state is what data-background="scrolled" paints on.
      header.toggleAttribute("data-scrolled", current > header.offsetHeight);
      if (header.dataset.scroll === "retract") {
        header.toggleAttribute("data-retracted", current > previousScroll && current > header.offsetHeight);
      }
      previousScroll = current;
    };
    // A page restored mid-scroll is scrolled before its first scroll event.
    observe();
    on(scrollTarget, "scroll", observe, { passive: true });
  }

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    disposeAppearance();
    listeners.splice(0).forEach(remove => remove());
    observers.splice(0).forEach(observer => observer.disconnect());
    if (drawer?.open) drawer.open = false;
    triggerExpanded.forEach((value, trigger) => restoreAttribute(trigger, "aria-expanded", value));
    responsiveInitial.forEach((value, content) => restoreAttribute(content, "data-header-mobile", value));
    restoreAttribute(header, "data-center-layout", initial.centerLayout);
    restoreAttribute(header, "data-header-overflow-menu", initial.overflowMenu);
    restoreAttribute(header, "data-retracted", initial.retracted);
    restoreAttribute(header, "data-scrolled", initial.scrolled);
    if (header[ACTIVE_BEHAVIOR] === dispose) delete header[ACTIVE_BEHAVIOR];
  };
  header[ACTIVE_BEHAVIOR] = dispose;
  return dispose;
}
