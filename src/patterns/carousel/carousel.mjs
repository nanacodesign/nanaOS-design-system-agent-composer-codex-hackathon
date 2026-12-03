
// Component bundles (n-carousel) and source Pattern modules may contain
// distinct copies of this module. The root carries its active disposer under a
// global symbol, so the latest mount from any copy owns the Carousel.
const ACTIVE_MOUNT = Symbol.for("nanaos.carousel.mount.v1");
let carouselSequence = 0;

const interactiveSelector = [
  "a[href]", "area[href]", "button", "input", "select", "textarea", "summary", "label",
  "audio[controls]", "video[controls]", "[contenteditable]:not([contenteditable='false'])",
  "n-button", "n-input", "n-textarea", "n-select", "n-combobox", "n-checkbox", "n-radio",
  "n-switch", "n-toggle", "n-chip", "n-date-input", "n-time-input", "n-pane-trigger",
  "n-pagination", "n-tabs", "[aria-haspopup]",
  "[tabindex]:not([tabindex='-1'])",
  "[role='button']", "[role='link']", "[role='checkbox']", "[role='radio']",
  "[role='switch']", "[role='textbox']", "[role='combobox']", "[role='slider']",
  "[role='spinbutton']", "[role='tab']", "[role='menuitem']", "[role='menuitemcheckbox']",
  "[role='menuitemradio']", "[role='option']", "[data-carousel]",
].join(",");

function noopController() {
  return { goTo() {}, previous() {}, next() {}, destroy() {} };
}

// Carousel creates its Button hosts, so it owns their selective registration.
function ensureButton(window) {
  const registry = window.customElements;
  if (!registry) return false;
  if (registry.get("n-button")) return true;
  // The element module is browser-only; load it when a browser registry is in play.
  if (registry === globalThis.customElements) void import("../../../packages/web-components/n-button.js").then((module) => module.defineCustomElement());
  if (registry.get("n-button")) return true;
  console.error("[nanaos/carousel] n-button is not defined in the Carousel document; arrow controls cannot render. Register nanaos/web-components/n-button in that window.");
  return false;
}

function directChild(parent, selector) {
  return [...(parent?.children ?? [])].find(child => child.matches?.(selector)) ?? null;
}

function pageValue(pagination, slideCount) {
  const parsed = Number(pagination.getAttribute("page"));
  return Number.isFinite(parsed) ? Math.min(slideCount, Math.max(1, Math.round(parsed))) : 1;
}

function normalizedTabId(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "tab";
}

function tabIds(tabs) {
  const labels = (tabs.getAttribute("items") || "Overview,Details,History")
    .split(",")
    .map(item => item.trim())
    .filter(Boolean);
  const values = (tabs.getAttribute("value") || "")
    .split(",")
    .map(item => item.trim());
  return labels.map((label, index) => normalizedTabId(values[index] || label));
}

function slidePosition(index, activeIndex) {
  if (index === activeIndex) return "active";
  if (index === activeIndex - 1) return "prev";
  if (index === activeIndex + 1) return "next";
  return index < activeIndex ? "far-prev" : "far-next";
}

function uniqueCarouselId(document) {
  let id;
  do {
    carouselSequence += 1;
    id = `nanaos-carousel-${carouselSequence}`;
  } while (document.getElementById(id));
  return id;
}

