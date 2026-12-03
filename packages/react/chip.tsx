"use client";

// AUTO-GENERATED from src/components/chip/chip.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNChip } from "../web-components/n-chip.js";
import { useElementHost } from "./element-host.js";

export type ChipAppearance = "neutral" | "brand";
export type ChipSize = "14" | "16" | "18";
export type ChipTrailing = "none" | "remove" | "menu";

export type ChipProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: ChipAppearance;
  slots?: string;
  size?: ChipSize;
  label?: string;
  icon?: string;
  endIcon?: string;
  selectable?: boolean;
  selected?: boolean;
  elevated?: boolean;
  trailing?: ChipTrailing;
  bodyInert?: boolean;
  trailingLabel?: string;
  disabled?: boolean;
  softDisabled?: boolean;
  alwaysFocusable?: boolean;
  dragged?: boolean;
  href?: string;
  target?: string;
  onChipChange?: (event: CustomEvent<{ selected: boolean }>) => void;
  onChipRemove?: (event: CustomEvent<{ label: string }>) => void;
  onChipMenu?: (event: CustomEvent<{ label: string }>) => void;
};

export const Chip = React.forwardRef<HTMLElement, ChipProps>(
  ({ appearance, slots, size, label, icon, endIcon, selectable, selected, elevated, trailing, bodyInert, trailingLabel, disabled, softDisabled, alwaysFocusable, dragged, href, target, onChipChange, onChipRemove, onChipMenu, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNChip, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onChipChange) {
        const handler = onChipChange as EventListener;
        node.addEventListener("chip-change", handler);
        cleanups.push(() => node.removeEventListener("chip-change", handler));
      }
      if (onChipRemove) {
        const handler = onChipRemove as EventListener;
        node.addEventListener("chip-remove", handler);
        cleanups.push(() => node.removeEventListener("chip-remove", handler));
      }
      if (onChipMenu) {
        const handler = onChipMenu as EventListener;
        node.addEventListener("chip-menu", handler);
        cleanups.push(() => node.removeEventListener("chip-menu", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onChipChange, onChipRemove, onChipMenu]);
    return React.createElement("n-chip", { ...props, ref, "defer-hydration": "", appearance, slots, size, label, icon, "end-icon": endIcon, selectable: selectable === false ? "false" : selectable, selected: selected === false ? "false" : selected, elevated: elevated === false ? "false" : elevated, trailing, "body-inert": bodyInert === false ? "false" : bodyInert, "trailing-label": trailingLabel, disabled: disabled === false ? "false" : disabled, "soft-disabled": softDisabled === false ? "false" : softDisabled, "always-focusable": alwaysFocusable === false ? "false" : alwaysFocusable, dragged: dragged === false ? "false" : dragged, href, target }, children);
  },
);

Chip.displayName = "Chip";
