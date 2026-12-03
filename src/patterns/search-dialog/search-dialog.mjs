import { mountPatternAppearance } from "../pattern-appearance.mjs";
import { mountSearchDialogResults } from "./search-dialog-results.mjs";

// Element bundles inline their own copy of this module. Symbol.for keys are
// shared by every copy, so the latest mount from any copy owns the surfaces
// and the root, and disposes the previous owner instead of binding beside it.
const ACTIVE_DIALOG = Symbol.for("nanaos.search-dialog.dialog.v1");
const ACTIVE_ROOT = Symbol.for("nanaos.search-dialog.root.v1");

// The surface follows the kind: popup is the Dialog, full-page is
// the Drawer. A host that authors both lets this runtime hold the one search
// content in the surface of its kind; a host that renders one surface at a
// time (React) passes that one.
const POPUP_SURFACE = "n-dialog.search-dialog";
const PAGE_SURFACE = "n-drawer.search-dialog";
const SURFACES = `${POPUP_SURFACE}, ${PAGE_SURFACE}`;
const CONTENT = "[data-search-dialog-controlled]";
// full-page owns the Drawer's anatomy: its heading names it from the
// accessibility tree, and the query row's close (or, with dismiss-on-back, the
// browser's Back) dismisses it. Size (fullscreen or fluid-90), side, floating,
// dismiss-on-back and the gestures stay the host's choice.
const PAGE_ANATOMY = { "show-heading": "false", "show-close": "false" };
// The full-page close is an arrow toward the edge the Drawer leaves through,
// never a cross: the query Input's clear is the cross.
const CLOSE_ARROWS = { left: "arrow_back", right: "arrow_forward", top: "arrow_upward", bottom: "arrow_downward" };
// The content's block size above a soft keyboard in full-page, written by the
// runtime while the keyboard shortens the visual viewport.
const VISIBLE_BLOCK_SIZE = "--search-dialog-visible-block-size";

/**
 * Point the full-page close at the Drawer's side and put it at the end of the
 * query row nearest that edge: before the Input for a left Drawer, after it
 * otherwise (a right-to-left row swaps left and right). A close already in
 * place is not moved, so a host that renders the row itself keeps its nodes.
 */
export function placeSearchDialogClose(content, side, { rtl = false } = {}) {
  const close = content?.querySelector?.("[data-search-dialog-close]");
  const toolbar = close?.parentElement;
  if (!toolbar?.matches?.(".search-dialog-dialog__toolbar")) return;
  const edge = Object.hasOwn(CLOSE_ARROWS, side) ? side : "bottom";
  if (close.getAttribute("icon") !== CLOSE_ARROWS[edge]) close.setAttribute("icon", CLOSE_ARROWS[edge]);
  const first = edge === (rtl ? "right" : "left");
  if (first && toolbar.firstElementChild !== close) toolbar.prepend(close);
  else if (!first && toolbar.lastElementChild !== close) toolbar.append(close);
}

const noop = () => {};
// The consumer registers the hosts it authors. Report missing
// registration instead of leaving the surface silently unmounted.
const REGISTRATION_DIAGNOSTIC_DELAY = 5000;

