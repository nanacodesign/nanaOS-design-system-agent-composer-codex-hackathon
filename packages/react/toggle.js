"use client";

// AUTO-GENERATED from src/components/toggle/toggle.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNToggle } from "../web-components/n-toggle.js";
import { useElementHost } from "./element-host.js";

export const Toggle = React.forwardRef(
  ({ label, slots, pressed, disabled, surface, size, shape, startIcon, startNumber, startTag, endIcon, endNumber, endTag, onToggleChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNToggle, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onToggleChange) {
        node.addEventListener("toggle-change", onToggleChange);
        cleanups.push(() => node.removeEventListener("toggle-change", onToggleChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onToggleChange]);
    return React.createElement("n-toggle", { ...props, ref, "defer-hydration": "", label, slots, pressed: pressed === false ? "false" : pressed, disabled: disabled === false ? "false" : disabled, surface, size, shape, "start-icon": startIcon, "start-number": startNumber, "start-tag": startTag, "end-icon": endIcon, "end-number": endNumber, "end-tag": endTag }, children);
  },
);

Toggle.displayName = "Toggle";
