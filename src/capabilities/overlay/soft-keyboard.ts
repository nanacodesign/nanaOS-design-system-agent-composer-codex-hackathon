import { isKeyboardEntry } from "./focus-trap";

// The overlay carries it while a phone's on-screen keyboard stands at its
// bottom edge.
export const SOFT_KEYBOARD_ATTRIBUTE = "data-soft-keyboard";
// Longer than a soft keyboard takes to lower and the window to grow back. A
// touch screen with a hardware keyboard never resizes, and lets go here.
const SOFT_KEYBOARD_SETTLE_LIMIT_MS = 1000;

export type SoftKeyboardHandle = {
  release(): void;
};

export type SoftKeyboardOptions = {
  /** A keyboard already held for the overlay's entry (holdKeyboard). */
  readonly held?: boolean;
};

/**
 * Mark an overlay while a phone's on-screen keyboard stands at its bottom edge,
 * so the overlay can stop drawing an edge there.
 *
 * A browser that keeps the page above its keyboard (Chrome for iOS) shortens
 * the window while the keyboard is up and gives the height back only after the
 * keyboard has finished lowering. The page cannot paint the strip it gives up,
 * so a full-height sheet shows its bottom corner and border at that strip, and
 * keeps them there, short, through the whole descent before it jumps to full
 * height. A browser that lays the keyboard over the page (Safari) keeps the
 * sheet whole and covers its edge.
 *
 * The mark is set when a text field inside `root` takes focus on a touch screen
 * (hover: none, pointer: coarse), or at once when the overlay opens holding the
 * keyboard. It stays while focus moves between fields. Once focus has left
 * them, it goes on the first resize that gives the height back: the window
 * grows, or the visual viewport reaches the window's bottom again. Without a
 * resize it goes after SOFT_KEYBOARD_SETTLE_LIMIT_MS. Elsewhere this does
 * nothing.
 */
export function installSoftKeyboard(root: HTMLElement, options: SoftKeyboardOptions = {}): SoftKeyboardHandle {
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  if (!view?.matchMedia?.("(hover: none) and (pointer: coarse)").matches) return { release() {} };
  const win: Window = view;
  const viewport = win.visualViewport ?? null;
  let settle: { readonly timer: number; readonly innerHeight: number; readonly visualHeight: number } | null = null;

  const visualHeight = (): number => viewport?.height ?? win.innerHeight;
  const fieldHasFocus = (): boolean => {
    const active = doc.activeElement;
    return isKeyboardEntry(active) && root.contains(active);
  };

  const stopSettle = (): void => {
    if (!settle) return;
    win.clearTimeout(settle.timer);
    win.removeEventListener("resize", handleResize);
    viewport?.removeEventListener("resize", handleResize);
    settle = null;
  };

  const unmark = (): void => {
    stopSettle();
    root.removeAttribute(SOFT_KEYBOARD_ATTRIBUTE);
  };

  const mark = (): void => {
    stopSettle();
    root.setAttribute(SOFT_KEYBOARD_ATTRIBUTE, "");
  };

  // The keyboard is lowering: wait for the height to come back.
  const beginSettle = (): void => {
    if (settle || !root.hasAttribute(SOFT_KEYBOARD_ATTRIBUTE)) return;
    settle = {
      timer: win.setTimeout(unmark, SOFT_KEYBOARD_SETTLE_LIMIT_MS),
      innerHeight: win.innerHeight,
      visualHeight: visualHeight(),
    };
    win.addEventListener("resize", handleResize);
    viewport?.addEventListener("resize", handleResize);
  };

  function handleResize(): void {
    if (!settle) return;
    const grown = win.innerHeight > settle.innerHeight + 1;
    const reaches = visualHeight() >= win.innerHeight - 1 && visualHeight() > settle.visualHeight + 1;
    if (grown || reaches) unmark();
  }

  const handleFocusIn = (event: FocusEvent): void => {
    if (isKeyboardEntry(event.target as Element | null)) mark();
  };

  const handleFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Element | null;
    if (next && root.contains(next) && isKeyboardEntry(next)) return;
    beginSettle();
  };

  root.addEventListener("focusin", handleFocusIn);
  root.addEventListener("focusout", handleFocusOut);

  // A keyboard held through the entry is up before any field inside has
  // focus. If focus never arrives, the mark settles once the hold has had
  // time to hand over.
  let heldCheck: number | null = null;
  if (options.held || fieldHasFocus()) mark();
  if (options.held && !fieldHasFocus()) {
    heldCheck = win.setTimeout(() => {
      heldCheck = null;
      if (!fieldHasFocus()) beginSettle();
    }, SOFT_KEYBOARD_SETTLE_LIMIT_MS * 3);
  }

  return {
    release() {
      if (heldCheck !== null) win.clearTimeout(heldCheck);
      root.removeEventListener("focusin", handleFocusIn);
      root.removeEventListener("focusout", handleFocusOut);
      unmark();
    },
  };
}
