"use client";

// AUTO-GENERATED from src/components/tooltip/tooltip.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTooltip } from "../web-components/n-tooltip.js";
import { useElementHost } from "./element-host.js";

export const Tooltip = React.forwardRef(
  ({ slots, label, content, side, size, shape, arrow, surface, open, delay, closeDelay, dismissOnPress, onTooltipChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNTooltip, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onTooltipChange) {
        node.addEventListener("tooltip-change", onTooltipChange);
        cleanups.push(() => node.removeEventListener("tooltip-change", onTooltipChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onTooltipChange]);
    return React.createElement("n-tooltip", { ...props, ref, "defer-hydration": "", slots, label, content, side, size, shape, arrow: arrow === false ? "false" : arrow, surface, open: open === false ? "false" : open, delay, "close-delay": closeDelay, "dismiss-on-press": dismissOnPress === false ? "false" : dismissOnPress }, children);
  },
);

Tooltip.displayName = "Tooltip";
