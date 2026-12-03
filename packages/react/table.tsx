"use client";

// AUTO-GENERATED from src/components/table/table.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTable } from "../web-components/n-table.js";
import { useElementHost } from "./element-host.js";

export type TableSurface = "outlined" | "elevated" | "transparent";
export type TableStripe = "none" | "even" | "odd";
export type TableBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32" | "800";
export type TableDividerStyle = "solid" | "dashed" | "none";
export type TableDividers = "all" | "rows";
export type TableActionsVisibility = "visible" | "auto-hide";
export type TableWidth = "full" | "content";
export type TableSize = "14" | "16" | "18";
export type TableReorderHandle = "none" | "invisible" | "auto-hide" | "visible";
export type TableReorderStyle = "live" | "indicator";
export type TableDropDot = "start" | "both" | "none";
export type TableFold = "none" | "stack";
export type TableSortDirection = "none" | "ascending" | "descending";

export type TableProps = React.HTMLAttributes<HTMLElement> & {
  surface?: TableSurface;
  stripe?: TableStripe;
  borderRadius?: TableBorderRadius;
  dividerStyle?: TableDividerStyle;
  dividers?: TableDividers;
  actionsVisibility?: TableActionsVisibility;
  width?: TableWidth;
  size?: TableSize;
  reorderHandle?: TableReorderHandle;
  reorderStyle?: TableReorderStyle;
  dropDot?: TableDropDot;
  columnSizing?: boolean;
  fold?: TableFold;
  selectable?: boolean;
  interactive?: boolean;
  emptyLabel?: string;
  sortColumn?: string;
  sortDirection?: TableSortDirection;
  onTableSelectionChange?: (event: CustomEvent<{ selected: string[] }>) => void;
  onTableSort?: (event: CustomEvent<{ column: string; direction: "ascending" | "descending" }>) => void;
};

export const Table = React.forwardRef<HTMLElement, TableProps>(
  ({ surface, stripe, borderRadius, dividerStyle, dividers, actionsVisibility, width, size, reorderHandle, reorderStyle, dropDot, columnSizing, fold, selectable, interactive, emptyLabel, sortColumn, sortDirection, onTableSelectionChange, onTableSort, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNTable, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onTableSelectionChange) {
        const handler = onTableSelectionChange as EventListener;
        node.addEventListener("table-selection-change", handler);
        cleanups.push(() => node.removeEventListener("table-selection-change", handler));
      }
      if (onTableSort) {
        const handler = onTableSort as EventListener;
        node.addEventListener("table-sort", handler);
        cleanups.push(() => node.removeEventListener("table-sort", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onTableSelectionChange, onTableSort]);
    return React.createElement("n-table", { ...props, ref, "defer-hydration": "", surface, stripe, "border-radius": borderRadius, "divider-style": dividerStyle, dividers, "actions-visibility": actionsVisibility, width, size, "reorder-handle": reorderHandle, "reorder-style": reorderStyle, "drop-dot": dropDot, "column-sizing": columnSizing === false ? "false" : columnSizing, fold, selectable: selectable === false ? "false" : selectable, interactive: interactive === false ? "false" : interactive, "empty-label": emptyLabel, "sort-column": sortColumn, "sort-direction": sortDirection }, children);
  },
);

Table.displayName = "Table";
