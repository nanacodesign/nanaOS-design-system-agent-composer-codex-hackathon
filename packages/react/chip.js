"use client";

// AUTO-GENERATED from src/components/chip/chip.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNChip } from "../web-components/n-chip.js";
import { useElementHost } from "./element-host.js";

export const Chip = React.forwardRef(
  ({ appearance, slots, size, label, icon, endIcon, selectable, selected, elevated, trailing, bodyInert, trailingLabel, disabled, softDisabled, alwaysFocusable, dragged, href, target, onChipChange, onChipRemove, onChipMenu, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNChip, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onChipChange) {
        node.addEventListener("chip-change", onChipChange);
        cleanups.push(() => node.removeEventListener("chip-change", onChipChange));
      }
      if (onChipRemove) {
        node.addEventListener("chip-remove", onChipRemove);
        cleanups.push(() => node.removeEventListener("chip-remove", onChipRemove));
      }
      if (onChipMenu) {
        node.addEventListener("chip-menu", onChipMenu);
        cleanups.push(() => node.removeEventListener("chip-menu", onChipMenu));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onChipChange, onChipRemove, onChipMenu]);
    return React.createElement("n-chip", { ...props, ref, "defer-hydration": "", appearance, slots, size, label, icon, "end-icon": endIcon, selectable: selectable === false ? "false" : selectable, selected: selected === false ? "false" : selected, elevated: elevated === false ? "false" : elevated, trailing, "body-inert": bodyInert === false ? "false" : bodyInert, "trailing-label": trailingLabel, disabled: disabled === false ? "false" : disabled, "soft-disabled": softDisabled === false ? "false" : softDisabled, "always-focusable": alwaysFocusable === false ? "false" : alwaysFocusable, dragged: dragged === false ? "false" : dragged, href, target }, children);
  },
);

Chip.displayName = "Chip";
