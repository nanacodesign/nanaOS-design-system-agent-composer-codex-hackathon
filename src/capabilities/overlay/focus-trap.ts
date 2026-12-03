// =============================================================================
// Focus trap capability — cycle Tab / Shift+Tab inside a container, manage
// initial and final focus around an overlay's open / close lifecycle.
// =============================================================================

import { MODAL_INERT_EXEMPT_ATTRIBUTE, installModalInert } from "./modal-inert";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "object",
  "embed",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']",
  "audio[controls]",
  "video[controls]",
  "summary",
  "details > summary:first-of-type",
].join(",");

export type FocusTrapHandle = {
  release(): void;
};

export type InitialFocusTarget = "first-tabbable" | "popup" | HTMLElement | null;

function isVisible(element: HTMLElement): boolean {
  if (element.hasAttribute("hidden")) return false;
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (!style) return true;
  if (style.visibility === "hidden" || style.display === "none") return false;
  // Computed display belongs to the control itself, so it stays "inline" or
  // "block" inside an ancestor with display:none. Such a control is not a Tab
  // stop and must not become the first/last endpoint of a modal focus cycle.
  // Descendants of display:contents ancestors still retain their own rects.
  if (element.getClientRects().length === 0) return false;
  // A content-visibility:hidden ancestor (hidden="until-found") skips its
  // subtree's rendering without changing the control's own computed style.
  const visibility = element as HTMLElement & { checkVisibility?: () => boolean };
  if (typeof visibility.checkVisibility === "function" && !visibility.checkVisibility()) return false;
  return true;
}

/**
 * Where focus lands when it is handed to a region, such as the list a bar of
 * actions stood over. Its first control, passing by one whose host is already
 * marked disabled (the native control inside follows a render later); with no
 * control, the first part the region offers for scripted focus (tabindex -1:
 * the message of an empty Table); else null.
 */
export function getFocusLanding(root: HTMLElement): HTMLElement | null {
  const control = getFocusable(root).find((element) => !element.closest("[disabled]"));
  if (control) return control;
  return Array.from(root.querySelectorAll<HTMLElement>('[tabindex="-1"]')).find((element) => isVisible(element) && !element.closest("[inert], [aria-hidden='true'], [disabled]")) ?? null;
}

export function getFocusable(root: HTMLElement): HTMLElement[] {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  // Native selectors such as a[href] still match an explicitly untabbable link.
  // Exclude it before choosing the endpoints of the modal Tab cycle. A control
  // inside an inert subtree (a closed drawer, a backgrounded region) cannot take
  // focus, so focusing it is a silent no-op that would strand initial focus or
  // the Tab cycle; one inside an aria-hidden subtree is hidden from assistive
  // technology and must not receive focus either.
  return candidates.filter((element) => isVisible(element)
    && !element.hasAttribute("aria-hidden")
    && !element.closest("[inert], [aria-hidden='true']")
    && !(element.hasAttribute("tabindex") && element.tabIndex < 0));
}

/**
 * A framed document the person is not in: its window is a frame and
 * the document does not have the focus. A focus() call there would take the
 * keyboard from the page that embeds the frame, so an overlay in it moves no
 * focus until the person enters it. A top-level document is never one, even
 * while its window is not the active window.
 */
export function isFramedWithoutFocus(doc: Document): boolean {
  const win = doc.defaultView;
  if (!win || win.parent === win) return false;
  return !doc.hasFocus();
}

type PendingFocus = { root: HTMLElement; target: Exclude<InitialFocusTarget, null> };

// Modal overlays that opened in a framed document the person was not in, by
// document, newest last; and, by popup, the element the browser had focused
// when the person entered the document and the overlay took the focus from it.
const PENDING_FOCUS = new WeakMap<Document, PendingFocus[]>();
const ENTRY_FOCUS = new WeakMap<HTMLElement, HTMLElement>();
// When the rest of the document is inert, the browser places the
// focus on the popup's first or last control as the person tabs in; on close
// the focus goes back to that edge of the document, so the next Tab or
// Shift+Tab leaves the frame the way they came in.
const ENTRY_EDGE = new WeakMap<HTMLElement, "start" | "end">();

function isOnScreen(root: HTMLElement): boolean {
  return root.isConnected && root.getClientRects().length > 0 && !root.closest("[inert]");
}

