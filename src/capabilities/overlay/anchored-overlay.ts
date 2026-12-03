// =============================================================================
// Anchored overlay capability — shared surface lifecycle for Popover and
// Hover Card.
//
// The controller owns geometry, viewport collision correction, resize/scroll
// tracking, dismissal, and presence coordination. Components keep their own
// activation and accessibility contracts (click/dialog-like for Popover,
// hover/focus/supplemental for Hover Card).
//
// A positioner that declares popover="manual" is promoted to the native top
// layer while it is visible, so it anchors in viewport coordinates and is not
// clipped inside a transformed or scrolling ancestor such as a Popover panel.
// It stays in place in the DOM: events, focus order, outside-press
// containment, and inherited tokens are unchanged. It is shown after the
// enter presence attribute is set and hidden only after the exit finishes.
//
// Right to left is read from the positioner's directionality (`:dir(rtl)`),
// as the anchored surface's CSS reads it: start and end on the top and bottom
// sides follow the reading direction (positioning.ts).
// =============================================================================

import {
  applyEnterPresence,
  startExitPresence,
  type ExitPresenceStyleHandle,
  type PresenceStyleHandle,
} from "../motion/presence-style";
import {
  anchorPositionStyle,
  isEmptyPositionStyle,
  samePositionStyle,
  type AnchorPlacement,
  type OverlayPositionStyle,
} from "./positioning";
import {
  installDismiss,
  type DismissHandle,
  type DismissOptions,
  type DismissReason,
} from "./dismiss";

/**
 * What the popup anchors to: an element, or a stand-in that reports a
 * rectangle in viewport coordinates (a caret, a text selection).
 */
export type AnchoredOverlayAnchor = HTMLElement | { getBoundingClientRect(): DOMRect };

export type AnchoredOverlayControllerOptions = {
  host: HTMLElement;
  getAnchor(): AnchoredOverlayAnchor | null;
  getPositioner(): HTMLElement | null;
  getPopup(): HTMLElement | null;
  getPlacement(): AnchorPlacement;
  getOpen(): boolean;
  onVisibleChange(visible: boolean): void;
  onPositionChange(style: OverlayPositionStyle): void;
  onDismiss?(reason: DismissReason, event: Event): void;
  dismiss?: DismissOptions;
  matchWidth?: boolean;
  /** A token name, false for none, or a function that names one each time the popup is placed. */
  collisionPaddingProperty?: string | false | (() => string | false);
};

export type AnchoredOverlayController = {
  connect(): void;
  disconnect(): void;
  afterRender(): void;
  prepareOpen(): void;
  syncOpen(): void;
  syncPlacement(): void;
  requestPositionSync(): void;
};

type PendingPresence = "enter" | "exit" | null;

function placementParts(placement: AnchorPlacement): {
  side: "top" | "right" | "bottom" | "left";
  align: "start" | "center" | "end";
} {
  const [side, align = "center"] = placement.split("-") as [
    "top" | "right" | "bottom" | "left",
    "start" | "center" | "end",
  ];
  return { side, align };
}

function oppositeSide(
  side: "top" | "right" | "bottom" | "left",
): "top" | "right" | "bottom" | "left" {
  if (side === "top") return "bottom";
  if (side === "bottom") return "top";
  if (side === "left") return "right";
  return "left";
}

function offsetPositionStyle(
  style: OverlayPositionStyle,
  offset: { x: number; y: number },
): OverlayPositionStyle {
  const next = { ...style };
  const left = Number.parseFloat(style.left ?? "");
  const top = Number.parseFloat(style.top ?? "");

  if (Number.isFinite(left) && offset.x !== 0) next.left = `${left + offset.x}px`;
  if (Number.isFinite(top) && offset.y !== 0) next.top = `${top + offset.y}px`;

  return next;
}

// Whether an element reads right to left, as `:dir(rtl)` says in CSS.
function readsRightToLeft(element: Element, win: Window): boolean {
  try {
    return element.matches(":dir(rtl)");
  } catch {
    return win.getComputedStyle(element).direction === "rtl";
  }
}

