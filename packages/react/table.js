"use client";

// AUTO-GENERATED from src/components/table/table.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTable } from "../web-components/n-table.js";
import { useElementHost } from "./element-host.js";

export const Table = React.forwardRef(
  ({ surface, stripe, borderRadius, dividerStyle, dividers, actionsVisibility, width, size, reorderHandle, reorderStyle, dropDot, columnSizing, fold, selectable, interactive, emptyLabel, sortColumn, sortDirection, onTableSelectionChange, onTableSort, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNTable, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onTableSelectionChange) {
        node.addEventListener("table-selection-change", onTableSelectionChange);
        cleanups.push(() => node.removeEventListener("table-selection-change", onTableSelectionChange));
      }
      if (onTableSort) {
        node.addEventListener("table-sort", onTableSort);
        cleanups.push(() => node.removeEventListener("table-sort", onTableSort));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onTableSelectionChange, onTableSort]);
    return React.createElement("n-table", { ...props, ref, "defer-hydration": "", surface, stripe, "border-radius": borderRadius, "divider-style": dividerStyle, dividers, "actions-visibility": actionsVisibility, width, size, "reorder-handle": reorderHandle, "reorder-style": reorderStyle, "drop-dot": dropDot, "column-sizing": columnSizing === false ? "false" : columnSizing, fold, selectable: selectable === false ? "false" : selectable, interactive: interactive === false ? "false" : interactive, "empty-label": emptyLabel, "sort-column": sortColumn, "sort-direction": sortDirection }, children);
  },
);

Table.displayName = "Table";
