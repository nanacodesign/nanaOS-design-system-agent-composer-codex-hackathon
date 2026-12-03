"use client";
// AUTO-GENERATED from src/patterns/footer/footer.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-footer.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type FooterAppearance = "neutral" | "brand";
export type FooterBaselineLayout = "start" | "end" | "center" | "space-between";
export type FooterProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "regions" | "baselineLayout" | "options"> & {
  appearance?: FooterAppearance;
  regions?: string;
  baselineLayout?: FooterBaselineLayout;
  options?: object;
};

export const Footer = React.forwardRef<HTMLElement, FooterProps>(
  ({ appearance, regions, baselineLayout, options, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-footer", { ...props, ref, "defer-hydration": "", appearance, regions, "baseline-layout": baselineLayout }, children);
  },
);
Footer.displayName = "Footer";
