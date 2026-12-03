"use client";

// AUTO-GENERATED from src/components/media/media.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNMedia } from "../web-components/n-media.js";
import { useElementHost } from "./element-host.js";

export const Media = React.forwardRef(
  ({ sizing, width, height, ratio, fit, objectPosition, align, borderRadius, captionAlign, hairline, progress, progressLabel, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNMedia, forwardedRef);
    return React.createElement("n-media", { ...props, ref, "defer-hydration": "", sizing, width, height, ratio, fit, "object-position": objectPosition, align, "border-radius": borderRadius, "caption-align": captionAlign, hairline: hairline === false ? "false" : hairline, progress, "progress-label": progressLabel }, children);
  },
);

Media.displayName = "Media";
