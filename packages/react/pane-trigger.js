"use client";

// AUTO-GENERATED from src/components/pane-trigger/pane-trigger.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPaneTrigger } from "../web-components/n-pane-trigger.js";
import { useElementHost } from "./element-host.js";

export const PaneTrigger = React.forwardRef(
  ({ label, open, controls, side, size, shape, onPaneTriggerChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNPaneTrigger, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onPaneTriggerChange) {
        node.addEventListener("pane-trigger-change", onPaneTriggerChange);
        cleanups.push(() => node.removeEventListener("pane-trigger-change", onPaneTriggerChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onPaneTriggerChange]);
    return React.createElement("n-pane-trigger", { ...props, ref, "defer-hydration": "", label, open: open === false ? "false" : open, controls, side, size, shape }, children);
  },
);

PaneTrigger.displayName = "PaneTrigger";
