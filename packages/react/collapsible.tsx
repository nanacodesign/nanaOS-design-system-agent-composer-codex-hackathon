"use client";

// AUTO-GENERATED from src/components/collapsible/collapsible.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCollapsible } from "../web-components/n-collapsible.js";
import { useElementHost } from "./element-host.js";

export type CollapsibleSize = "14" | "16" | "18";
export type CollapsibleSurface = "filled" | "outlined" | "transparent";
export type CollapsibleShape = "rectangle" | "round";
export type CollapsibleEmphasis = "base" | "dim1" | "dim2" | "dim3";

export type CollapsibleProps = React.HTMLAttributes<HTMLElement> & {
  size?: CollapsibleSize;
  surface?: CollapsibleSurface;
  shape?: CollapsibleShape;
  slots?: string;
  label?: string;
  open?: boolean;
  disabled?: boolean;
  emphasis?: CollapsibleEmphasis;
  onCollapsibleChange?: (event: CustomEvent<{ open: boolean }>) => void;
};

export const Collapsible = React.forwardRef<HTMLElement, CollapsibleProps>(
  ({ size, surface, shape, slots, label, open, disabled, emphasis, onCollapsibleChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCollapsible, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onCollapsibleChange) {
        const handler = onCollapsibleChange as EventListener;
        node.addEventListener("collapsible-change", handler);
        cleanups.push(() => node.removeEventListener("collapsible-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onCollapsibleChange]);
    return React.createElement("n-collapsible", { ...props, ref, "defer-hydration": "", size, surface, shape, slots, label, open: open === false ? "false" : open, disabled: disabled === false ? "false" : disabled, emphasis }, children);
  },
);

Collapsible.displayName = "Collapsible";
