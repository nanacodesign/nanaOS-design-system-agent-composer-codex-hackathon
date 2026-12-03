export interface PointerLightMotionOptions {
  /** SVGs whose paths are outlines. Default `[data-pointer-light="stroke"]`.
   * An SVG may set `data-pointer-light-fill="light"` to fill only the lit area in Light. */
  strokes?: string;
  /** Elements whose border is the outline. Default `[data-pointer-light="border"]`. */
  borders?: string;
}
export interface PointerLightMotion {
  /** Rebuild the light for paths or data-pointer-light-fill markers added or changed inside the scope. */
  refresh(): void;
  destroy(): void;
}
export declare const pointerMotion: Readonly<{
  light: Readonly<{ label: string; export: string; source: string; intents: Readonly<{ enter: string; exit: string; cycle: string }>; description: string }>;
}>;
/** Light the outlines inside `scope` around a mouse, a pen or a finger.
 * A finger lights where it lands and along a sideways slide (the scope pans
 * only vertically), and the light fades once it lifts or the page scrolls.
 * SVG `data-pointer-light-fill="light"` opts into a Light-only spectrum fill
 * under the same radial mask and fade. Omission preserves outline-only paint. */
export declare function createPointerLightMotion(scope: HTMLElement, options?: PointerLightMotionOptions): PointerLightMotion;