class AnchoredOverlayControllerImpl implements AnchoredOverlayController {
  private readonly options: AnchoredOverlayControllerOptions;
  private connected = false;
  private openState: boolean;
  private visible: boolean;
  private requestedPlacement: AnchorPlacement;
  private resolvedPlacement: AnchorPlacement;
  private pendingPresence: PendingPresence = null;
  private positionStyle: OverlayPositionStyle = {};
  private basePositionStyle: OverlayPositionStyle = {};
  private collisionOffset = { x: 0, y: 0 };
  private dismissHandle: DismissHandle | null = null;
  private enterHandle: PresenceStyleHandle | null = null;
  private exitHandle: ExitPresenceStyleHandle | null = null;
  private positionFrame = 0;
  private collisionFrame = 0;
  private resizeObserver: ResizeObserver | null = null;
  private observedAnchor: AnchoredOverlayAnchor | null = null;
  private observedPositioner: HTMLElement | null = null;

  constructor(options: AnchoredOverlayControllerOptions) {
    this.options = options;
    this.openState = options.getOpen();
    this.visible = this.openState;
    this.requestedPlacement = options.getPlacement();
    this.resolvedPlacement = this.requestedPlacement;
  }

  connect(): void {
    if (this.connected) return;
    this.connected = true;

    const win = this.window();
    win?.addEventListener("resize", this.requestPositionSync);
    win?.addEventListener("scroll", this.requestPositionSync, true);

    this.refreshObservedElements();
    this.syncDismiss();
    if (this.openState) {
      this.syncBasePosition(true);
      this.requestCollisionSync();
    }
    this.syncTopLayer();
  }

  disconnect(): void {
    if (!this.connected) return;
    this.connected = false;
    this.syncTopLayer();

    const win = this.window();
    win?.removeEventListener("resize", this.requestPositionSync);
    win?.removeEventListener("scroll", this.requestPositionSync, true);
    if (this.positionFrame) win?.cancelAnimationFrame(this.positionFrame);
    if (this.collisionFrame) win?.cancelAnimationFrame(this.collisionFrame);
    this.positionFrame = 0;
    this.collisionFrame = 0;

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.observedAnchor = null;
    this.observedPositioner = null;

    this.releaseDismiss();
    this.releaseEnter();
    this.releaseExit();
  }

  afterRender(): void {
    if (!this.connected) return;
    this.refreshObservedElements();
    this.applyResolvedPlacement();

    const pending = this.pendingPresence;
    this.pendingPresence = null;

    if (pending === "enter") {
      this.releaseExit();
      this.releaseEnter();
      const popup = this.options.getPopup();
      if (popup) this.enterHandle = applyEnterPresence(popup);
      // The starting attribute is set first, so promotion keeps the enter fade.
      this.syncTopLayer();
      this.requestCollisionSync();
      return;
    }

    if (pending === "exit") {
      this.releaseEnter();
      this.releaseExit();
      const popup = this.options.getPopup();
      if (!popup) {
        this.finishClose();
        return;
      }

      const handle = startExitPresence(popup);
      this.exitHandle = handle;
      void handle.finished.then(() => {
        if (this.exitHandle !== handle) return;
        this.exitHandle = null;
        this.finishClose();
      });
      return;
    }

    this.syncTopLayer();
    if (this.openState) this.requestCollisionSync();
  }

  prepareOpen(): void {
    this.syncBasePosition(true);
  }

  syncOpen(): void {
    const next = this.options.getOpen();
    const changed = next !== this.openState;
    this.openState = next;
    this.syncDismiss();

    if (next) {
      this.releaseExit();
      this.syncBasePosition(changed);

      if (!this.visible) {
        this.visible = true;
        this.options.onVisibleChange(true);
      }
      if (changed) this.pendingPresence = "enter";
      this.requestCollisionSync();
      return;
    }

    this.releaseEnter();
    if (this.visible && changed) {
      this.pendingPresence = "exit";
      return;
    }

    if (!this.visible) this.clearPosition();
  }

  syncPlacement(): void {
    if (!this.openState && !this.visible) return;
    this.syncBasePosition(true);
    this.requestCollisionSync();
  }

  requestPositionSync = (): void => {
    const win = this.window();
    if (!win || (!this.openState && !this.visible)) return;
    if (this.positionFrame) win.cancelAnimationFrame(this.positionFrame);
    this.positionFrame = win.requestAnimationFrame(() => {
      this.positionFrame = 0;
      this.syncPositionNow();
      this.requestCollisionSync();
    });
  };

  private window(): Window | null {
    return this.options.host.ownerDocument.defaultView;
  }

  private syncPositionNow(): void {
    if (!this.openState && !this.visible) {
      this.clearPosition();
      return;
    }
    this.syncBasePosition(false);
  }

