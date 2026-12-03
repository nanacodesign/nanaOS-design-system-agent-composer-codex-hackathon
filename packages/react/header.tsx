"use client";
// AUTO-GENERATED from src/patterns/header/header.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-header.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type HeaderAppearance = "neutral" | "brand";
export type HeaderSize = "14" | "16" | "18";
export type HeaderProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "size" | "adaptiveContrast" | "options"> & {
  appearance?: HeaderAppearance;
  size?: HeaderSize;
  adaptiveContrast?: boolean;
  options?: object;
};

export const Header = React.forwardRef<HTMLElement, HeaderProps>(
  ({ appearance, size, adaptiveContrast, options, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-header", { ...props, ref, "defer-hydration": "", appearance, size, "adaptive-contrast": adaptiveContrast === false ? "false" : adaptiveContrast }, children);
  },
);
Header.displayName = "Header";
