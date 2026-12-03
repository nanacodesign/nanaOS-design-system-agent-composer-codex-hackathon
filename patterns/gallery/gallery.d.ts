import type { MediaOptions } from "../../components/media/media.mjs";
export type GalleryItem = Omit<MediaOptions, "sizing" | "width" | "height"> & { content: string; caption?: string };
export type GalleryLayout = "equal-width" | "equal-height" | "shared-row";
export interface GalleryOptions {
  items: readonly GalleryItem[];
  layout?: GalleryLayout;
  columns?: "1" | "2" | "3" | "4" | "5";
  itemHeight?: "240" | "320" | "480";
  gap?: "8" | "12" | "16" | "24" | "32";
  alignItems?: "start" | "center" | "end" | "stretch";
  justifyContent?: "start" | "center" | "end";
  /** Fill each equal-height row, including the final row; itemHeight becomes a target. */
  rowSizing?: "fixed" | "fill";
  /** shared-row only. Each item's share of the row, in item order: "2 1 1" or [2, 1, 1]. Only proportions matter; a missing share is 1. */
  shares?: string | readonly number[];
  /** grayscale rests each item's Media frame grey and restores colour while the item is hovered, focused within, or playing. */
  mediaTone?: "color" | "grayscale";
  /** hover plays an item's muted video preview (a video without controls) while it is hovered or focused, then rewinds it. */
  mediaPlayback?: "none" | "hover";
  label?: string;
  description?: string;
  media?: Omit<MediaOptions, "sizing" | "width" | "height">;
}
export declare const GALLERY_VALUES: Readonly<Record<string, readonly string[]>>;
export declare const GALLERY_DEFAULTS: Readonly<Record<string, string>>;
export declare const GALLERY_LABEL_DEFAULT: string;
/** How a group of images stands: by-count follows the number, grid or slide is the author's choice. */
export type GalleryArrangementChoice = "by-count" | "grid" | "slide";
export declare const GALLERY_ARRANGEMENTS: readonly GalleryArrangementChoice[];
/** Images by their number: one full width, two and three in a row, four as 2 x 2, five or more a slide; one image is never a slide, a grid of five or more is three to a row. A grid is n-gallery with columns; a slide is n-carousel with navigation and slideView. */
export declare function galleryArrangement(count: number, arrangement?: GalleryArrangementChoice): { arrangement: "grid"; columns: "1" | "2" | "3" } | { arrangement: "slide"; columns: "1"; navigation: "pagination"; slideView: "single" };
export type GalleryConfiguration = Omit<GalleryOptions, "items" | "media">;
export type NormalizedGalleryOptions = Omit<Required<GalleryConfiguration>, "layout" | "shares"> & { layout: GalleryLayout; shares: string };
/** The canonical space-separated share list, or "" when a share is not a positive number. */
export declare function normalizeGalleryShares(input?: string | readonly number[] | null, options?: { strict?: boolean }): string;
export declare function normalizeGalleryOptions(config?: GalleryConfiguration, options?: { strict?: boolean }): NormalizedGalleryOptions;
export declare function galleryMediaOptions(config?: GalleryConfiguration): Pick<MediaOptions, "sizing" | "width" | "height" | "fit">;
/** Render public Media; equal-height fill delegates to n-gallery. Load both element definitions and nanaOS CSS. */
export declare function renderGallery(options: GalleryOptions): string;
/** Render n-gallery with the supplied Media items as direct children. */
export declare function renderGalleryElement(options: GalleryOptions): string;
export declare function mountGallery(host: HTMLElement, config?: GalleryConfiguration): {
  update(config?: GalleryConfiguration): void;
  destroy(): void;
};