  private direction(): "ltr" | "rtl" {
    const win = this.window();
    const element = this.options.getPositioner() ?? this.options.host;
    return win && readsRightToLeft(element, win) ? "rtl" : "ltr";
  }

  private syncBasePosition(resetPlacement: boolean): void {
    const anchor = this.options.getAnchor();
    if (!anchor) return;

    const requestedPlacement = this.options.getPlacement();
    if (
      resetPlacement ||
      requestedPlacement !== this.requestedPlacement
    ) {
      this.requestedPlacement = requestedPlacement;
      this.resolvedPlacement = requestedPlacement;
    }
    this.applyResolvedPlacement();

    const next: OverlayPositionStyle = {
      position: "fixed",
      ...anchorPositionStyle(anchor, {
        placement: this.resolvedPlacement,
        matchWidth: this.options.matchWidth ?? false,
        direction: this.direction(),
      }),
    };
    this.basePositionStyle = next;
    this.collisionOffset = { x: 0, y: 0 };
    this.setPositionStyle(next);
  }

  private requestCollisionSync(): void {
    const win = this.window();
    if (!win || (!this.openState && !this.visible)) return;
    if (this.collisionFrame) win.cancelAnimationFrame(this.collisionFrame);
    this.collisionFrame = win.requestAnimationFrame(() => {
      this.collisionFrame = 0;
      this.syncCollision();
    });
  }

  private syncCollision(): void {
    const win = this.window();
    const anchor = this.options.getAnchor();
    const positioner = this.options.getPositioner();
    if (
      !win ||
      !anchor ||
      !positioner ||
      !positioner.hasAttribute("data-open")
    ) {
      return;
    }

    const rect = positioner.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const anchorRect = anchor.getBoundingClientRect();
    const anchorVisibleInline =
      anchorRect.right > 0 && anchorRect.left < win.innerWidth;
    const anchorVisibleBlock =
      anchorRect.bottom > 0 && anchorRect.top < win.innerHeight;
    const padding = this.collisionPadding();
    const nextPlacement = this.collisionPlacement(
      anchorRect,
      rect,
      padding,
      win,
    );
    if (nextPlacement !== this.resolvedPlacement) {
      this.resolvedPlacement = nextPlacement;
      this.applyResolvedPlacement();
      this.syncBasePosition(false);
      this.requestCollisionSync();
      return;
    }

    const { side } = placementParts(this.resolvedPlacement);
    const availableWidth = Math.max(0, win.innerWidth - padding * 2);
    const availableHeight = Math.max(0, win.innerHeight - padding * 2);
    const baseRect = {
      left: rect.left - this.collisionOffset.x,
      right: rect.right - this.collisionOffset.x,
      top: rect.top - this.collisionOffset.y,
      bottom: rect.bottom - this.collisionOffset.y,
    };
    let x = 0;
    let y = 0;

    if (
      anchorVisibleInline &&
      (side === "top" || side === "bottom")
    ) {
      if (rect.width > availableWidth || baseRect.left < padding) {
        x = padding - baseRect.left;
      } else if (baseRect.right > win.innerWidth - padding) {
        x = win.innerWidth - padding - baseRect.right;
      }
    }

    if (
      anchorVisibleBlock &&
      (side === "left" || side === "right")
    ) {
      if (rect.height > availableHeight || baseRect.top < padding) {
        y = padding - baseRect.top;
      } else if (baseRect.bottom > win.innerHeight - padding) {
        y = win.innerHeight - padding - baseRect.bottom;
      }
    }

    this.collisionOffset = { x, y };
    this.setPositionStyle(
      offsetPositionStyle(this.basePositionStyle, this.collisionOffset),
    );
  }

  private collisionPlacement(
    anchorRect: DOMRect,
    positionerRect: DOMRect,
    padding: number,
    win: Window,
  ): AnchorPlacement {
    const { side: preferredSide, align } = placementParts(
      this.requestedPlacement,
    );
    const fallbackSide = oppositeSide(preferredSide);
    const available = (
      side: "top" | "right" | "bottom" | "left",
    ): number => {
      if (side === "top") return anchorRect.top - padding;
      if (side === "bottom") {
        return win.innerHeight - padding - anchorRect.bottom;
      }
      if (side === "left") return anchorRect.left - padding;
      return win.innerWidth - padding - anchorRect.right;
    };
    const required =
      preferredSide === "top" || preferredSide === "bottom"
        ? positionerRect.height
        : positionerRect.width;
    const preferredAvailable = available(preferredSide);
    const fallbackAvailable = available(fallbackSide);
    const resolvedSide =
      preferredAvailable >= required ||
      preferredAvailable >= fallbackAvailable
        ? preferredSide
        : fallbackSide;

    return `${resolvedSide}-${align}`;
  }

