"use client";

// AUTO-GENERATED from src/components/chip-group/chip-group.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNChipGroup } from "../web-components/n-chip-group.js";
import { useElementHost } from "./element-host.js";

export type ChipGroupAppearance = "neutral" | "brand";
export type ChipGroupSelection = "none" | "single" | "multiple";
export type ChipGroupWidth = "content" | "full";

export type ChipGroupProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: ChipGroupAppearance;
  label?: string;
  nowrap?: boolean;
  selection?: ChipGroupSelection;
  width?: ChipGroupWidth;
  onChipGroupChange?: (event: CustomEvent<{ selection: "none" | "single" | "multiple"; index: number; selected: boolean; selectedIndexes: number[]; selectedValues: string[] }>) => void;
};

export const ChipGroup = React.forwardRef<HTMLElement, ChipGroupProps>(
  ({ appearance, label, nowrap, selection, width, onChipGroupChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNChipGroup, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onChipGroupChange) {
        const handler = onChipGroupChange as EventListener;
        node.addEventListener("chip-group-change", handler);
        cleanups.push(() => node.removeEventListener("chip-group-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onChipGroupChange]);
    return React.createElement("n-chip-group", { ...props, ref, "defer-hydration": "", appearance, label, nowrap: nowrap === false ? "false" : nowrap, selection, width }, children);
  },
);

ChipGroup.displayName = "ChipGroup";
