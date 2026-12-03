"use client";
// AUTO-GENERATED from src/patterns/selection-list/selection-list.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-selection-list.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type SelectionListAppearance = "neutral" | "brand";
export type SelectionListSurface = "outlined" | "elevated" | "transparent";
export type SelectionListBorderRadius = "0" | "8" | "16" | "24" | "32";
export type SelectionListTruncate = "none" | "ellipsis" | "fade";
export type SelectionListSize = "14" | "16" | "18";
export type SelectionListMaxBlock = "240" | "320" | "400" | "480" | "600" | "none";
export type SelectionListWidth = "full" | "content" | "240" | "320" | "400" | "480";
export type SelectionListTitleKind = "tag" | "text";
export type SelectionListProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "surface" | "borderRadius" | "truncate" | "divider" | "edgeFade" | "stickyTitles" | "size" | "maxBlock" | "width" | "titleKind" | "startIcon" | "endIcon" | "options"> & {
  appearance?: SelectionListAppearance;
  surface?: SelectionListSurface;
  borderRadius?: SelectionListBorderRadius;
  truncate?: SelectionListTruncate;
  divider?: boolean;
  edgeFade?: boolean;
  stickyTitles?: boolean;
  size?: SelectionListSize;
  maxBlock?: SelectionListMaxBlock;
  width?: SelectionListWidth;
  titleKind?: SelectionListTitleKind;
  startIcon?: boolean;
  endIcon?: boolean;
  options?: Record<string, unknown> | string;
};

export const SelectionList = React.forwardRef<HTMLElement, SelectionListProps>(
  ({ appearance, surface, borderRadius, truncate, divider, edgeFade, stickyTitles, size, maxBlock, width, titleKind, startIcon, endIcon, options, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElement, forwardedRef);
    const assigned = React.useRef(new Set<string>());
    // A layout effect in the same commit as the release, so the first render
    // already has this data.
    useHostLayoutEffect(() => {
      const node = host.current as (HTMLElement & Record<string, unknown>) | null;
      if (!node) return;
      for (const [key, entry] of Object.entries({ options })) {
        if (entry !== undefined || assigned.current.has(key)) node[key] = entry;
        if (entry === undefined) assigned.current.delete(key); else assigned.current.add(key);
      }
    }, [options]);
    return React.createElement("n-selection-list", { ...props, ref, "defer-hydration": "", appearance, surface, "border-radius": borderRadius, truncate, divider: divider === false ? "false" : divider, "edge-fade": edgeFade === false ? "false" : edgeFade, "sticky-titles": stickyTitles === false ? "false" : stickyTitles, size, "max-block": maxBlock, width, "title-kind": titleKind, "start-icon": startIcon === false ? "false" : startIcon, "end-icon": endIcon === false ? "false" : endIcon }, children);
  },
);
SelectionList.displayName = "SelectionList";