// When the document gets the focus (the person tabs into the frame, or
// presses in it), the focus belongs to the newest modal still on screen. Where
// the browser already placed it inside, it stays; outside the popup or on the
// body, the overlay's initial-focus rule applies, and the element it came from
// is where focus returns when the overlay closes.
function deferInitialFocus(root: HTMLElement, target: Exclude<InitialFocusTarget, null>): void {
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  if (!win) return;
  const known = PENDING_FOCUS.get(doc);
  if (known) {
    known.push({ root, target });
    return;
  }
  const pending: PendingFocus[] = [{ root, target }];
  PENDING_FOCUS.set(doc, pending);
  // The frame's window takes the focus before the browser places it on an
  // element (the first or the last tabbable, the pressed control), so the
  // overlay looks once that task is over: one task later, never a poll.
  let queued = 0;
  const queue = (): void => {
    if (!queued) queued = win.setTimeout(settle, 0);
  };
  // A press brings the person in with the pointer: there is no keyboard
  // position to give back, so nothing is recorded and the focus stays in the
  // document when the overlay closes, as after any press.
  let pressed = false;
  const press = (): void => { pressed = true; };
  const settle = (): void => {
    queued = 0;
    if (!doc.hasFocus()) return;
    doc.removeEventListener("focusin", queue, true);
    doc.removeEventListener("pointerdown", press, true);
    win.removeEventListener("focus", queue);
    PENDING_FOCUS.delete(doc);
    const entry = [...pending].reverse().find((item) => isOnScreen(item.root));
    if (!entry) return;
    const active = doc.activeElement as HTMLElement | null;
    if (active && entry.root.contains(active)) {
      if (pressed) return;
      // Tab lands on the popup's first control, Shift+Tab on its last. With
      // one control the direction cannot be told: forwards, the common way in,
      // so Shift+Tab leaves the frame back to the control before it.
      const controls = getFocusable(entry.root);
      if (active === controls[0]) ENTRY_EDGE.set(entry.root, "start");
      else if (active === controls[controls.length - 1]) ENTRY_EDGE.set(entry.root, "end");
      return;
    }
    if (!pressed && active && active !== doc.body && active !== doc.documentElement) ENTRY_FOCUS.set(entry.root, active);
    // A target chosen at opening that has left the popup since falls back.
    const target = entry.target instanceof HTMLElement && !entry.root.contains(entry.target) ? "first-tabbable" : entry.target;
    focusInitial(entry.root, target);
  };
  doc.addEventListener("focusin", queue, true);
  doc.addEventListener("pointerdown", press, true);
  win.addEventListener("focus", queue);
}

/**
 * Move an overlay's initial focus. In a framed document the person is not in
 * it moves none: a modal overlay takes the focus once the person
 * enters the document, and a non-modal one leaves it where the browser puts it.
 */
export function moveInitialFocus(root: HTMLElement, target: InitialFocusTarget): void {
  if (target === null) return;
  if (isFramedWithoutFocus(root.ownerDocument)) {
    if (root.getAttribute("aria-modal") === "true") deferInitialFocus(root, target);
    return;
  }
  focusInitial(root, target);
}

