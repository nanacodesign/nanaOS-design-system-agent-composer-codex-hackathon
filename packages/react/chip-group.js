"use client";

// AUTO-GENERATED from src/components/chip-group/chip-group.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNChipGroup } from "../web-components/n-chip-group.js";
import { useElementHost } from "./element-host.js";

export const ChipGroup = React.forwardRef(
  ({ appearance, label, nowrap, selection, width, onChipGroupChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNChipGroup, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onChipGroupChange) {
        node.addEventListener("chip-group-change", onChipGroupChange);
        cleanups.push(() => node.removeEventListener("chip-group-change", onChipGroupChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onChipGroupChange]);
    return React.createElement("n-chip-group", { ...props, ref, "defer-hydration": "", appearance, label, nowrap: nowrap === false ? "false" : nowrap, selection, width }, children);
  },
);

ChipGroup.displayName = "ChipGroup";
