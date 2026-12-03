/**
 * Roving tabindex over the native controls inside light-DOM hosts.
 *
 * A composite widget (Toolbar, a Tree row's actions) is one tab stop: only the
 * current control stays in the tab order, and the arrow keys or the owner move
 * between the rest. nanaOS hosts render their native control in light DOM
 * (`n-button` → `button`), so the owner finds those natives and takes the
 * others out of the tab order with `tabindex="-1"`. The value the control had
 * is kept on `data-roving-tabindex` and put back when the control becomes the
 * tab stop again or the owner releases it; a host re-render keeps both, because
 * no host binds `tabindex` on an enabled control.
 */
const CONTROL_SELECTOR = 'button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]';
const MARK = "data-roving-tabindex";

const visible = (element: HTMLElement): boolean =>
  typeof element.checkVisibility === "function" ? element.checkVisibility({ visibilityProperty: true }) : element.offsetParent !== null;

/**
 * The controls a person can move to, in document order: enabled, rendered, and
 * a tab stop of their own (a control the roving already holds counts; an
 * author's `tabindex="-1"` does not).
 */
export function rovingControls(root: ParentNode, skip?: (element: HTMLElement) => boolean): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)).filter((element) => {
    if (element.matches(":disabled") || element.getAttribute("aria-hidden") === "true") return false;
    if (element.tabIndex < 0 && !element.hasAttribute(MARK)) return false;
    if (skip?.(element)) return false;
    return visible(element);
  });
}

/** Puts a control in the tab order, or takes it out and remembers what it had. */
export function setTabStop(element: HTMLElement, tabStop: boolean): void {
  if (tabStop) {
    if (!element.hasAttribute(MARK)) return;
    const authored = element.getAttribute(MARK);
    if (authored) element.setAttribute("tabindex", authored);
    else element.removeAttribute("tabindex");
    element.removeAttribute(MARK);
    return;
  }
  if (!element.hasAttribute(MARK)) element.setAttribute(MARK, element.getAttribute("tabindex") ?? "");
  if (element.getAttribute("tabindex") !== "-1") element.setAttribute("tabindex", "-1");
}

/** Makes one control the tab stop among its peers. */
export function roveTabStop(controls: readonly HTMLElement[], current: HTMLElement | null): void {
  for (const control of controls) setTabStop(control, control === current);
}

/** Gives every control its own tab stop back (the owner disconnects or stops roving). */
export function releaseTabStops(root: ParentNode): void {
  for (const element of Array.from(root.querySelectorAll<HTMLElement>(`[${MARK}]`))) setTabStop(element, true);
}
