// =============================================================================
// Back dismiss capability: the browser's Back closes an open overlay.
//
// An overlay that opens pushes one history entry at the same address, so the
// reader's Back (the browser's button, a phone's edge swipe) leaves the overlay
// and not the page. Any other close (Escape, a close button, a backdrop press,
// a swipe) takes that entry off again, so the next Back leaves the page in one
// press. A link that leaves the document from that entry replaces it, so Back
// from the next page returns to the page under the overlay. Nested overlays
// each push their own entry; Back closes the frontmost.
//
// While a traversal leaves an overlay, the page holds its scroll position.
// With history.scrollRestoration "manual", Chrome smooth-scrolls a
// same-document traversal to the address's fragment (/#section), and the
// reader would land somewhere other than where the overlay opened.
//
// Install inside the tap that opens the overlay: browsers skip, on Back, a
// history entry a page added without the reader's activation.
// =============================================================================

export type BackDismissHandle = {
  /**
   * The overlay closed another way. Its history entry is taken off unless a
   * Back already left it or a link is replacing it.
   */
  release(): void;
};

/** history.state key holding the open overlays' tokens, oldest first. */
export const BACK_DISMISS_STATE_KEY = "nanaosOverlays";

// A traversal's scroll is held until it stays put this many frames, or for
// this long at most. Chrome starts the fragment scroll a few frames after the
// popstate, inside the first window.
const HOLD_STEADY_FRAMES = 10;
const HOLD_MAX_MS = 1000;
type Entry = { token: string; onBack: () => void; done: boolean };
type Registry = {
  entries: Entry[];
  // Releases whose traversal is still to run; the listeners stay until then.
  pending: number;
  // A link is replacing the overlay's entry: no traversal may cancel it.
  leaving: boolean;
  release: (() => void) | null;
};

// One registry per window, on globalThis so every bundled copy of this module
// shares it, as the dismiss capability's Escape layers do.
const REGISTRY_KEY = "__nanaosBackDismiss__";
const registries = (): WeakMap<Window, Registry> => {
  const scope = globalThis as unknown as Record<string, WeakMap<Window, Registry> | undefined>;
  return (scope[REGISTRY_KEY] ??= new WeakMap());
};

let tokenCount = 0;
const nextToken = (): string => `${Date.now().toString(36)}-${(tokenCount += 1).toString(36)}`;

function tokensIn(state: unknown): string[] {
  if (!state || typeof state !== "object") return [];
  const tokens = (state as Record<string, unknown>)[BACK_DISMISS_STATE_KEY];
  return Array.isArray(tokens) ? tokens.filter((token): token is string => typeof token === "string") : [];
}

function topToken(state: unknown): string | undefined {
  const tokens = tokensIn(state);
  return tokens[tokens.length - 1];
}

/** Hold the window's scroll offset through a traversal; the reader's own input ends it. */
function holdScroll(win: Window): void {
  const x = win.scrollX;
  const y = win.scrollY;
  const began = win.performance.now();
  const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  let steady = 0;
  let frame = 0;
  let stopped = false;
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    win.cancelAnimationFrame(frame);
    inputs.forEach((type) => win.removeEventListener(type, stop, true));
  };
  const step = (): void => {
    if (stopped) return;
    if (Math.abs(win.scrollX - x) > 1 || Math.abs(win.scrollY - y) > 1) {
      win.scrollTo({ left: x, top: y, behavior: "instant" });
      steady = 0;
    } else {
      steady += 1;
    }
    if (steady >= HOLD_STEADY_FRAMES || win.performance.now() - began > HOLD_MAX_MS) {
      stop();
      return;
    }
    frame = win.requestAnimationFrame(step);
  };
  inputs.forEach((type) => win.addEventListener(type, stop, { capture: true, passive: true }));
  frame = win.requestAnimationFrame(step);
}

/** The address a plain press on this link loads in place of this document, if any. */
function documentLeftFor(event: MouseEvent, win: Window): string | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const target = event.target instanceof Element ? event.target : null;
  const anchor = target?.closest("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return null;
  try {
    const to = new URL(anchor.href, win.location.href);
    if (to.protocol !== "http:" && to.protocol !== "https:") return null;
    const here = new URL(win.location.href);
    const page = new URL(to.href);
    page.hash = "";
    here.hash = "";
    return page.href === here.href ? null : to.href;
  } catch {
    return null;
  }
}

function registryOf(win: Window): Registry {
  const all = registries();
  let registry = all.get(win);
  if (registry) return registry;
  registry = { entries: [], pending: 0, leaving: false, release: null };
  all.set(win, registry);
  return registry;
}

function listen(win: Window, registry: Registry): void {
  if (registry.release) return;
  // Back, or a jump of several entries, closes every overlay whose entry it
  // passed, frontmost first.
  const onPopState = (): void => {
    const open = new Set(tokensIn(win.history.state));
    const left = registry.entries.filter((entry) => !open.has(entry.token)).reverse();
    if (left.length === 0) return;
    holdScroll(win);
    for (const entry of left) {
      entry.done = true;
      registry.entries.splice(registry.entries.indexOf(entry), 1);
      entry.onBack();
    }
    unlistenWhenIdle(registry);
  };
  // A link that leaves the document from an overlay's entry replaces that
  // entry, so the overlay leaves no step in the history behind its page. This
  // listens last, on the window as the press bubbles, so a router or a page
  // transition that takes the press first (preventDefault) keeps it.
  const onClick = (event: MouseEvent): void => {
    if (tokensIn(win.history.state).length === 0) return;
    const to = documentLeftFor(event, win);
    if (!to) return;
    event.preventDefault();
    registry.leaving = true;
    win.location.replace(to);
  };
  win.addEventListener("popstate", onPopState);
  win.addEventListener("click", onClick);
  registry.release = () => {
    win.removeEventListener("popstate", onPopState);
    win.removeEventListener("click", onClick);
  };
}

function unlistenWhenIdle(registry: Registry): void {
  if (registry.entries.length > 0 || registry.pending > 0) return;
  registry.release?.();
  registry.release = null;
  registry.leaving = false;
}

/**
 * Push the overlay's history entry and close it with `onBack` when a Back
 * leaves that entry. Call `release()` when the overlay closes any other way.
 */
export function installBackDismiss(owner: Element, onBack: () => void): BackDismissHandle {
  const win = owner.ownerDocument?.defaultView;
  if (!win?.history) return { release(): void {} };

  const registry = registryOf(win);
  const token = nextToken();
  const state = win.history.state;
  const base = state && typeof state === "object" && !Array.isArray(state) ? state : {};
  win.history.pushState({ ...base, [BACK_DISMISS_STATE_KEY]: [...tokensIn(state), token] }, "");
  const entry: Entry = { token, onBack, done: false };
  registry.entries.push(entry);
  listen(win, registry);

  return {
    release(): void {
      if (entry.done) return;
      entry.done = true;
      const index = registry.entries.indexOf(entry);
      if (index >= 0) registry.entries.splice(index, 1);
      if (topToken(win.history.state) !== token) {
        unlistenWhenIdle(registry);
        return;
      }
      const href = win.location.href;
      // Wait out the press that closed the overlay: a link it carries replaces
      // this entry (a traversal now would cancel that load), and a router that
      // pushes the next page a moment later keeps its entry where it belongs.
      registry.pending += 1;
      win.setTimeout(() => {
        registry.pending -= 1;
        const leaving = registry.leaving;
        unlistenWhenIdle(registry);
        if (leaving || topToken(win.history.state) !== token || win.location.href !== href) return;
        holdScroll(win);
        win.history.back();
      }, 0);
    },
  };
}
