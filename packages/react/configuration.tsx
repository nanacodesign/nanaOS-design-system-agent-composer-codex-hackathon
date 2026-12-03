"use client";
// AUTO-GENERATED from src/patterns/configuration/configuration.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-configuration.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type ConfigurationSize = "14" | "16" | "18";
export type ConfigurationProps = Omit<React.HTMLAttributes<HTMLElement>, "size" | "label" | "showLabel" | "options"> & {
  size?: ConfigurationSize;
  label?: string;
  showLabel?: boolean;
  options?: object;
};

export const Configuration = React.forwardRef<HTMLElement, ConfigurationProps>(
  ({ size, label, showLabel, options, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-configuration", { ...props, ref, "defer-hydration": "", size, label, "show-label": showLabel === false ? "false" : showLabel }, children);
  },
);
Configuration.displayName = "Configuration";
