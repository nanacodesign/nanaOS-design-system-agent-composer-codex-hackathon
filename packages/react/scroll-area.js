"use client";

// AUTO-GENERATED from src/components/scroll-area/scroll-area.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNScrollArea } from "../web-components/n-scroll-area.js";
import { useElementHost } from "./element-host.js";

export const ScrollArea = React.forwardRef(
  ({ surface, orientation, padding, maxBlock, edgeFade, label, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNScrollArea, forwardedRef);
    return React.createElement("n-scroll-area", { ...props, ref, "defer-hydration": "", surface, orientation, padding, "max-block": maxBlock, "edge-fade": edgeFade === false ? "false" : edgeFade, label }, children);
  },
);

ScrollArea.displayName = "ScrollArea";
