"use client";
// AUTO-GENERATED from src/patterns/lightbox/lightbox.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-lightbox.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type LightboxPaginationKind = "numbered" | "counter";
export type LightboxProps = Omit<React.HTMLAttributes<HTMLElement>, "paginationKind" | "options"> & {
  paginationKind?: LightboxPaginationKind;
  options?: Record<string, unknown> | string;
};

export const Lightbox = React.forwardRef<HTMLElement, LightboxProps>(
  ({ paginationKind, options, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-lightbox", { ...props, ref, "defer-hydration": "", "pagination-kind": paginationKind }, children);
  },
);
Lightbox.displayName = "Lightbox";
