"use client";

// AUTO-GENERATED from src/components/collapsible/collapsible.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCollapsible } from "../web-components/n-collapsible.js";
import { useElementHost } from "./element-host.js";

export const Collapsible = React.forwardRef(
  ({ size, surface, shape, slots, label, open, disabled, emphasis, onCollapsibleChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCollapsible, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onCollapsibleChange) {
        node.addEventListener("collapsible-change", onCollapsibleChange);
        cleanups.push(() => node.removeEventListener("collapsible-change", onCollapsibleChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onCollapsibleChange]);
    return React.createElement("n-collapsible", { ...props, ref, "defer-hydration": "", size, surface, shape, slots, label, open: open === false ? "false" : open, disabled: disabled === false ? "false" : disabled, emphasis }, children);
  },
);

Collapsible.displayName = "Collapsible";
