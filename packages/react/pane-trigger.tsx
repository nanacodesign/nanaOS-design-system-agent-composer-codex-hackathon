"use client";

// AUTO-GENERATED from src/components/pane-trigger/pane-trigger.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPaneTrigger } from "../web-components/n-pane-trigger.js";
import { useElementHost } from "./element-host.js";

export type PaneTriggerSide = "start" | "end";
export type PaneTriggerSize = "32" | "48";
export type PaneTriggerShape = "rectangle" | "round";

export type PaneTriggerProps = React.HTMLAttributes<HTMLElement> & {
  label?: string;
  open?: boolean;
  controls?: string;
  side?: PaneTriggerSide;
  size?: PaneTriggerSize;
  shape?: PaneTriggerShape;
  onPaneTriggerChange?: (event: CustomEvent<{ open: boolean, previousOpen: boolean }>) => void;
};

export const PaneTrigger = React.forwardRef<HTMLElement, PaneTriggerProps>(
  ({ label, open, controls, side, size, shape, onPaneTriggerChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNPaneTrigger, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onPaneTriggerChange) {
        const handler = onPaneTriggerChange as EventListener;
        node.addEventListener("pane-trigger-change", handler);
        cleanups.push(() => node.removeEventListener("pane-trigger-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onPaneTriggerChange]);
    return React.createElement("n-pane-trigger", { ...props, ref, "defer-hydration": "", label, open: open === false ? "false" : open, controls, side, size, shape }, children);
  },
);

PaneTrigger.displayName = "PaneTrigger";
