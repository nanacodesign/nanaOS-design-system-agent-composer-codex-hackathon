import { prefersReducedMotion, type ReducedMotionMode } from "./reduced-motion";

const STYLE_ID = "nanaos-capability-motion-starting-style";

export const STARTING_STYLE_ENTER_CSS = `
@media (prefers-reduced-motion: no-preference) {
  .callout[data-motion-enter="starting-style"] {
    transition: opacity var(--enter-200), transform var(--enter-200);
  }

  @starting-style {
    .callout[data-motion-enter="starting-style"] {
      opacity: 0;
      transform: translateY(var(--spacing-4));
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .callout[data-motion-enter="starting-style"][data-motion-reduced="instant"] {
    transition-duration: 0ms;
    transform: none;
  }
}
`.trim();

export function installStartingStyleEnter(doc: Document = document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  style.textContent = STARTING_STYLE_ENTER_CSS;
  doc.head.append(style);
}

export function applyStartingStyleEnter(
  element: HTMLElement,
  options: { reducedMotion?: ReducedMotionMode } = {},
): void {
  installStartingStyleEnter(element.ownerDocument);
  const win = element.ownerDocument.defaultView ?? window;
  if (prefersReducedMotion(win, element)) delete element.dataset.motionEnter;
  else element.dataset.motionEnter = "starting-style";
  element.dataset.motionReduced = options.reducedMotion ?? "instant";
}
