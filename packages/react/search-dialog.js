"use client";
// AUTO-GENERATED from src/patterns/search-dialog/search-dialog.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-search-dialog.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";

export const SearchDialog = React.forwardRef(
  ({ appearance, grouped, preview, filters, match, suggest, kind, submit, resultSlots, size, height, placement, options, label, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElement, forwardedRef);
    const assigned = React.useRef(new Set());
    // A layout effect in the same commit as the release, so the first render
    // already has this data.
    useHostLayoutEffect(() => {
      const node = host.current;
      if (!node) return;
      for (const [key, entry] of Object.entries({ options })) {
        if (entry !== undefined || assigned.current.has(key)) node[key] = entry;
        if (entry === undefined) assigned.current.delete(key); else assigned.current.add(key);
      }
    }, [options]);
    return React.createElement("n-search-dialog", { ...props, ref, "defer-hydration": "", appearance, grouped: grouped === false ? "false" : grouped, preview: preview === false ? "false" : preview, filters: filters === false ? "false" : filters, match, suggest: suggest === false ? "false" : suggest, kind, submit, "result-slots": resultSlots, size, height, placement, label }, children);
  },
);
SearchDialog.displayName = "SearchDialog";
