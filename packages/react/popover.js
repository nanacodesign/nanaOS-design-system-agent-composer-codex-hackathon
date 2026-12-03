"use client";

// AUTO-GENERATED from src/components/popover/popover.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPopover } from "../web-components/n-popover.js";
import { useElementHost } from "./element-host.js";

export const Popover = React.forwardRef(
  ({ surface, label, heading, description, ariaLabel, side, align, borderRadius, anchor, anchorRect, width, open, onPopoverChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNPopover, forwardedRef);
    const serializedAnchorRect = anchorRect !== null && typeof anchorRect === "object" ? JSON.stringify(anchorRect) : anchorRect;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onPopoverChange) {
        node.addEventListener("popover-change", onPopoverChange);
        cleanups.push(() => node.removeEventListener("popover-change", onPopoverChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onPopoverChange]);
    return React.createElement("n-popover", { ...props, ref, "defer-hydration": "", surface, label, heading, description, "aria-label": ariaLabel, side, align, "border-radius": borderRadius, anchor, "anchor-rect": serializedAnchorRect, width, open: open === false ? "false" : open }, children);
  },
);

Popover.displayName = "Popover";
