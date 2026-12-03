"use client";

// AUTO-GENERATED from src/patterns/gallery/gallery.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNGallery } from "../web-components/n-gallery.js";
import { useElementHost } from "./element-host.js";

export const Gallery = React.forwardRef(
  ({ layout, columns, shares, rowSizing, itemHeight, gap, alignItems, justifyContent, mediaTone, mediaPlayback, label, description, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNGallery, forwardedRef);
    return React.createElement("n-gallery", { ...props, ref, "defer-hydration": "", layout, columns, shares, "row-sizing": rowSizing, "item-height": itemHeight, gap, "align-items": alignItems, "justify-content": justifyContent, "media-tone": mediaTone, "media-playback": mediaPlayback, label, description }, children);
  },
);

Gallery.displayName = "Gallery";
