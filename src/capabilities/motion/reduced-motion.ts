export type ReducedMotionMode = "instant";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(win: Window = window, element: Element | null = win.document?.documentElement): boolean {
  return Boolean(win.matchMedia?.(REDUCED_MOTION_QUERY).matches)
    || getMotionPolicy(element).preference !== "system";
}

/** Keep a pending presence operation responsive to live app and OS changes. */
export function observeReducedMotion(element: HTMLElement, listener: (reduced: boolean) => void): { release(): void } {
  const win = element.ownerDocument.defaultView ?? window;
  const query = win.matchMedia?.(REDUCED_MOTION_QUERY);
  let previous = prefersReducedMotion(win, element);
  const update = (): void => {
    const next = prefersReducedMotion(win, element);
    if (next === previous) return;
    previous = next;
    listener(next);
  };
  const Observer = (win as Window & typeof globalThis).MutationObserver;
  const observer = new Observer(update);
  observer.observe(element.ownerDocument.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-motion-preference", "data-motion-inherited-preference"],
  });
  query?.addEventListener("change", update);
  return { release(): void { observer.disconnect(); query?.removeEventListener("change", update); } };
}

export function reducedMotionDuration(mode: ReducedMotionMode): string {
  if (mode === "instant") return "0ms";
  return "var(--enter-200)";
}
import { getMotionPolicy } from "./policy";
