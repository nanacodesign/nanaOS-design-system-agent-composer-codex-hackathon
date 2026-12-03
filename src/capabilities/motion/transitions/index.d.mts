export type TransitionPreset = "fade" | "rise" | "slide" | "zoom" | "pop" | "blur" | "reveal" | "flip" | "shake";
export { reactiveMotion, createIncrementalTextMotion, createRollingTextMotion } from './reactive.mjs';
export type { ReactiveMotionOptions, ReactiveUpdateOptions, IncrementalTextSegment, IncrementalTextMotion, RollingTextMotionOptions, RollingTextUpdateOptions, RollingTextMotion } from './reactive.mjs';
export { scrollMotion, createScrollStepMotion } from './scroll-step.mjs';
export type { ScrollStepMotionOptions, ScrollStepMotion } from './scroll-step.mjs';
export { pointerMotion, createPointerLightMotion } from './pointer-light.mjs';
export type { PointerLightMotionOptions, PointerLightMotion } from './pointer-light.mjs';
export { createSharedTransform, resolveSharedTransformTempo, sharedTransformTiming, sharedTransformTravel } from './shared-transform.mjs';
export type { SharedTransformDirection, SharedTransformSlot, SharedTransformOptions, SharedTransformRequest, SharedTransformResult, SharedTransformController, SharedTransformTempo } from './shared-transform.mjs';
export type TransitionPhase = "enter" | "exit";
/**
 * A public composite motion intent name without the `--` prefix, such as
 * `enter-300` or `emphasis-350`. The stylesheet is the registry: an
 * unknown name is rejected before any state changes. Never a duration or curve.
 */
export type TransitionIntent = string;
export interface TransitionResult {
  status: "completed" | "skipped" | "cancelled";
  mode: "animated" | "instant";
}
export interface TransitionHandle {
  /** Application update failures reject; cancellation resolves promptly. */
  finished: Promise<TransitionResult>;
  /** Stop motion; already committed application state is not rolled back. */
  cancel(): void;
}
export interface TransitionOptions {
  preset?: TransitionPreset;
  /** shake only supports enter. */
  phase?: TransitionPhase;
  direction?: "forward" | "back";
  /** Bind a phase to another public intent; the preset supplies the rest. */
  intents?: { enter?: TransitionIntent; exit?: TransitionIntent };
  signal?: AbortSignal;
}
export interface TransitionPresetDefinition {
  readonly label: string;
  readonly description: string;
  readonly category: "presence" | "feedback";
  readonly phases: readonly TransitionPhase[];
  readonly intents: Readonly<{ enter: string; exit: string }>;
}
export declare const transitionPresets: Readonly<Record<TransitionPreset, TransitionPresetDefinition>>;
export declare const transitionCompositions: Readonly<Record<"swap" | "layout" | "sequence" | "view" | "confetti" | "carry", {
  label: string; description: string; intents: readonly string[];
}>>;
export type TransitionUpdate = (signal: AbortSignal) => void | Promise<void>;
/** Load nanaOS CSS. The caller retains state, focus, visibility and ARIA. */
export declare function animateTransition(element: Element, options?: TransitionOptions): TransitionHandle;
/** Latest operation on a host wins. Cancelled updates must honor their signal. */
export declare function swapTransition(element: Element, update: TransitionUpdate, options?: Omit<TransitionOptions, "phase">): TransitionHandle;
/** Move a control from (enter) or back into (exit) a measured anchor's center with --enter-200 / --exit-150. */
export declare function fanTransition(element: Element, anchor: Element, options?: Pick<TransitionOptions, "phase" | "signal">): TransitionHandle;
export interface ConfettiOptions {
  /** Marks in the burst, a whole number from 6 to 24. Default 12. */
  count?: number;
  signal?: AbortSignal;
}
/** Spectrum marks burst from the element with --emphasis-500, then fall and fade with --exit-200. Decoration only; the caller keeps the success text. */
export declare function confettiTransition(element: Element, options?: ConfettiOptions): TransitionHandle;
/** A box in the flyer's own coordinate space: the positioned ancestor both boxes share, in CSS px. */
export interface CarryBox { left: number; top: number; width: number; height: number }
export interface CarryOptions {
  signal?: AbortSignal;
  /** false keeps the trip straight; by default the flyer lifts one spacing inset midway. */
  lift?: boolean;
}
/**
 * Carry the caller's flyer (laid out at `from`) to `to` along a soft arc, back to its landing size before it arrives,
 * on the shared transform's travel-ramped tempo (--shared-transform-300 to --shared-transform-750). The landing frame
 * holds until the caller swaps in the real element and removes the flyer; cancel() drops the trip while it runs and
 * release() lets go of the held landing frame before or after `finished` settles.
 */
export declare function carryTransition(element: Element, from: CarryBox, to: CarryBox, options?: CarryOptions): TransitionHandle & {
  /** Drop the held landing frame (the flyer returns to its laid-out box). */
  release(): void;
};
/** Interpolate bounds with --move-300; an aspect-ratio or radius change crops the uniformly scaled layout instead of stretching it. */
export declare function layoutTransition(element: Element, update: TransitionUpdate, options?: Pick<TransitionOptions, "signal">): TransitionHandle;
/** Effects run in input order using semantic timing; no arbitrary delay API. */
export declare function sequenceTransition(elements: Iterable<Element>, options?: TransitionOptions): TransitionHandle;
/** Named pairs, focus, readiness, routing and history remain caller-owned. */
export declare function viewTransition(update: TransitionUpdate, options?: {
  document?: Document;
  signal?: AbortSignal;
  /** Declared view transition types for `:active-view-transition-type()`; ignored where unsupported. */
  types?: readonly string[];
}): TransitionHandle & {
  /** Skip snapshots while allowing the update to finish normally. */
  skip(): void;
};
