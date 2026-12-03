"use client";

// AUTO-GENERATED from src/components/scroll-area/scroll-area.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNScrollArea } from "../web-components/n-scroll-area.js";
import { useElementHost } from "./element-host.js";

export type ScrollAreaSurface = "outlined" | "elevated" | "transparent";
export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";
export type ScrollAreaPadding = "0" | "10" | "16";
export type ScrollAreaMaxBlock = "240" | "320" | "400" | "480" | "600" | "none";

export type ScrollAreaProps = React.HTMLAttributes<HTMLElement> & {
  surface?: ScrollAreaSurface;
  orientation?: ScrollAreaOrientation;
  padding?: ScrollAreaPadding;
  maxBlock?: ScrollAreaMaxBlock;
  edgeFade?: boolean;
  label?: string;
};

export const ScrollArea = React.forwardRef<HTMLElement, ScrollAreaProps>(
  ({ surface, orientation, padding, maxBlock, edgeFade, label, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNScrollArea, forwardedRef);
    return React.createElement("n-scroll-area", { ...props, ref, "defer-hydration": "", surface, orientation, padding, "max-block": maxBlock, "edge-fade": edgeFade === false ? "false" : edgeFade, label }, children);
  },
);

ScrollArea.displayName = "ScrollArea";