function restoreAttribute(element, name, value) {
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

/**
 * Mount the structural trigger bridge for one authored Search Dialog.
 * Importing this module has no document or window side effects.
 */
export function mountSearchDialog(root, options = {}) {
  if (!root || typeof root !== "object") return noop;
  const previousRoot = root[ACTIVE_ROOT];
  const declared = selector => (root.matches?.(selector) ? root : root.querySelector?.(selector));
  const ownerDocument = options.dialog?.ownerDocument
    ?? declared(SURFACES)?.ownerDocument
    ?? previousRoot?.dialog?.ownerDocument
    ?? (root.nodeType === 9 ? root : root.ownerDocument);
  const linkedId = root.getAttribute?.("data-search-dialog-id") ?? "";
  const linkedDialog = linkedId ? ownerDocument?.getElementById(linkedId) : null;
  // A Dialog portals its host to <body>, so a re-mount finds it through the
  // previous mount; a surface a renderer has since removed is not a candidate.
  const candidates = [options.dialog, declared(POPUP_SURFACE), declared(PAGE_SURFACE), previousRoot?.dialog, previousRoot?.drawer, linkedDialog]
    .filter(node => node?.matches?.(SURFACES) && node.isConnected !== false);
  const dialog = candidates.find(node => node.matches(POPUP_SURFACE)) ?? null;
  const drawer = candidates.find(node => node.matches(PAGE_SURFACE)) ?? null;
  const surfaces = [dialog, drawer].filter(Boolean);
  if (!surfaces.length) return noop;

  previousRoot?.dispose();
  surfaces.forEach(surface => surface[ACTIVE_DIALOG]?.());

  const dialogDocument = surfaces[0].ownerDocument;
  const ownerWindow = dialogDocument?.defaultView;
  const triggers = [...(root.querySelectorAll?.("[data-search-dialog-trigger]") ?? [])];
  if (!dialogDocument || !ownerWindow || !triggers.length) return noop;
  const disposeAppearance = mountPatternAppearance(root, { appearance: options.appearance, childRoots: surfaces });

  const listeners = [];
  const observers = [];
  const controlState = new Map();
  const inputHostState = new Map();
  const registry = ownerWindow.customElements;
  let disposed = false;
  let queryFocusPending = false;
  let disposeResults = noop;
  const on = (target, event, handler, options) => {
    target.addEventListener(event, handler, options);
    listeners.push(() => target.removeEventListener(event, handler, options));
  };

  // The one search content. A closed surface holds it; an open Drawer has
  // portaled it with its viewport, so the mount keeps the node it found.
  const content = surfaces.map(surface => surface.querySelector(CONTENT)).find(Boolean) ?? null;
  const authoredHolder = content ? surfaces.find(surface => surface.contains(content)) ?? null : null;
  let holder = authoredHolder;
  if (drawer) for (const [name, value] of Object.entries(PAGE_ANATOMY)) if (drawer.getAttribute(name) !== value) drawer.setAttribute(name, value);
  const kind = () => (content?.dataset.kind === "full-page" ? "full-page" : "popup");
  let reportedKind = "";
  const surface = () => {
    const wanted = kind() === "full-page" ? drawer : dialog;
    if (!wanted && reportedKind !== kind()) {
      reportedKind = kind();
      console.error(`[nanaos/search-dialog] kind=${kind()} opens an ${kind() === "full-page" ? PAGE_SURFACE : POPUP_SURFACE}; none is mounted, so the search opens in the ${kind() === "full-page" ? "Dialog" : "Drawer"}.`);
    }
    return wanted ?? holder ?? surfaces[0];
  };
  const surfaceOpen = target => target?.open === true || target?.hasAttribute?.("open") === true;
  const isOpen = () => surfaces.some(surfaceOpen);
  const triggerControl = trigger => {
    const inputId = trigger.getAttribute("input-id");
    if (inputId) return dialogDocument.getElementById(inputId);
    return trigger.querySelector("button") ?? trigger;
  };
  const queryInput = () => {
    const queryHost = content?.querySelector("n-input.search-dialog-dialog__query");
    const inputId = queryHost?.getAttribute("input-id");
    return inputId ? dialogDocument.getElementById(inputId) : queryHost?.querySelector("input");
  };
  const rememberControl = control => {
    if (controlState.has(control)) return;
    controlState.set(control, {
      readOnly: control.tagName === "INPUT" ? control.readOnly : null,
      hasReadOnly: control.tagName === "INPUT" ? control.hasAttribute("readonly") : null,
      hasAriaHaspopup: control.getAttribute("aria-haspopup"),
      hasAriaControls: control.getAttribute("aria-controls"),
      hasAriaExpanded: control.getAttribute("aria-expanded"),
    });
  };
  const syncTriggerControls = () => {
    const controlled = surface();
    triggers.forEach(trigger => {
      if (trigger.tagName === "N-INPUT" && registry?.get("n-input")) {
        if (!inputHostState.has(trigger)) inputHostState.set(trigger, trigger.readOnly);
        trigger.readOnly = true;
      }
      const control = triggerControl(trigger);
      if (!control) return;
      rememberControl(control);
      if (control.tagName === "INPUT") control.readOnly = true;
      control.setAttribute("aria-haspopup", "dialog");
      if (controlled?.id) control.setAttribute("aria-controls", controlled.id);
      control.setAttribute("aria-expanded", String(isOpen()));
    });
  };
  const focusQuery = () => {
    const query = queryInput();
    if (!query) return false;
    query.focus({ preventScroll: true });
    return true;
  };
  const armQueryFocus = () => {
    queryFocusPending = true;
    const query = queryInput();
    const active = dialogDocument.activeElement;
    // A late mount can attach after the surface has already completed its
    // initial focus pass. Reconcile that settled state immediately; normal
    // opens wait for the surface's focusin below so its own initial-focus
    // lifecycle remains the single entry point.
    if (isOpen() && query && content?.contains(active)) {
      queryFocusPending = false;
      if (active !== query) focusQuery();
    }
  };
  // The content travels with an open Drawer's portaled viewport, so focus is
  // read on the content, where it lands in either surface.
  const handleContentFocusIn = event => {
    if (!queryFocusPending || !isOpen()) return;
    const query = queryInput();
    if (!query) return;
    queryFocusPending = false;
    if (event.target !== query) focusQuery();
  };
  // The surface a live switch closes hands focus back to its opener once its
  // exit ends, after the new surface has focused the query: return it once.
  let releaseFocusGuard = noop;
  const guardFocus = target => {
    releaseFocusGuard();
    const release = () => {
      dialogDocument.removeEventListener("focusin", handle, true);
      releaseFocusGuard = noop;
    };
    const handle = event => {
      if (!surfaceOpen(target)) return release();
      if (content?.contains(event.target)) return;
      release();
      focusQuery();
    };
    dialogDocument.addEventListener("focusin", handle, true);
    releaseFocusGuard = release;
  };
  // The full-page close follows the Drawer's side, read again when it changes.
  const placeClose = () => {
    if (!drawer || kind() !== "full-page") return;
    const toolbar = content?.querySelector(".search-dialog-dialog__toolbar");
    const rtl = toolbar ? ownerWindow.getComputedStyle(toolbar).direction === "rtl" : false;
    placeSearchDialogClose(content, drawer.getAttribute("side") ?? "bottom", { rtl });
  };
  // full-page: a soft keyboard covers the lower part of the sheet without
  // shrinking the window, so the rows under it cannot be reached. While the
  // visual viewport is shorter than the window at scale 1, the content's
  // visible block size ends at the keyboard's top edge and the result List
  // scrolls above it; the property leaves with the keyboard.
  const viewport = ownerWindow.visualViewport ?? null;
  const fitVisible = () => {
    if (!content) return;
    const shortened = viewport && drawer && surfaceOpen(drawer) && kind() === "full-page"
      && viewport.scale === 1 && viewport.height < ownerWindow.innerHeight - 1;
    if (!shortened) {
      content.style.removeProperty(VISIBLE_BLOCK_SIZE);
      return;
    }
    const top = content.getBoundingClientRect().top;
    content.style.setProperty(VISIBLE_BLOCK_SIZE, `${Math.max(0, Math.round(viewport.offsetTop + viewport.height - top))}px`);
  };
  // Hold the content in the surface of its kind. A kind that changes while
  // the search is open closes one surface and opens the other.
  const place = () => {
    placeClose();
    fitVisible();
    const target = surface();
    if (!content || !holder || !target || target === holder) return;
    const from = holder;
    const wasOpen = surfaceOpen(from);
    try {
      from.removeChild(content);
      target.appendChild(content);
    } catch {
      console.error(`[nanaos/search-dialog] The ${CONTENT} content must be a child of its surface to move between ${POPUP_SURFACE} and ${PAGE_SURFACE}.`);
      return;
    }
    holder = target;
    if (wasOpen) {
      from.open = false;
      armQueryFocus();
      target.open = true;
      guardFocus(target);
    }
    syncTriggerControls();
  };
  const openDialog = () => {
    place();
    armQueryFocus();
    const target = surface();
    if (target && !surfaceOpen(target)) target.open = true;
    syncTriggerControls();
  };
  const closeDialog = () => {
    surfaces.forEach(target => { if (surfaceOpen(target)) target.open = false; });
  };
  const handleKeydown = event => {
    if (event.key !== "Enter" && event.key !== "ArrowDown") return;
    event.preventDefault();
    openDialog();
  };
  const handleSurfaceChange = event => {
    syncTriggerControls();
    fitVisible();
    if (event.detail?.open === true) armQueryFocus();
    else if (!isOpen()) {
      queryFocusPending = false;
      releaseFocusGuard();
    }
  };

  triggers.forEach(trigger => {
    on(trigger, "click", openDialog);
    on(trigger, "keydown", handleKeydown);
  });
  if (content) on(content, "focusin", handleContentFocusIn);
  if (viewport) {
    on(viewport, "resize", fitVisible);
    on(viewport, "scroll", fitVisible);
  }
  if (dialog) on(dialog, "dialog-change", handleSurfaceChange);
  if (drawer) on(drawer, "drawer-change", handleSurfaceChange);

  if (typeof ownerWindow.MutationObserver === "function") {
    const rootObserver = new ownerWindow.MutationObserver(syncTriggerControls);
    rootObserver.observe(root, { childList: true, subtree: true });
    observers.push(rootObserver);
    const surfaceObserver = new ownerWindow.MutationObserver(records => {
      syncTriggerControls();
      if (records.some(record => record.type === "attributes" && record.attributeName === "open" && surfaceOpen(record.target))) armQueryFocus();
    });
    surfaces.forEach(target => surfaceObserver.observe(target, { attributes: true, attributeFilter: ["open"] }));
    observers.push(surfaceObserver);
    if (content) {
      const kindObserver = new ownerWindow.MutationObserver(place);
      kindObserver.observe(content, { attributes: true, attributeFilter: ["data-kind"] });
      observers.push(kindObserver);
    }
    if (content && drawer) {
      const sideObserver = new ownerWindow.MutationObserver(placeClose);
      sideObserver.observe(drawer, { attributes: true, attributeFilter: ["side"] });
      observers.push(sideObserver);
    }
  }
  place();

  let registrationTimer = 0;
  if (registry) {
    const requiredTags = [
      "n-input",
      "n-button",
      ...(dialog ? ["n-dialog"] : []),
      ...(drawer ? ["n-drawer"] : []),
      ...["n-list", "n-toggle", "n-pane-trigger", "n-chip-group", "n-dropdown-menu"].filter(tag => content?.querySelector(tag)),
    ];
    registrationTimer = ownerWindow.setTimeout(() => {
      registrationTimer = 0;
      const missing = requiredTags.filter(tag => !registry.get(tag));
      if (!disposed && missing.length) {
        console.error(`[nanaos/search-dialog] Waiting for unregistered custom elements: ${missing.join(", ")}. Register each host you author (React adapters or nanaos/web-components/<tag>); results stay unmounted until then.`);
      }
    }, REGISTRATION_DIAGNOSTIC_DELAY);
    void Promise.all(requiredTags.map(tag => registry.whenDefined(tag))).then(async () => {
      ownerWindow.clearTimeout(registrationTimer);
      registrationTimer = 0;
      await Promise.all([...(content?.querySelectorAll("n-input, n-list, n-toggle, n-pane-trigger, n-chip-group, n-dropdown-menu") ?? [])].map(host => host.updateComplete));
      if (disposed) return;
      if (content) disposeResults = mountSearchDialogResults(content, { close: closeDialog, id: (dialog ?? drawer).id });
      syncTriggerControls();
      if (isOpen()) armQueryFocus();
    });
  }
  syncTriggerControls();

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    disposeAppearance();
    if (registrationTimer) ownerWindow.clearTimeout(registrationTimer);
    disposeResults();
    listeners.splice(0).forEach(remove => remove());
    observers.splice(0).forEach(observer => observer.disconnect());
    queryFocusPending = false;
    releaseFocusGuard();
    closeDialog();
    content?.style.removeProperty(VISIBLE_BLOCK_SIZE);
    // Hand the content back to the surface the host authored it in.
    if (content && holder && authoredHolder && holder !== authoredHolder) {
      try {
        holder.removeChild(content);
        authoredHolder.appendChild(content);
        holder = authoredHolder;
      } catch { /* The host has already moved or removed it. */ }
    }
    controlState.forEach((state, control) => {
      if (state.readOnly !== null) {
        control.readOnly = state.readOnly;
        if (!state.hasReadOnly) control.removeAttribute("readonly");
      }
      restoreAttribute(control, "aria-haspopup", state.hasAriaHaspopup);
      restoreAttribute(control, "aria-controls", state.hasAriaControls);
      restoreAttribute(control, "aria-expanded", state.hasAriaExpanded);
    });
    inputHostState.forEach((readOnly, host) => { host.readOnly = readOnly; });
    surfaces.forEach(target => { if (target[ACTIVE_DIALOG] === dispose) delete target[ACTIVE_DIALOG]; });
    if (root[ACTIVE_ROOT]?.dispose === dispose) delete root[ACTIVE_ROOT];
  };
  surfaces.forEach(target => { target[ACTIVE_DIALOG] = dispose; });
  root[ACTIVE_ROOT] = { dialog, drawer, dispose };
  return dispose;
}
