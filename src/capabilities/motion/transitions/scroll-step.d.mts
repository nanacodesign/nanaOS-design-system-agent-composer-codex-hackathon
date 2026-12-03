import type { TransitionHandle } from './index.mjs';

export interface ScrollStepMotionOptions {
  /**
   * Scroll offsets the scroller can rest at, in scroll order, or a function
   * returning them. Read fresh for every step, so the consumer measures its
   * own layout (a section top, a card marker, a slide centre).
   */
  stops: readonly number[] | (() => readonly number[]);
  /**
   * Bind a phase to another public composite intent name (never a duration
   * or easing literal). `step` is the floor and the ease-out curve of a hop
   * within one scrollport, default `scroll-step-420`; `travel` is the ceiling and
   * the in-out curve of a journey longer than one scrollport, default
   * `scroll-step-1000`. Between them the duration follows the distance ramp
   * (`--scroll-step-ramp` plus `--scroll-step-ramp-rate` per pixel). Loop and
   * feedback intents throw a RangeError.
   */
  intents?: { step?: string; travel?: string };
  /** Also step on ArrowUp/Down, PageUp/Down, Space and Home/End. Default true. */
  keyboard?: boolean;
  /**
   * The content moves sideways, so sideways input steps too: a mostly
   * horizontal wheel or trackpad push, Shift+wheel and (with `keyboard`)
   * ArrowLeft/Right, rightward forward. Only while the scroller rests within
   * its stops; a sideways push past the last or first stop is held, not
   * handed to history navigation. Default false.
   */
  inline?: boolean;
  signal?: AbortSignal;
}
export interface ScrollStepMotion {
  /** Move one stop forward (1) or back (-1); a skipped result at either end. */
  step(direction?: 1 | -1): TransitionHandle;
  /** Move to the stop at `index` in the consumer's order. */
  to(index: number): TransitionHandle;
  /** The normalised stops as currently measured. */
  readonly stops: number[];
  /** True while a step is animating. */
  readonly active: boolean;
  /** Stop the current step where it is; native snapping takes over. */
  cancel(): void;
  /** Remove every listener; the scroller returns to native scrolling. */
  release(): void;
}
export interface ScrollWheelGesture {
  direction: number;
  lastAt: number;
  samples: { t: number; d: number }[];
  peak: number;
  floor: number;
}
export interface ScrollWheelIntent {
  gesture: ScrollWheelGesture;
  fire: boolean;
  reason: 'fresh' | 'reverse' | 'reflick' | null;
}
export declare const scrollMotion: Readonly<{
  step: Readonly<{ label: string; export: 'createScrollStepMotion'; source: string; intents: Readonly<{ step: string; travel: string }>; description: string }>;
}>;
export declare const SCROLL_STEP_TOLERANCE_PX: number;
export declare const SCROLL_STEP_GAP_MS: number;
export declare const SCROLL_STEP_WINDOW_MS: number;
export declare const SCROLL_STEP_PUSH_PX: number;
/** The next stop past `position` in `direction`, ignoring the one already under the reader. */
export declare function nextScrollStop(position: number, direction: number, stops: readonly number[], tolerance?: number): number | null;
export declare function normalizeScrollStops(stops: readonly number[], maxScroll: number): number[];
/** Classify one wheel sample against the push it belongs to; pure. */
export declare function scrollWheelIntent(gesture: ScrollWheelGesture | null, delta: number, now: number, settled: boolean): ScrollWheelIntent;
/** The axis and travel of one wheel sample, or null when stepping ignores it; `inline` admits sideways pushes. Pure. */
export declare function scrollWheelAxis(event: { deltaX: number; deltaY: number; shiftKey?: boolean }, inline?: boolean): { axis: 'block' | 'inline'; delta: number } | null;
export declare function wheelDeltaPixels(delta: number, deltaMode: number | undefined, viewport: number): number;
/** The distance ramp between the floor and ceiling intents, in milliseconds. */
export declare function scrollStepDuration(distance: number, timing: { floor: number; ceiling: number; ramp: number; rate: number }): number;
/** Resolve a step's duration and curve from the policy for one distance and scrollport. */
export declare function scrollStepTiming(element: Element, tokens: { step: string; travel: string }, distance: number, scrollport: number): { duration: number; easing: string };
/** Evaluate a CSS timing function (cubic-bezier, keywords, linear()) at a progress. */
export declare function parseTimingFunction(easing: string): (progress: number) => number;
/**
 * One wheel push or key press moves `target` (a Window or a block-axis
 * scrolling element) exactly one stop. While a step animates the scroller
 * carries `data-motion-scroll-step="animating"`, which the stylesheet uses to
 * switch native snapping off; the consumer keeps its scroll-snap CSS for touch
 * and scrollbar input, its stops, focus, routing and navigation state.
 */
export declare function createScrollStepMotion(target: Window | Element, options: ScrollStepMotionOptions): ScrollStepMotion;