  private applyResolvedPlacement(): void {
    const { side, align } = placementParts(this.resolvedPlacement);
    for (const element of [
      this.options.getPositioner(),
      this.options.getPopup(),
    ]) {
      if (!element) continue;
      element.setAttribute("data-side", side);
      if (align === "center") element.removeAttribute("data-align");
      else element.setAttribute("data-align", align);
    }
  }

  private collisionPadding(): number {
    const option = this.options.collisionPaddingProperty;
    const property = typeof option === "function" ? option() : option;
    if (property === false) return 0;

    const win = this.window();
    if (!win) return 0;
    // Read at the host, so a composition can set the inset a component
    // documents for itself; a token resolves the same there as on the root.
    const value = win
      .getComputedStyle(this.options.host)
      .getPropertyValue(property ?? "--spacing-16");
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private setPositionStyle(next: OverlayPositionStyle): void {
    if (samePositionStyle(this.positionStyle, next)) return;
    this.positionStyle = next;
    this.options.onPositionChange(next);
  }

  private clearPosition(): void {
    this.basePositionStyle = {};
    this.collisionOffset = { x: 0, y: 0 };
    if (isEmptyPositionStyle(this.positionStyle)) return;
    this.setPositionStyle({});
  }

  private finishClose(): void {
    if (this.openState) return;
    this.pendingPresence = null;
    if (this.visible) {
      this.visible = false;
      this.syncTopLayer();
      this.options.onVisibleChange(false);
    }
    this.clearPosition();
  }

  /**
   * Keep a popover="manual" positioner in the top layer exactly while it is
   * visible. Without the Popover API it stays an ordinary fixed positioner.
   * showPopover never receives a source: one makes Firefox loop Tab inside.
   */
  private syncTopLayer(): void {
    const positioner = this.options.getPositioner();
    if (!positioner?.hasAttribute("popover") || typeof positioner.showPopover !== "function") return;
    try {
      const want = this.visible && this.connected && positioner.isConnected;
      if (want === positioner.matches(":popover-open")) return;
      if (want) positioner.showPopover();
      else positioner.hidePopover();
    } catch {
      // A detached or unsupported positioner keeps fixed positioning.
    }
  }

  private syncDismiss(): void {
    this.releaseDismiss();
    if (!this.openState || !this.options.onDismiss) return;
    this.dismissHandle = installDismiss(
      this.options.host,
      this.options.onDismiss,
      this.options.dismiss,
    );
  }

  private releaseDismiss(): void {
    this.dismissHandle?.release();
    this.dismissHandle = null;
  }

  private releaseEnter(): void {
    this.enterHandle?.release();
    this.enterHandle = null;
  }

  private releaseExit(): void {
    const handle = this.exitHandle;
    this.exitHandle = null;
    handle?.release();
  }

  private refreshObservedElements(): void {
    const win = this.window();
    if (!win) return;
    const ResizeObserverConstructor = (
      win as Window & { ResizeObserver?: typeof ResizeObserver }
    ).ResizeObserver;
    if (!ResizeObserverConstructor) return;

    const anchor = this.options.getAnchor();
    const positioner = this.options.getPositioner();
    if (
      this.resizeObserver &&
      anchor === this.observedAnchor &&
      positioner === this.observedPositioner
    ) {
      return;
    }

    this.resizeObserver?.disconnect();
    const observer = new ResizeObserverConstructor(() => this.requestPositionSync());
    this.resizeObserver = observer;
    this.observedAnchor = anchor;
    this.observedPositioner = positioner;
    // A rectangle stand-in has no box to observe: its owner asks for a
    // position sync when the rectangle changes.
    if (anchor && "nodeType" in anchor) observer.observe(anchor);
    if (positioner) observer.observe(positioner);
  }
}

export function createAnchoredOverlayController(
  options: AnchoredOverlayControllerOptions,
): AnchoredOverlayController {
  return new AnchoredOverlayControllerImpl(options);
}
