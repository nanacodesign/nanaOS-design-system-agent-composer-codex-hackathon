// =============================================================================
// Presence-style motion — Base UI–compatible entry / exit animation hooks.
//
// Components opt into this capability by toggling `[data-starting-style]` on
// open and `[data-ending-style]` during close. CSS rules selected on these
// attributes drive the entry / exit transition; releasing the attribute
// returns the element to its rest state.
// Base UI's presence vocabulary is adopted and covered by the
// structured motion capability.
//
// Application or OS reduced motion skips transient attributes and resolves
// presence immediately.
// =============================================================================

import { observeReducedMotion, prefersReducedMotion } from "./reduced-motion";

export type PresenceStyleHandle = {
  release(): void;
};

export type ExitPresenceStyleHandle = PresenceStyleHandle & {
  finished: Promise<void>;
};

const STARTING_ATTR = "data-starting-style";
const ENDING_ATTR = "data-ending-style";

function timeInMs(value: string): number {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number * (value.trim().endsWith("ms") ? 1 : 1000) : 0;
}

/** Longest computed transition, including repeated delay lists. */
export function getTransitionDurationMs(element: HTMLElement): number {
  const win = element.ownerDocument.defaultView ?? window;
  if (prefersReducedMotion(win, element)) return 0;
  const style = win.getComputedStyle(element);
  if (style.transitionProperty === "none") return 0;
  const durations = style.transitionDuration.split(",").map(timeInMs);
  const delays = style.transitionDelay.split(",").map(timeInMs);
  const properties = style.transitionProperty.split(",");
  return Math.max(0, ...properties.map((property, index) => property.trim() === "none" ? 0
    : durations[index % durations.length] + delays[index % delays.length]));
}

/** Longest finite CSS animation; continuous loops never delay DOM cleanup. */
export function getAnimationDurationMs(element: HTMLElement): number {
  const win = element.ownerDocument.defaultView ?? window;
  if (prefersReducedMotion(win, element)) return 0;
  const style = win.getComputedStyle(element);
  const names = style.animationName.split(",");
  const durations = style.animationDuration.split(",").map(timeInMs);
  const delays = style.animationDelay.split(",").map(timeInMs);
  const iterations = style.animationIterationCount.split(",").map((value) => Number.parseFloat(value));
  return Math.max(0, ...names.map((name, index) => {
    const count = iterations[index % iterations.length];
    if (name.trim() === "none" || !Number.isFinite(count)) return 0;
    return durations[index % durations.length] * count + delays[index % delays.length];
  }));
}

/**
 * Apply the entry animation hook to an element. Sets `[data-starting-style]`
 * synchronously, then removes it on the next animation frame so the CSS
 * transition can run from the starting style to the rest style.
 */
export function applyEnterPresence(element: HTMLElement): PresenceStyleHandle {
  const win = element.ownerDocument.defaultView ?? window;

  if (prefersReducedMotion(win, element)) {
    return { release: () => {} };
  }

  element.setAttribute(STARTING_ATTR, "");

  let cancelled = false;
  let settleFrame: number | null = null;
  const startFrame = win.requestAnimationFrame(() => {
    if (cancelled) return;
    settleFrame = win.requestAnimationFrame(() => {
      if (cancelled) return;
      element.removeAttribute(STARTING_ATTR);
    });
  });

  return {
    release(): void {
      cancelled = true;
      win.cancelAnimationFrame(startFrame);
      if (settleFrame !== null) win.cancelAnimationFrame(settleFrame);
      element.removeAttribute(STARTING_ATTR);
    },
  };
}

/**
 * Start the exit animation hook on an element. The returned handle is
 * cancellable so rapidly reopened overlays can remove the ending state
 * without waiting for the stale exit transition to finish.
 */
export function startExitPresence(
  element: HTMLElement,
  options: { maxDurationMs?: number } = {},
): ExitPresenceStyleHandle {
  const win = element.ownerDocument.defaultView ?? window;

  if (prefersReducedMotion(win, element)) {
    element.removeAttribute(ENDING_ATTR);
    return {
      finished: Promise.resolve(),
      release(): void {},
    };
  }

  element.setAttribute(ENDING_ATTR, "");

  const duration = getTransitionDurationMs(element);
  const maxDuration = options.maxDurationMs ?? duration + 50;

  if (duration === 0) {
    element.removeAttribute(ENDING_ATTR);
    return {
      finished: Promise.resolve(),
      release(): void {},
    };
  }

  let settled = false;
  let timeout = 0;
  let resolveFinished: (() => void) | null = null;
  let preferenceObserver: { release(): void } | null = null;
  const startedAt = win.performance.now();

  const finished = new Promise<void>((resolve) => {
    resolveFinished = resolve;
  });

  const finish = (event?: Event): void => {
    if (event && event.target !== element) return;
    if (event?.type === "transitionend" && win.performance.now() - startedAt + 1 < duration) return;
    if (event?.type === "transitioncancel" && getTransitionDurationMs(element) > 0
      && element.getAnimations().some((animation) => "transitionProperty" in animation && animation.playState === "running")) return;
    if (settled) return;
    settled = true;
    element.removeEventListener("transitionend", finish);
    element.removeEventListener("transitioncancel", finish);
    preferenceObserver?.release();
    if (timeout) win.clearTimeout(timeout);
    element.removeAttribute(ENDING_ATTR);
    resolveFinished?.();
  };

  element.addEventListener("transitionend", finish);
  element.addEventListener("transitioncancel", finish);
  timeout = win.setTimeout(finish, maxDuration);
  preferenceObserver = observeReducedMotion(element, (reduced) => { if (reduced) finish(); });

  return {
    finished,
    release(): void {
      finish();
    },
  };
}

/**
 * Apply the exit animation hook to an element. Sets `[data-ending-style]`
 * synchronously and resolves once the next transitionend on the element
 * fires (or a maximum duration elapses, whichever comes first).
 */
export function applyExitPresence(
  element: HTMLElement,
  options: { maxDurationMs?: number } = {},
): Promise<void> {
  return startExitPresence(element, options).finished;
}
