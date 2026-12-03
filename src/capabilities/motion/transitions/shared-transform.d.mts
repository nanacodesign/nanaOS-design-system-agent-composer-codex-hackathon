export type SharedTransformDirection = "forward" | "back";
export type SharedTransformSlot = "hero" | "surface" | "title" | "label" | "year" | "meta" | "description" | "tags";

export interface SharedTransformOptions {
  /** Defaults to the source element's document, then the current document. */
  document?: Document;
  /** Readiness and animation deadline, in milliseconds. Default 10000; not a motion speed. */
  timeoutMs?: number;
}

export interface SharedTransformRequest<Prepared = undefined> {
  /** Selected visible card or detail root. Its marked descendants supply shared parts. */
  source: Element | null;
  direction: SharedTransformDirection;
  /** Fetch/cache data and decode media before capture, while the current view stays visible. */
  prepare?: (signal: AbortSignal) => Prepared | Promise<Prepared>;
  /** Commit the prepared route and history state. Every async adapter must honor signal. */
  commit: (prepared: Prepared, signal: AbortSignal) => void | Promise<void>;
  /** Resolve the rendered destination after commit and ready finish. */
  destination: () => Element | null;
  /** Wait for render, media sizing, and scroll restoration without requestAnimationFrame. */
  ready?: (signal: AbortSignal) => void | Promise<void>;
  /** Heading on forward navigation or original trigger on Back; focus uses preventScroll. */
  focus?: () => HTMLElement | null;
}

export interface SharedTransformResult {
  status: "finished" | "cancelled" | "timeout";
  mode: "animated" | "instant";
}

export interface SharedTransformController {
  /** Latest call wins, including across Shared transform controllers in the same document. */
  run<Prepared = undefined>(request: SharedTransformRequest<Prepared>): Promise<SharedTransformResult>;
  /** Abort preparation/readiness and skip active motion. Does not undo committed product state. */
  cancel(): void;
  /** Cancel and release resources. Later run calls resolve cancelled without invoking adapters. */
  destroy(): void;
}

/** How far the eye follows a shared picture between two surfaces: its centre's displacement plus half its growth, in CSS pixels. */
export declare function sharedTransformTravel(from: DOMRectReadOnly, to: DOMRectReadOnly): number;

/** The policy's shared-transform tempo as resolved on `root`: the floor timing, and the ceiling, ramp and rate in milliseconds, scaled by the app speed and zero under reduced motion. */
export interface SharedTransformTempo {
  floor: { duration: number; easing: string };
  ceiling: number;
  ramp: number;
  rate: number;
}

/**
 * Read the tempo's tokens once, on a settled page. Each read resolves through
 * the style engine, so resolve before an update that inserts the destination,
 * never inside it.
 */
export declare function resolveSharedTransformTempo(root: Element): SharedTransformTempo;

/**
 * The shared transform's tempo on `root` for a picture that travels `travel`
 * pixels: the --shared-transform-300 floor ramped by --shared-transform-ramp and
 * --shared-transform-ramp-rate up to the --shared-transform-750 ceiling,
 * scaled by the app speed and zero under reduced motion. Without a travel,
 * the floor. Pass the tempo resolved before the update; without one it is
 * read here.
 */
export declare function sharedTransformTiming(root: Element, travel?: number | null, tempo?: SharedTransformTempo): { duration: number; easing: string };

/**
 * Headless same-document page transitions. Import nanaOS CSS separately.
 * Adapters own routing, native link/history semantics, data/cache, rendering,
 * list state, and restored scroll positions. The controller does not intercept
 * native cross-document navigation. Adapter errors reject after cleanup.
 */
export declare function createSharedTransform(options?: SharedTransformOptions): SharedTransformController;
