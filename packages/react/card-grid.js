"use client";

// AUTO-GENERATED from src/components/card-grid/card-grid.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCardGrid } from "../web-components/n-card-grid.js";
import { useElementHost } from "./element-host.js";

export const CardGrid = React.forwardRef(
  ({ gridTemplateColumns, alignItems, minTrackSize, gridAutoRows, gap, columnGap, rowGap, label, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNCardGrid, forwardedRef);
    return React.createElement("n-card-grid", { ...props, ref, "defer-hydration": "", "grid-template-columns": gridTemplateColumns, "align-items": alignItems, "min-track-size": minTrackSize, "grid-auto-rows": gridAutoRows, gap, "column-gap": columnGap, "row-gap": rowGap, label }, children);
  },
);

CardGrid.displayName = "CardGrid";