function focusInitial(root: HTMLElement, target: Exclude<InitialFocusTarget, null>): void {
  if (target === "popup") {
    if (!root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
    root.focus();
    return;
  }
  if (target !== "first-tabbable") {
    target.focus();
    return;
  }
  const focusable = getFocusable(root);
  if (focusable.length > 0) {
    focusable[0].focus();
  } else {
    if (!root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
    root.focus();
  }
}

// Fields a phone answers with its on-screen keyboard.
const KEYBOARD_INPUT_TYPES = new Set(["text", "search", "email", "url", "tel", "password", "number"]);
// Longer than any overlay entry, a slow phone's included.
const KEYBOARD_HOLD_LIMIT_MS = 3000;

export function isKeyboardEntry(element: Element | null | undefined): element is HTMLElement {
  if (!element) return false;
  if (element.tagName === "TEXTAREA") return !(element as HTMLTextAreaElement).readOnly;
  if (element.tagName === "INPUT") {
    const input = element as HTMLInputElement;
    return KEYBOARD_INPUT_TYPES.has(input.type) && !input.readOnly;
  }
  return (element as HTMLElement).isContentEditable === true;
}

/**
 * The control an overlay will focus first, read in source order while the
 * overlay is still closed and layout cannot tell its controls apart. A control
 * the author hid, an inert or aria-hidden subtree, a negative tabindex and the
 * overlay's own dismissal (`isDismissal`) are skipped, as getFocusable skips
 * them once the overlay is open.
 */
export function firstFocusInSource(root: HTMLElement, isDismissal: (element: HTMLElement) => boolean): HTMLElement | null {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.find((element) => !isDismissal(element)
    && !(element.hasAttribute("tabindex") && element.tabIndex < 0)
    && !element.closest("[hidden], [inert], [aria-hidden='true']")) ?? null;
}

export type KeyboardHold = {
  /** The element focused before the stand-in: the focus to return on close. */
  readonly origin: Element | null;
  release(): void;
};

/**
 * Keep a phone's on-screen keyboard through an overlay's entry. iOS raises the
 * keyboard only for a focus made inside the tap that asked for it, and an
 * overlay moves its initial focus a frame or more later, once it has entered:
 * the field then holds focus with no keyboard and no caret, and typing reaches
 * nothing until it is tapped again. Called inside the tap, this focuses a
 * stand-in field at once, so the keyboard rises with the overlay; the
 * overlay's own initial focus moves to the real field, the keyboard stays up
 * across the move, and the stand-in goes as it loses focus. Touch screens only
 * (hover: none, pointer: coarse); elsewhere focus never leaves the opener early.
 */
export function holdKeyboard(target: HTMLElement): KeyboardHold | null {
  const doc = target.ownerDocument;
  const win = doc.defaultView;
  if (!doc.body || !win?.matchMedia?.("(hover: none) and (pointer: coarse)").matches) return null;
  // The stand-in's focus would take the keyboard from the page that embeds a
  // frame the person is not in.
  if (isFramedWithoutFocus(doc)) return null;
  const origin = doc.activeElement;
  const standIn = doc.createElement("input");
  standIn.type = target instanceof HTMLInputElement ? target.type : "text";
  standIn.tabIndex = -1;
  standIn.autocomplete = "off";
  // The real field's name, so a screen reader announces the same field twice
  // rather than an unnamed one.
  const name = target.getAttribute("aria-label")
    ?? (target as HTMLInputElement).labels?.[0]?.textContent?.trim()
    ?? target.getAttribute("placeholder");
  if (name) standIn.setAttribute("aria-label", name);
  // In view at the top, so nothing scrolls to reveal it; 16px, so iOS does not
  // zoom to it; invisible and untouchable.
  standIn.style.cssText = "position:fixed;inset-block-start:0;inset-inline-start:0;inline-size:1px;block-size:1px;margin:0;padding:0;border:0;opacity:0;font-size:16px;pointer-events:none;";
  // It holds the focus while the modal opens, so the modal never makes it inert.
  standIn.setAttribute(MODAL_INERT_EXEMPT_ATTRIBUTE, "");
  doc.body.append(standIn);
  standIn.focus({ preventScroll: true });
  let released = false;
  // An overlay that never enters (closed again, or disconnected) still lets go.
  const fallback = win.setTimeout(() => release(), KEYBOARD_HOLD_LIMIT_MS);
  const release = (): void => {
    if (released) return;
    released = true;
    win.clearTimeout(fallback);
    standIn.removeEventListener("blur", release);
    standIn.remove();
  };
  standIn.addEventListener("blur", release);
  return { origin, release };
}

/**
 * Return focus to the overlay's opener on close. The overlay hands focus back
 * only while it still holds it, or while focus is lost to the page: focus the
 * visitor or another overlay has moved elsewhere since stays there. One action
 * that closes a menu and opens a search in the same tap leaves focus in the
 * search, and the menu's later close must not pull it back to the opener.
 */
export function restoreFinalFocus(previous: Element | null, closing: ReadonlyArray<Element | null | undefined> = []): void {
  // An overlay that took the focus when the person entered its frame gives it
  // back to where they entered, not to the document it opened in.
  const entered = closing.map((root) => (root instanceof HTMLElement ? ENTRY_FOCUS.get(root) : undefined)).find(Boolean);
  const edge = closing.map((root) => (root instanceof HTMLElement ? ENTRY_EDGE.get(root) : undefined)).find(Boolean);
  for (const root of closing) {
    if (!(root instanceof HTMLElement)) continue;
    ENTRY_FOCUS.delete(root);
    ENTRY_EDGE.delete(root);
  }
  const doc = previous?.ownerDocument;
  const nothingToReturnTo = !previous || previous === doc?.body || previous === doc?.documentElement;
  if (entered?.isConnected && nothingToReturnTo) previous = entered;
  else if (edge && nothingToReturnTo && doc?.body) {
    const page = getFocusable(doc.body).filter((element) => !closing.some((root) => root?.contains(element)));
    previous = (edge === "start" ? page[0] : page[page.length - 1]) ?? previous;
  }
  if (!previous || !("focus" in previous) || typeof previous.focus !== "function") return;
  if (!previous.isConnected) return;
  // No focus call while the person is not in a framed document.
  if (isFramedWithoutFocus(previous.ownerDocument)) return;
  const active = previous.ownerDocument.activeElement;
  const lost = !active || active === previous.ownerDocument.body || active === previous.ownerDocument.documentElement;
  if (closing.length && !lost && !closing.some((root) => root?.contains(active))) return;
  previous.focus({ preventScroll: true });
}

// The trap focuses only in answer to a Tab pressed inside root, so the person
// is in its document and it never moves focus across documents.
export function installFocusTrap(root: HTMLElement): FocusTrapHandle {
  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Tab") return;

    const focusable = getFocusable(root);
    if (focusable.length === 0) {
      event.preventDefault();
      root.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = root.ownerDocument.activeElement;

    if (event.shiftKey) {
      if (active === first || active === root || !root.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else {
      if (active === last || active === root || !root.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  root.addEventListener("keydown", handleKeyDown);
  // A modal traps Tab and makes everything outside it inert: the
  // trap is what a modal Dialog or Drawer installs while it shows.
  const inert = installModalInert(root);

  return {
    release(): void {
      root.removeEventListener("keydown", handleKeyDown);
      inert.release();
    },
  };
}
