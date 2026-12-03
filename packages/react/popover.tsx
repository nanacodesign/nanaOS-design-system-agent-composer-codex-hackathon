"use client";

// AUTO-GENERATED from src/components/popover/popover.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPopover } from "../web-components/n-popover.js";
import { useElementHost } from "./element-host.js";

export type PopoverSurface = "outlined" | "elevated" | "transparent";
export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";
export type PopoverBorderRadius = "8" | "10" | "12" | "14" | "16" | "20" | "24";
export type PopoverWidth = "fixed" | "content";

export type PopoverProps = React.HTMLAttributes<HTMLElement> & {
  surface?: PopoverSurface;
  label?: string;
  heading?: string;
  description?: string;
  ariaLabel?: string;
  side?: PopoverSide;
  align?: PopoverAlign;
  borderRadius?: PopoverBorderRadius;
  anchor?: string;
  anchorRect?: { x: number; y: number; width?: number; height?: number };
  width?: PopoverWidth;
  open?: boolean;
  onPopoverChange?: (event: CustomEvent<{ open: boolean }>) => void;
};

export const Popover = React.forwardRef<HTMLElement, PopoverProps>(
  ({ surface, label, heading, description, ariaLabel, side, align, borderRadius, anchor, anchorRect, width, open, onPopoverChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNPopover, forwardedRef);
    const serializedAnchorRect = anchorRect !== null && typeof anchorRect === "object" ? JSON.stringify(anchorRect) : anchorRect;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onPopoverChange) {
        const handler = onPopoverChange as EventListener;
        node.addEventListener("popover-change", handler);
        cleanups.push(() => node.removeEventListener("popover-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onPopoverChange]);
    return React.createElement("n-popover", { ...props, ref, "defer-hydration": "", surface, label, heading, description, "aria-label": ariaLabel, side, align, "border-radius": borderRadius, anchor, "anchor-rect": serializedAnchorRect, width, open: open === false ? "false" : open }, children);
  },
);

Popover.displayName = "Popover";
