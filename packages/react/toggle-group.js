"use client";

// AUTO-GENERATED from src/components/toggle-group/toggle-group.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNToggleGroup } from "../web-components/n-toggle-group.js";
import { useElementHost } from "./element-host.js";

export const ToggleGroup = React.forwardRef(
  ({ slots, selectionMode, selectionIndicator, value, defaultValue, items, options, size, shape, layout, orientation, overflow, disabled, label, surface, startIcon, startNumber, startTag, endIcon, endNumber, endTag, onToggleGroupChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNToggleGroup, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onToggleGroupChange) {
        node.addEventListener("toggle-group-change", onToggleGroupChange);
        cleanups.push(() => node.removeEventListener("toggle-group-change", onToggleGroupChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onToggleGroupChange]);
    return React.createElement("n-toggle-group", { ...props, ref, "defer-hydration": "", slots, "selection-mode": selectionMode, "selection-indicator": selectionIndicator, value, "default-value": defaultValue, items, options: serializedOptions, size, shape, layout, orientation, overflow, disabled: disabled === false ? "false" : disabled, label, surface, "start-icon": startIcon, "start-number": startNumber, "start-tag": startTag, "end-icon": endIcon, "end-number": endNumber, "end-tag": endTag }, children);
  },
);

ToggleGroup.displayName = "ToggleGroup";
