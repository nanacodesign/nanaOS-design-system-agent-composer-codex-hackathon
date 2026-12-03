"use client";
// AUTO-GENERATED from src/patterns/form/form.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-form.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type FormAppearance = "neutral" | "brand";
export type FormLayout = "stacked" | "paired";
export type FormGap = "32" | "40" | "48";
export type FormDividerStyle = "none" | "solid" | "dashed";
export type FormProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "layout" | "gap" | "dividerStyle" | "options"> & {
  appearance?: FormAppearance;
  layout?: FormLayout;
  gap?: FormGap;
  dividerStyle?: FormDividerStyle;
  options?: Record<string, unknown> | string;
};

export const Form = React.forwardRef<HTMLElement, FormProps>(
  ({ appearance, layout, gap, dividerStyle, options, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-form", { ...props, ref, "defer-hydration": "", appearance, layout, gap, "divider-style": dividerStyle }, children);
  },
);
Form.displayName = "Form";
