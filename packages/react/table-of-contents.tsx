"use client";

// AUTO-GENERATED from src/components/table-of-contents/table-of-contents.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTableOfContents } from "../web-components/n-table-of-contents.js";
import { useElementHost } from "./element-host.js";

export type TableofContentsSurface = "outlined" | "elevated" | "transparent";
export type TableofContentsMode = "list" | "rail";
export type TableofContentsPanel = "single" | "all";
export type TableofContentsPosition = "viewport-left" | "viewport-right" | "content-left" | "content-right" | "sticky";
export type TableofContentsListItemSurface = "filled" | "outlined" | "transparent";
export type TableofContentsAppearance = "neutral" | "brand";
export type TableofContentsBorderRadius = "0" | "8" | "16" | "800";
export type TableofContentsSize = "14" | "16" | "18";

export type TableofContentsProps = React.HTMLAttributes<HTMLElement> & {
  slots?: string;
  surface?: TableofContentsSurface;
  label?: string;
  mode?: TableofContentsMode;
  panel?: TableofContentsPanel;
  lines?: boolean;
  position?: TableofContentsPosition;
  listItemSurface?: TableofContentsListItemSurface;
  appearance?: TableofContentsAppearance;
  borderRadius?: TableofContentsBorderRadius;
  size?: TableofContentsSize;
  animation?: boolean;
};

export const TableofContents = React.forwardRef<HTMLElement, TableofContentsProps>(
  ({ slots, surface, label, mode, panel, lines, position, listItemSurface, appearance, borderRadius, size, animation, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNTableOfContents, forwardedRef);
    return React.createElement("n-table-of-contents", { ...props, ref, "defer-hydration": "", slots, surface, label, mode, panel, lines: lines === false ? "false" : lines, position, "list-item-surface": listItemSurface, appearance, "border-radius": borderRadius, size, animation: animation === false ? "false" : animation }, children);
  },
);

TableofContents.displayName = "TableofContents";
