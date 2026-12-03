"use client";

// AUTO-GENERATED from src/components/list/list.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNList } from "../web-components/n-list.js";
import { useElementHost } from "./element-host.js";

export type ListAppearance = "neutral" | "brand";
export type ListDimSiblings = "50" | "30";
export type ListMediaTone = "color" | "grayscale";
export type ListSurface = "outlined" | "elevated" | "transparent";
export type ListSize = "14" | "16" | "18";
export type ListEmphasis = "base" | "dim1" | "dim2" | "dim3";
export type ListBorderRadius = "0" | "8" | "16" | "24" | "32" | "800";
export type ListStartAccessoryVerticalAlign = "start" | "center" | "end";
export type ListEndAccessoryVerticalAlign = "start" | "center" | "end";
export type ListWidth = "full" | "content";
export type ListDividerStyle = "solid" | "dashed" | "none";
export type ListTruncate = "none" | "ellipsis" | "fade";
export type ListFold = "none" | "headline";
export type ListReorderHandle = "none" | "invisible" | "auto-hide" | "visible";
export type ListReorderStyle = "live" | "indicator";
export type ListDropDot = "start" | "both" | "none";

export type ListProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: ListAppearance;
  hoverEffects?: string;
  dimSiblings?: ListDimSiblings;
  mediaTone?: ListMediaTone;
  slots?: string;
  surface?: ListSurface;
  label?: string;
  size?: ListSize;
  compact?: boolean;
  choice?: boolean;
  emphasis?: ListEmphasis;
  borderRadius?: ListBorderRadius;
  startAccessoryVerticalAlign?: ListStartAccessoryVerticalAlign;
  endAccessoryVerticalAlign?: ListEndAccessoryVerticalAlign;
  width?: ListWidth;
  dividerStyle?: ListDividerStyle;
  truncate?: ListTruncate;
  fold?: ListFold;
  reorderHandle?: ListReorderHandle;
  reorderStyle?: ListReorderStyle;
  dropDot?: ListDropDot;
};

export const List = React.forwardRef<HTMLElement, ListProps>(
  ({ appearance, hoverEffects, dimSiblings, mediaTone, slots, surface, label, size, compact, choice, emphasis, borderRadius, startAccessoryVerticalAlign, endAccessoryVerticalAlign, width, dividerStyle, truncate, fold, reorderHandle, reorderStyle, dropDot, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNList, forwardedRef);
    return React.createElement("n-list", { ...props, ref, "defer-hydration": "", appearance, "hover-effects": hoverEffects, "dim-siblings": dimSiblings, "media-tone": mediaTone, slots, surface, label, size, compact: compact === false ? "false" : compact, choice: choice === false ? "false" : choice, emphasis, "border-radius": borderRadius, "start-accessory-vertical-align": startAccessoryVerticalAlign, "end-accessory-vertical-align": endAccessoryVerticalAlign, width, "divider-style": dividerStyle, truncate, fold, "reorder-handle": reorderHandle, "reorder-style": reorderStyle, "drop-dot": dropDot }, children);
  },
);

List.displayName = "List";
