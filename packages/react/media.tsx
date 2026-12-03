"use client";

// AUTO-GENERATED from src/components/media/media.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNMedia } from "../web-components/n-media.js";
import { useElementHost } from "./element-host.js";

export type MediaSizing = "width" | "height" | "stretch";
export type MediaWidth = "full" | "240" | "320" | "480" | "720";
export type MediaHeight = "240" | "320" | "480";
export type MediaRatio = "auto" | "16-9" | "3-2" | "1-1";
export type MediaFit = "contain" | "cover";
export type MediaObjectPosition = "center" | "top" | "bottom" | "left" | "right";
export type MediaAlign = "start" | "center" | "end";
export type MediaBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32" | "64";
export type MediaCaptionAlign = "start" | "center" | "end";

export type MediaProps = React.HTMLAttributes<HTMLElement> & {
  sizing?: MediaSizing;
  width?: MediaWidth;
  height?: MediaHeight;
  ratio?: MediaRatio;
  fit?: MediaFit;
  objectPosition?: MediaObjectPosition;
  align?: MediaAlign;
  borderRadius?: MediaBorderRadius;
  captionAlign?: MediaCaptionAlign;
  hairline?: boolean;
  progress?: string;
  progressLabel?: string;
};

export const Media = React.forwardRef<HTMLElement, MediaProps>(
  ({ sizing, width, height, ratio, fit, objectPosition, align, borderRadius, captionAlign, hairline, progress, progressLabel, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNMedia, forwardedRef);
    return React.createElement("n-media", { ...props, ref, "defer-hydration": "", sizing, width, height, ratio, fit, "object-position": objectPosition, align, "border-radius": borderRadius, "caption-align": captionAlign, hairline: hairline === false ? "false" : hairline, progress, "progress-label": progressLabel }, children);
  },
);

Media.displayName = "Media";
