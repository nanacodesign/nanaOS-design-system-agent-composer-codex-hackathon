/**
 * Resize handle: the focusable strip a person drags, or moves with the keys,
 * to resize what sits beside it. Split View's separator, Sidebar's resize
 * bar and the Rich Text Editor's column separator share it, so all move the
 * same way.
 *
 * The handle owns the gesture, not the size. It captures the pointer, reports
 * how far the pointer has travelled along its axis since the press, and turns
 * keys into intents. The host owns the unit (Split View a percent, Sidebar
 * pixels), the bounds, what a closed pane or panel is, and the ARIA values it
 * renders on the strip: role=separator, tabindex=0, aria-orientation,
 * aria-controls, aria-valuenow, aria-valuemin, aria-valuemax.
 *
 *   Arrow keys   one step along the axis, in the direction on screen
 *   Home / End   the host's minimum / maximum
 *   Enter        close or open what the host may close
 *   Double press back to the host's default size
 *
 * A single press does nothing. The look (the line, the grip, `separator`
 * auto or visible) is the SCSS half of this capability (_index.scss).
 */

/**
 * The axis the handle moves along: x moves left and right, y up and down.
 * xy is a corner the keys move along both axes; its pointer side is the
 * host's (Resize Frame's corner is the browser's own grip), so a press on it
 * starts no drag here.
 */
export type ResizeHandleAxis = "x" | "y" | "xy";
/** When the handle's line and grip show. */
export type ResizeHandleSeparator = "auto" | "visible";
/** A key's intent: a step toward the screen's left or top (-1) or right or bottom (1) along x or y, or an end. */
export type ResizeHandleKey = { step: -1 | 1; axis: "x" | "y" } | { to: "home" | "end" };

export const RESIZE_HANDLE_SEPARATORS: readonly ResizeHandleSeparator[] = ["auto", "visible"];

export interface ResizeHandleHost {
  /** The axis the handle moves along now. */
  axis(): ResizeHandleAxis;
  /** Whether the handle may move now. */
  enabled?(): boolean;
  /** A press began a drag. */
  start(event: PointerEvent): void;
  /** The pointer moved: `delta` is its travel along the axis since the press, in pixels on screen (right and down are positive). */
  move(delta: number, event: PointerEvent): void;
  /** The drag ended; `moved` says whether the pointer travelled at all, `cancelled` whether the browser took the pointer away. */
  end(moved: boolean, cancelled: boolean): void;
  /** A key moved the handle; return whether it was used. */
  key(intent: ResizeHandleKey): boolean;
  /** Enter: close or open; return whether it was used. */
  toggle?(): boolean;
  /** A double press: back to the default size. */
  reset?(): void;
  /** The drag began or ended, for the host to render the held state. */
  draggingChanged?(dragging: boolean): void;
}

export const normalizeResizeHandleSeparator = (value: unknown): ResizeHandleSeparator =>
  RESIZE_HANDLE_SEPARATORS.includes(value as ResizeHandleSeparator) ? (value as ResizeHandleSeparator) : "auto";

type Drag = { pointerId: number; origin: number; moved: boolean };

export class ResizeHandleController {
  private drag: Drag | null = null;

  constructor(private readonly host: ResizeHandleHost) {}

  /** Whether a drag is in progress. */
  get dragging(): boolean {
    return this.drag !== null;
  }

  private along(event: PointerEvent): number {
    return this.host.axis() === "x" ? event.clientX : event.clientY;
  }

  readonly pointerdown = (event: PointerEvent): void => {
    if (this.drag || (event.button != null && event.button !== 0)) return;
    if (this.host.axis() === "xy" || (this.host.enabled && !this.host.enabled())) return;
    const handle = event.currentTarget as HTMLElement;
    this.drag = { pointerId: event.pointerId, origin: this.along(event), moved: false };
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      /* capture unsupported: the events still reach the handle while over it */
    }
    // No text selection starts; the handle still takes focus for the keys.
    event.preventDefault();
    handle.focus();
    this.host.start(event);
    this.host.draggingChanged?.(true);
  };

  readonly pointermove = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const delta = this.along(event) - drag.origin;
    if (delta !== 0) drag.moved = true;
    this.host.move(delta, event);
  };

  /** pointerup, pointercancel and lostpointercapture. */
  readonly pointerend = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.drag = null;
    const handle = event.currentTarget as HTMLElement;
    if (handle.hasPointerCapture?.(event.pointerId)) handle.releasePointerCapture(event.pointerId);
    this.host.draggingChanged?.(false);
    this.host.end(drag.moved, event.type === "pointercancel");
  };

  readonly keydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (this.host.enabled && !this.host.enabled()) return;
    const axis = this.host.axis();
    const x = axis !== "y";
    const y = axis !== "x";
    let used = false;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        if (!x) return;
        used = this.host.key({ step: event.key === "ArrowLeft" ? -1 : 1, axis: "x" });
        break;
      case "ArrowUp":
      case "ArrowDown":
        if (!y) return;
        used = this.host.key({ step: event.key === "ArrowUp" ? -1 : 1, axis: "y" });
        break;
      case "Home":
        used = this.host.key({ to: "home" });
        break;
      case "End":
        used = this.host.key({ to: "end" });
        break;
      case "Enter":
        used = this.host.toggle?.() ?? false;
        break;
      default:
        return;
    }
    if (used) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  readonly dblclick = (): void => {
    if (this.host.enabled && !this.host.enabled()) return;
    this.host.reset?.();
  };

  /** The host left the page: forget a drag in progress. */
  disconnect(): void {
    if (!this.drag) return;
    this.drag = null;
    this.host.draggingChanged?.(false);
  }
}