function restoreAttribute(element, name, value) {
  if (value == null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

/** Connect an authored slide collection to its public Pagination or Tabs navigation. */
export function mountCarousel(root, options = {}) {
  if (!root || root.nodeType !== 1 || !root.ownerDocument) return noopController();

  const navigation = root.getAttribute("data-navigation") || "pagination";
  if (navigation !== "pagination" && navigation !== "tabs") return noopController();
  const slideView = root.getAttribute("data-slide-view") === "single" ? "single" : "peek";

  const paginationRegion = navigation === "pagination"
    ? directChild(root, "[data-carousel-pagination]")
    : null;
  const pagination = paginationRegion?.querySelector("n-pagination") ?? null;
  const tabsRegion = navigation === "tabs"
    ? directChild(root, "[data-carousel-navigation]")
    : null;
  const tabs = tabsRegion?.querySelector("n-tabs") ?? null;
  const viewport = navigation === "tabs"
    ? tabs?.querySelector("[data-carousel-viewport]") ?? null
    : directChild(root, "[data-carousel-viewport]");
  const slides = [...(viewport?.children ?? [])]
    .filter(child => child.matches?.("[data-carousel-slide]"));
  const items = navigation === "tabs" && tabs ? tabIds(tabs) : [];
  const window = root.ownerDocument.defaultView;

  if (!viewport || slides.length === 0 || !window
    || (navigation === "pagination" && !pagination)
    || (navigation === "tabs" && (!tabs || items.length !== slides.length
      || new Set(items).size !== items.length))) {
    return noopController();
  }

  const arrowsEnabled = options.arrows ?? root.hasAttribute("data-arrows");
  if (arrowsEnabled && !ensureButton(window)) return noopController();

  root[ACTIVE_MOUNT]?.();

  const originalRootId = root.getAttribute("id");
  const originalSlideIds = slides.map(slide => slide.getAttribute("id"));
  const originalSlideState = slides.map(slide => ({
    position: slide.getAttribute("data-slide"),
    ariaHidden: slide.getAttribute("aria-hidden"),
    inert: slide.getAttribute("inert"),
  }));
  const originalPagination = pagination ? {
    href: pagination.getAttribute("href"),
    page: pagination.getAttribute("page"),
    pageCount: pagination.getAttribute("page-count"),
  } : null;
  const originalTabsActive = tabs?.getAttribute("active") ?? null;

  if (navigation === "pagination") {
    const existingIdOwner = root.id ? root.ownerDocument.getElementById(root.id) : null;
    const carouselId = !root.id || (existingIdOwner && existingIdOwner !== root)
      ? uniqueCarouselId(root.ownerDocument)
      : root.id;
    root.id = carouselId;
    slides.forEach((slide, index) => {
      slide.id = `${carouselId}-slide-${index + 1}`;
    });
    pagination.setAttribute("href", `#${carouselId}-slide-{page}`);
  }

  let destroyed = false;
  let frame = 0;
  let pendingPage = null;
  let pointerGesture = null;
  let suppressSlideClick = false;
  const listeners = [];
  const on = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  };
  const currentPage = () => {
    if (navigation === "pagination") return pageValue(pagination, slides.length);
    const active = tabs.getAttribute("active") ?? tabs.active;
    const index = items.indexOf(normalizedTabId(active));
    return index >= 0 ? index + 1 : 1;
  };
  const arrows = arrowsEnabled ? root.ownerDocument.createElement("div") : null;
  const arrowButtons = [];
  if (arrows) {
    arrows.className = "carousel__arrows";
    for (const [direction, label, icon] of [
      [-1, "Previous slide", "chevron_left"],
      [1, "Next slide", "chevron_right"],
    ]) {
      const button = root.ownerDocument.createElement("n-button");
      button.setAttribute("type", "button");
      button.setAttribute("size", "18");
      button.setAttribute("surface", "outlined");
      button.setAttribute("slots", "icon-only");
      button.setAttribute("icon", icon);
      button.setAttribute("aria-label", label);
      on(button, "click", () => {
        const page = currentPage() + direction;
        if (page >= 1 && page <= slides.length) goTo(page);
      });
      arrows.append(button);
      arrowButtons.push(button);
    }
    root.append(arrows);
  }
  const syncArrows = page => {
    if (!arrows || destroyed) return;
    restoreAttribute(arrowButtons[0], "hidden", page === 1 ? "" : null);
    restoreAttribute(arrowButtons[1], "hidden", page === slides.length ? "" : null);
    const rootRect = root.getBoundingClientRect();
    const viewportRect = viewport.getBoundingClientRect();
    // CSS fixes the controls to the container edges. The viewport center keeps
    // their height stable across media sizes while excluding navigation.
    arrows.style.top = `${viewportRect.top - rootRect.top - root.clientTop + viewportRect.height / 2}px`;
  };
  const setSlideStates = page => {
    const activeIndex = page - 1;
    slides.forEach((slide, index) => {
      slide.setAttribute("data-slide", slidePosition(index, activeIndex));
      // Visible previews remain operable, including their own links/buttons.
      // Only slides outside the visible Tabs presentation leave the focus order.
      const visible = index === activeIndex
        || (slideView === "peek" && Math.abs(index - activeIndex) === 1);
      if (visible) {
        slide.removeAttribute("aria-hidden");
        slide.removeAttribute("inert");
      } else {
        slide.setAttribute("aria-hidden", "true");
        slide.setAttribute("inert", "");
      }
    });
  };
  const setPage = page => {
    if (destroyed) return currentPage();
    const bounded = Math.min(slides.length, Math.max(1, Math.round(Number(page) || 1)));
    syncArrows(bounded);
    if (navigation === "tabs") {
      const active = items[bounded - 1];
      if (tabs.getAttribute("active") !== active) tabs.setAttribute("active", active);
      setSlideStates(bounded);
      return bounded;
    }
    const value = String(bounded);
    if (pagination.getAttribute("page") !== value) pagination.setAttribute("page", value);
    slides.forEach((slide, index) => {
      slide.setAttribute("data-slide", slidePosition(index, bounded - 1));
    });
    return bounded;
  };
  const goTo = (page, animate = true) => {
    if (destroyed) return;
    const bounded = Math.min(slides.length, Math.max(1, Math.round(Number(page) || 1)));
    const slide = slides[bounded - 1];
    if (!slide) return;
    if (navigation === "tabs") {
      setPage(bounded);
      return;
    }
    const viewportRect = viewport.getBoundingClientRect();
    const slideRect = slide.getBoundingClientRect();
    const slideOffset = slideView === "peek"
      ? (slideRect.left + slideRect.width / 2) - (viewportRect.left + viewportRect.width / 2)
      : slideRect.left - viewportRect.left;
    setPage(bounded);
    // Read the resolved --move-300 transition so app and OS reduced-motion
    // preferences also disable the browser's native smooth scrolling.
    const motionEnabled = window.getComputedStyle(slide).transitionDuration
      .split(",").some(duration => Number.parseFloat(duration) > 0);
    pendingPage = Math.abs(slideOffset) > 1 ? bounded : null;
    viewport.scrollTo({
      left: viewport.scrollLeft + slideOffset,
      behavior: animate && motionEnabled ? "smooth" : "instant",
    });
  };
  const syncFromViewport = () => {
    if (destroyed) return;
    const viewportRect = viewport.getBoundingClientRect();
    const viewportAnchor = slideView === "peek"
      ? viewportRect.left + viewportRect.width / 2
      : viewportRect.left;
    let nearestPage = 1;
    let nearestDistance = Number.POSITIVE_INFINITY;
    slides.forEach((slide, index) => {
      const slideRect = slide.getBoundingClientRect();
      const slideAnchor = slideView === "peek"
        ? slideRect.left + slideRect.width / 2
        : slideRect.left;
      const distance = Math.abs(slideAnchor - viewportAnchor);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestPage = index + 1;
      }
    });
    // Intermediate scroll positions must not replace the requested page:
    // rapid Next/Previous clicks should continue from the latest selection.
    if (pendingPage !== null) return;
    setPage(nearestPage);
  };
  const scheduleSync = () => {
    if (frame || destroyed) return;
    if (typeof window.requestAnimationFrame !== "function") {
      syncFromViewport();
      return;
    }
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      syncFromViewport();
    });
  };
  const onPaginationClick = event => {
    if (event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.composedPath?.().find(node => node?.matches?.("a.pagination__link"))
      ?? event.target?.closest?.("a.pagination__link");
    if (!anchor || anchor.getAttribute("aria-disabled") === "true"
      || anchor.hasAttribute("data-disabled")) return;

    let page = Number(anchor.textContent.trim());
    if (anchor.classList.contains("pagination__link--previous")) page = currentPage() - 1;
    if (anchor.classList.contains("pagination__link--next")) page = currentPage() + 1;
    if (!Number.isFinite(page)) return;

    event.preventDefault();
    goTo(page);
  };
  const onTabsChange = event => {
    const index = items.indexOf(normalizedTabId(event.detail?.active));
    if (index >= 0) setPage(index + 1);
  };

  const onSlideClick = event => {
    if (event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (suppressSlideClick && event.detail !== 0) {
      suppressSlideClick = false;
      return;
    }
    const path = event.composedPath?.() ?? [];
    const slide = path.find(node => slides.includes(node))
      ?? event.target?.closest?.("[data-carousel-slide]");
    const index = slides.indexOf(slide);
    if (index < 0 || index + 1 === currentPage()) return;
    if (navigation === "tabs" && (slideView === "single"
      || Math.abs(index + 1 - currentPage()) !== 1)) return;

    // Inspect the composed path so controls inside custom-element shadow roots
    // keep their own action. A regular Media image is still a slide target.
    const contentPath = path.length ? path.slice(0, path.indexOf(slide)) : [];
    if (contentPath.some(node => node?.matches?.(interactiveSelector) || node?.isContentEditable)
      || event.target?.closest?.(interactiveSelector)?.closest?.("[data-carousel-slide]")) return;

    goTo(index + 1);
  };
  const recordPointerMovement = event => {
    if (!pointerGesture || event.pointerId !== pointerGesture.id) return;
    if (Math.hypot(event.clientX - pointerGesture.x, event.clientY - pointerGesture.y) > 8
      || Math.abs(viewport.scrollLeft - pointerGesture.scrollLeft) > 1) {
      pointerGesture.moved = true;
    }
  };
  on(viewport, "pointerdown", event => {
    if (event.button !== 0 || event.isPrimary === false) return;
    suppressSlideClick = false;
    pointerGesture = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      scrollLeft: viewport.scrollLeft, moved: false,
    };
  }, { passive: true });
  on(viewport, "pointermove", recordPointerMovement, { passive: true });
  on(window, "pointerup", event => {
    if (!pointerGesture || event.pointerId !== pointerGesture.id) return;
    recordPointerMovement(event);
    suppressSlideClick = pointerGesture.moved;
    pointerGesture = null;
  }, { passive: true });
  on(window, "pointercancel", event => {
    if (!pointerGesture || event.pointerId !== pointerGesture.id) return;
    suppressSlideClick = true;
    pointerGesture = null;
  }, { passive: true });
  on(viewport, "click", onSlideClick);

  let initialPage;
  if (navigation === "pagination") {
    pagination.setAttribute("page-count", String(slides.length));
    initialPage = setPage(pageValue(pagination, slides.length));
    on(viewport, "scroll", () => {
      if (pointerGesture && Math.abs(viewport.scrollLeft - pointerGesture.scrollLeft) > 1) {
        pointerGesture.moved = true;
      }
      scheduleSync();
    }, { passive: true });
    on(viewport, "scrollend", () => {
      pendingPage = null;
      scheduleSync();
    });
    const releaseSelection = () => { pendingPage = null; };
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      on(viewport, type, releaseSelection, { passive: true });
    }
    on(pagination, "click", onPaginationClick);
  } else {
    initialPage = currentPage();
    setPage(initialPage);
    on(tabs, "tabs-change", onTabsChange);
  }

  const arrowObserver = arrows && typeof window.ResizeObserver === "function"
    ? new window.ResizeObserver(() => syncArrows(currentPage())) : null;
  if (arrowObserver) {
    arrowObserver.observe(viewport);
    slides.forEach(slide => arrowObserver.observe(slide));
  }
  if (arrows) on(viewport, "load", () => syncArrows(currentPage()), true);

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    if (navigation === "pagination") {
      viewport.scrollTo({ left: viewport.scrollLeft, behavior: "instant" });
    }
    if (frame && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(frame);
    }
    frame = 0;
    listeners.splice(0).forEach(remove => remove());
    arrowObserver?.disconnect();
    arrows?.remove();
    if (navigation === "pagination") {
      restoreAttribute(root, "id", originalRootId);
      slides.forEach((slide, index) => restoreAttribute(slide, "id", originalSlideIds[index]));
      restoreAttribute(pagination, "href", originalPagination.href);
      restoreAttribute(pagination, "page", originalPagination.page);
      restoreAttribute(pagination, "page-count", originalPagination.pageCount);
    } else {
      restoreAttribute(tabs, "active", originalTabsActive);
    }
    slides.forEach((slide, index) => {
      restoreAttribute(slide, "data-slide", originalSlideState[index].position);
      if (navigation === "tabs") {
        restoreAttribute(slide, "aria-hidden", originalSlideState[index].ariaHidden);
        restoreAttribute(slide, "inert", originalSlideState[index].inert);
      }
    });
    if (root[ACTIVE_MOUNT] === destroy) delete root[ACTIVE_MOUNT];
  };
  root[ACTIVE_MOUNT] = destroy;

  if (navigation === "pagination") goTo(initialPage, false);

  const controller = {
    goTo,
    previous: () => goTo(currentPage() - 1),
    next: () => goTo(currentPage() + 1),
    destroy,
  };

  return controller;
}
