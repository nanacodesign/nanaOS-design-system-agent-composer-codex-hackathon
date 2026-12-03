"use client";

// AUTO-GENERATED from src/components/table-of-contents/table-of-contents.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTableOfContents } from "../web-components/n-table-of-contents.js";
import { useElementHost } from "./element-host.js";

export const TableofContents = React.forwardRef(
  ({ slots, surface, label, mode, panel, lines, position, listItemSurface, appearance, borderRadius, size, animation, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNTableOfContents, forwardedRef);
    return React.createElement("n-table-of-contents", { ...props, ref, "defer-hydration": "", slots, surface, label, mode, panel, lines: lines === false ? "false" : lines, position, "list-item-surface": listItemSurface, appearance, "border-radius": borderRadius, size, animation: animation === false ? "false" : animation }, children);
  },
);

TableofContents.displayName = "TableofContents";
