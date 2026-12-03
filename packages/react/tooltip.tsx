"use client";

// AUTO-GENERATED from src/components/tooltip/tooltip.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTooltip } from "../web-components/n-tooltip.js";
import { useElementHost } from "./element-host.js";

export type TooltipSide = "top" | "right" | "bottom" | "left";
export type TooltipSize = "14" | "16" | "18";
export type TooltipShape = "rectangle" | "round";
export type TooltipSurface = "base" | "inverse" | "elevated" | "outlined";

export type TooltipProps = React.HTMLAttributes<HTMLElement> & {
  slots?: string;
  label?: string;
  content?: string;
  side?: TooltipSide;
  size?: TooltipSize;
  shape?: TooltipShape;
  arrow?: boolean;
  surface?: TooltipSurface;
  open?: boolean;
  delay?: string;
  closeDelay?: string;
  dismissOnPress?: boolean;
  onTooltipChange?: (event: CustomEvent<{ open: boolean }>) => void;
};

export const Tooltip = React.forwardRef<HTMLElement, TooltipProps>(
  ({ slots, label, content, side, size, shape, arrow, surface, open, delay, closeDelay, dismissOnPress, onTooltipChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNTooltip, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onTooltipChange) {
        const handler = onTooltipChange as EventListener;
        node.addEventListener("tooltip-change", handler);
        cleanups.push(() => node.removeEventListener("tooltip-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onTooltipChange]);
    return React.createElement("n-tooltip", { ...props, ref, "defer-hydration": "", slots, label, content, side, size, shape, arrow: arrow === false ? "false" : arrow, surface, open: open === false ? "false" : open, delay, "close-delay": closeDelay, "dismiss-on-press": dismissOnPress === false ? "false" : dismissOnPress }, children);
  },
);

Tooltip.displayName = "Tooltip";
