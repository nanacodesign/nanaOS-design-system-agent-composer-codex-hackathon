"use client";

// AUTO-GENERATED from src/components/card-grid/card-grid.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCardGrid } from "../web-components/n-card-grid.js";
import { useElementHost } from "./element-host.js";

export type CardGridTemplateColumns = "auto" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12";
export type CardGridAlignItems = "stretch" | "start" | "center" | "end";
export type CardGridMinTrackSize = "160" | "200" | "240" | "320";
export type CardGridAutoRows = "auto" | "1fr";
export type CardGridGap = "0" | "4" | "8" | "12" | "16" | "20" | "24" | "32" | "40";
export type CardGridColumnGap = "inherit" | "0" | "4" | "8" | "12" | "16" | "20" | "24" | "32" | "40";
export type CardGridRowGap = "inherit" | "0" | "4" | "8" | "12" | "16" | "20" | "24" | "32" | "40";

export type CardGridProps = React.HTMLAttributes<HTMLElement> & {
  gridTemplateColumns?: CardGridTemplateColumns;
  alignItems?: CardGridAlignItems;
  minTrackSize?: CardGridMinTrackSize;
  gridAutoRows?: CardGridAutoRows;
  gap?: CardGridGap;
  columnGap?: CardGridColumnGap;
  rowGap?: CardGridRowGap;
  label?: string;
};

export const CardGrid = React.forwardRef<HTMLElement, CardGridProps>(
  ({ gridTemplateColumns, alignItems, minTrackSize, gridAutoRows, gap, columnGap, rowGap, label, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNCardGrid, forwardedRef);
    return React.createElement("n-card-grid", { ...props, ref, "defer-hydration": "", "grid-template-columns": gridTemplateColumns, "align-items": alignItems, "min-track-size": minTrackSize, "grid-auto-rows": gridAutoRows, gap, "column-gap": columnGap, "row-gap": rowGap, label }, children);
  },
);

CardGrid.displayName = "CardGrid";
