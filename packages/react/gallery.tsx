"use client";

// AUTO-GENERATED from src/patterns/gallery/gallery.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNGallery } from "../web-components/n-gallery.js";
import { useElementHost } from "./element-host.js";

export type GalleryLayout = "equal-width" | "equal-height" | "shared-row";
export type GalleryColumns = "1" | "2" | "3" | "4" | "5";
export type GalleryRowSizing = "fixed" | "fill";
export type GalleryItemHeight = "240" | "320" | "480";
export type GalleryGap = "8" | "12" | "16" | "24" | "32";
export type GalleryAlignItems = "start" | "center" | "end" | "stretch";
export type GalleryJustifyContent = "start" | "center" | "end";
export type GalleryMediaTone = "color" | "grayscale";
export type GalleryMediaPlayback = "none" | "hover";

export type GalleryProps = React.HTMLAttributes<HTMLElement> & {
  layout?: GalleryLayout;
  columns?: GalleryColumns;
  shares?: string;
  rowSizing?: GalleryRowSizing;
  itemHeight?: GalleryItemHeight;
  gap?: GalleryGap;
  alignItems?: GalleryAlignItems;
  justifyContent?: GalleryJustifyContent;
  mediaTone?: GalleryMediaTone;
  mediaPlayback?: GalleryMediaPlayback;
  label?: string;
  description?: string;
};

export const Gallery = React.forwardRef<HTMLElement, GalleryProps>(
  ({ layout, columns, shares, rowSizing, itemHeight, gap, alignItems, justifyContent, mediaTone, mediaPlayback, label, description, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNGallery, forwardedRef);
    return React.createElement("n-gallery", { ...props, ref, "defer-hydration": "", layout, columns, shares, "row-sizing": rowSizing, "item-height": itemHeight, gap, "align-items": alignItems, "justify-content": justifyContent, "media-tone": mediaTone, "media-playback": mediaPlayback, label, description }, children);
  },
);

Gallery.displayName = "Gallery";
