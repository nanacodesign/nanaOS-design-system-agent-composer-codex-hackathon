import type { TransitionHandle } from './index.mjs';

export interface ReactiveMotionOptions {
  /** Existing public composite intent name; never a duration or easing literal. */
  intent?: string;
  signal?: AbortSignal;
}
export interface ReactiveUpdateOptions { animate?: boolean; }
export interface IncrementalTextSegment {
  text: string;
  /** Consumer-owned appearance; text is always rendered as text content. */
  className?: string;
}
export interface IncrementalTextMotion {
  update(text: string | readonly IncrementalTextSegment[], options?: ReactiveUpdateOptions): TransitionHandle;
  readonly text: string;
  /** Cancel decoration; committed text is retained. */
  cancel(): void;
  release(): void;
}
export interface RollingTextMotionOptions {
  /**
   * Bind a layer to another public composite intent name (never a duration or
   * easing literal). Defaults: the entering layer uses `enter-150`, the
   * leaving layer `exit-150`. Unknown names throw a RangeError.
   */
  intents?: { enter?: string; exit?: string };
  signal?: AbortSignal;
}
export interface RollingTextUpdateOptions extends ReactiveUpdateOptions {
  /**
   * `forward` = the value increased: the old text leaves toward the block
   * start and the new text arrives from the block end. `back` mirrors it.
   */
  direction?: 'forward' | 'back';
}
export interface RollingTextMotion {
  /** Commits the text at once; identical text is a no-op. */
  update(text: string, options?: RollingTextUpdateOptions): TransitionHandle;
  readonly text: string;
  /** Settle at once: the outgoing layer is removed and the committed text rests. */
  cancel(): void;
  /** Dispose observers and return the host to plain committed text. */
  release(): void;
}
interface ReactiveMotionEntry { label: string; export: string; source: string; description: string }
export declare const reactiveMotion: Readonly<{
  text: Readonly<ReactiveMotionEntry & { intent: string }>;
  roll: Readonly<ReactiveMotionEntry & { intents: Readonly<{ enter: string; exit: string }> }>;
}>;
/** Presentation-only incremental updates; the caller owns accessible text and announcements. */
export declare function createIncrementalTextMotion(element: Element, options?: ReactiveMotionOptions): IncrementalTextMotion;
/**
 * Roll a changed value along the block axis. The controller owns the host's
 * children: one committed layer (`[data-motion-roll-layer="current"]`) and,
 * during a change, one aria-hidden outgoing layer. The host carries
 * `data-motion-roll="block" | "inline"`; the caller owns ARIA and announcements.
 */
export declare function createRollingTextMotion(element: Element, options?: RollingTextMotionOptions): RollingTextMotion;
