"use client";
// AUTO-GENERATED from src/patterns/search/search.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-search.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type SearchShape = "rectangle" | "round";
export type SearchSize = "14" | "16" | "18";
export type SearchProps = Omit<React.HTMLAttributes<HTMLElement>, "expandable" | "border" | "shape" | "size" | "slots" | "label" | "placeholder" | "value" | "description" | "supporting" | "disabled" | "invalid" | "success" | "options"> & {
  expandable?: boolean;
  border?: boolean;
  shape?: SearchShape;
  size?: SearchSize;
  slots?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  description?: string;
  supporting?: string;
  disabled?: boolean;
  invalid?: boolean;
  success?: boolean;
  options?: Record<string, unknown> | string;
};

export const Search = React.forwardRef<HTMLElement, SearchProps>(
  ({ expandable, border, shape, size, slots, label, placeholder, value, description, supporting, disabled, invalid, success, options, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-search", { ...props, ref, "defer-hydration": "", expandable: expandable === false ? "false" : expandable, border: border === false ? "false" : border, shape, size, slots, label, placeholder, value, description, supporting, disabled: disabled === false ? "false" : disabled, invalid: invalid === false ? "false" : invalid, success: success === false ? "false" : success }, children);
  },
);
Search.displayName = "Search";
