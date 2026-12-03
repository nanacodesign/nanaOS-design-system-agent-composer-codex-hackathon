export interface MediaOptions {
  sizing?: "width" | "height" | "stretch";
  width?: "full" | "240" | "320" | "480" | "720";
  height?: "240" | "320" | "480";
  ratio?: "auto" | "16-9" | "3-2" | "1-1";
  fit?: "contain" | "cover";
  objectPosition?: "center" | "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  borderRadius?: "0" | "4" | "8" | "12" | "16" | "24" | "32" | "64";
  captionAlign?: "start" | "center" | "end";
  /** Draw the 1px --border-a10 keyline inside the frame, above the visual. Default true; false removes it. */
  hairline?: boolean;
}
export declare const MEDIA_VALUES: Readonly<Record<Exclude<keyof MediaOptions, "hairline">, readonly string[]>>;
export declare const MEDIA_DEFAULTS: Readonly<Required<Omit<MediaOptions, "hairline">>>;
/** @internal Authored fit provenance shared with collection interfaces. */
export declare function captureMediaFit(host: HTMLElement): string | null;
/** @internal */
export declare function updateMediaFit(host: HTMLElement, value: string | null | undefined): void;
/** @internal */
export declare function setCollectionMediaFit(host: HTMLElement, value: string | null): void;
export declare function normalizeMediaOptions(options?: MediaOptions): Required<Omit<MediaOptions, "hairline">>;
export declare function mediaRatio(ratio: string, width?: number, height?: number): number;
export declare function escapeMediaHtml(value: unknown): string;
export declare function renderMedia(options: MediaOptions & { content: string; caption?: string }): string;
