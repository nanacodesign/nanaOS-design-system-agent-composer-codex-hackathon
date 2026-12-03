// =============================================================================
// Rect anchor capability — a floating overlay anchored to a rectangle instead
// of an element.
//
// A consumer that knows where the popup belongs but has no element there (the
// caret or a text selection inside an editor) supplies the rectangle in
// viewport coordinates and updates it while the popup is open. The rectangle
// stands in for the trigger: the anchored-overlay controller places, flips,
// shifts and promotes the popup exactly as it does for an element.
//
// With no trigger, focus is the consumer's: it stays where it was when the
// popup opens, and returns there when the popup closes with focus inside it.
// =============================================================================

/** Viewport coordinates, as getBoundingClientRect() reports them. A caret has no width. */
export type OverlayAnchorRect = {
  x: number;
  y: number;
  width?: number;
  height?: number;
};

/** What the anchored-overlay controller measures: an element, or this stand-in. */
export type VirtualAnchor = {
  getBoundingClientRect(): DOMRect;
};

const finite = (value: unknown): number | null => {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? number : null;
};

/**
 * A rectangle from the property (an object with x, y, width, height: a DOMRect
 * qualifies) or from the attribute (the same object as JSON). Anything without
 * a finite x and y is no rectangle.
 */
export function anchorRectFrom(source: unknown): DOMRect | null {
  let value: unknown = source;
  if (typeof value === "string") {
    if (!value.trim()) return null;
    try { value = JSON.parse(value); } catch { return null; }
  }
  if (!value || typeof value !== "object") return null;
  const rect = value as Record<string, unknown>;
  const x = finite(rect.x);
  const y = finite(rect.y);
  if (x === null || y === null) return null;
  return new DOMRect(x, y, Math.max(0, finite(rect.width) ?? 0), Math.max(0, finite(rect.height) ?? 0));
}

/** One stable stand-in whose rectangle is read each time the controller measures. */
export function createVirtualAnchor(read: () => DOMRect | null): VirtualAnchor {
  return { getBoundingClientRect: () => read() ?? new DOMRect() };
}

export type FocusReturn = {
  /** Remember what holds focus now, and its selection when it is editable text. */
  capture(): void;
  /** Give focus back when it sits inside `container` (or nowhere), then forget. */
  restore(container: HTMLElement): void;
  clear(): void;
  /** The element that held focus when the popup opened, until restore() or clear(). */
  element(): HTMLElement | null;
};

/**
 * Focus return for a popup that has no trigger. The element that held focus
 * when the popup opened (the editable text) gets it back when the popup closes
 * with focus inside it. A contenteditable that comes back without its
 * selection gets the range it had; a selection the browser or the consumer
 * kept or moved inside it stays as it is.
 */
export function createFocusReturn(doc: () => Document): FocusReturn {
  let element: HTMLElement | null = null;
  let range: Range | null = null;
  return {
    capture(): void {
      const active = doc().activeElement;
      element = active instanceof HTMLElement && active !== doc().body ? active : null;
      range = null;
      const selection = doc().getSelection();
      if (element && selection && selection.rangeCount > 0) {
        const current = selection.getRangeAt(0);
        if (element.contains(current.commonAncestorContainer)) range = current.cloneRange();
      }
    },
    restore(container: HTMLElement): void {
      const target = element;
      const saved = range;
      element = null;
      range = null;
      if (!target || !target.isConnected) return;
      const active = doc().activeElement;
      if (active !== target && active && active !== doc().body && !container.contains(active)) return;
      if (active !== target) target.focus({ preventScroll: true });
      const selection = doc().getSelection();
      if (!saved || !selection || !saved.startContainer.isConnected || !saved.endContainer.isConnected) return;
      const kept = selection.rangeCount > 0 && target.contains(selection.getRangeAt(0).commonAncestorContainer);
      if (kept) return;
      selection.removeAllRanges();
      selection.addRange(saved);
    },
    clear(): void {
      element = null;
      range = null;
    },
    element(): HTMLElement | null {
      return element;
    },
  };
}

export type TextPointer = {
  /**
   * Point the text at the popup (aria-controls) and at its active option
   * (aria-activedescendant, removed when `active` is null).
   */
  point(text: HTMLElement, controls: string, active: string | null): void;
  /** Give the text back the two attributes it had before point(), then forget it. */
  release(): void;
};

const POINTER_ATTRIBUTES = ["aria-controls", "aria-activedescendant"] as const;

/**
 * A popup whose options take no focus (a command menu at the caret) is a
 * listbox the focused text points at, as a combobox points at its own: the
 * text keeps focus and a screen reader reads the option aria-activedescendant
 * names as it changes. The text is the consumer's element, so the attributes
 * it had before are put back when the popup closes.
 */
export function createTextPointer(): TextPointer {
  let target: HTMLElement | null = null;
  const saved = new Map<string, string | null>();
  const write = (name: string, value: string | null): void => {
    if (!target) return;
    if (value === null) target.removeAttribute(name);
    else if (target.getAttribute(name) !== value) target.setAttribute(name, value);
  };
  const release = (): void => {
    if (target) for (const name of POINTER_ATTRIBUTES) write(name, saved.get(name) ?? null);
    target = null;
    saved.clear();
  };
  return {
    point(text: HTMLElement, controls: string, active: string | null): void {
      if (text !== target) {
        release();
        target = text;
        for (const name of POINTER_ATTRIBUTES) saved.set(name, text.getAttribute(name));
      }
      write("aria-controls", controls);
      write("aria-activedescendant", active);
    },
    release,
  };
}
