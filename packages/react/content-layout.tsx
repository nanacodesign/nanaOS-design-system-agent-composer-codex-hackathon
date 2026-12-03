"use client";
// AUTO-GENERATED from src/patterns/content-layout/content-layout.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-content-layout.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type ContentLayoutAppearance = "neutral" | "brand";
export type ContentLayoutSize = "14" | "16" | "18";
export type ContentLayoutLane = "600" | "720" | "800" | "1000" | "1200" | "1600" | "2000" | "full";
export type ContentLayoutBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32";
export type ContentLayoutProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "size" | "lane" | "borderRadius" | "options"> & {
  appearance?: ContentLayoutAppearance;
  size?: ContentLayoutSize;
  lane?: ContentLayoutLane;
  borderRadius?: ContentLayoutBorderRadius;
  options?: object;
};

export const ContentLayout = React.forwardRef<HTMLElement, ContentLayoutProps>(
  ({ appearance, size, lane, borderRadius, options, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-content-layout", { ...props, ref, "defer-hydration": "", appearance, size, lane, "border-radius": borderRadius }, children);
  },
);
ContentLayout.displayName = "ContentLayout";
