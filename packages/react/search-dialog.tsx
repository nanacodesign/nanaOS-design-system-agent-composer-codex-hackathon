"use client";
// AUTO-GENERATED from src/patterns/search-dialog/search-dialog.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-search-dialog.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type SearchDialogAppearance = "neutral" | "brand";
export type SearchDialogMatch = "fuzzy" | "prefix" | "exact";
export type SearchDialogKind = "popup" | "full-page";
export type SearchDialogSubmit = "open-result" | "show-results";
export type SearchDialogSize = "fluid-80";
export type SearchDialogHeight = "fluid-80";
export type SearchDialogPlacement = "center";
export type SearchDialogProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "grouped" | "preview" | "filters" | "match" | "suggest" | "kind" | "submit" | "resultSlots" | "size" | "height" | "placement" | "options" | "label"> & {
  appearance?: SearchDialogAppearance;
  grouped?: boolean;
  preview?: boolean;
  filters?: boolean;
  match?: SearchDialogMatch;
  suggest?: boolean;
  kind?: SearchDialogKind;
  submit?: SearchDialogSubmit;
  resultSlots?: string;
  size?: SearchDialogSize;
  height?: SearchDialogHeight;
  placement?: SearchDialogPlacement;
  options?: Record<string, unknown> | string;
  label?: string;
};

export const SearchDialog = React.forwardRef<HTMLElement, SearchDialogProps>(
  ({ appearance, grouped, preview, filters, match, suggest, kind, submit, resultSlots, size, height, placement, options, label, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-search-dialog", { ...props, ref, "defer-hydration": "", appearance, grouped: grouped === false ? "false" : grouped, preview: preview === false ? "false" : preview, filters: filters === false ? "false" : filters, match, suggest: suggest === false ? "false" : suggest, kind, submit, "result-slots": resultSlots, size, height, placement, label }, children);
  },
);
SearchDialog.displayName = "SearchDialog";
