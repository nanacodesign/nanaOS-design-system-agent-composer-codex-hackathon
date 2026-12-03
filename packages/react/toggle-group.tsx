"use client";

// AUTO-GENERATED from src/components/toggle-group/toggle-group.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNToggleGroup } from "../web-components/n-toggle-group.js";
import { useElementHost } from "./element-host.js";

export type ToggleGroupSelectionMode = "single" | "multiple";
export type ToggleGroupSelectionIndicator = "block" | "line";
export type ToggleGroupSize = "14" | "16" | "18";
export type ToggleGroupShape = "rectangle" | "round";
export type ToggleGroupLayout = "standalone" | "grouped";
export type ToggleGroupOrientation = "horizontal" | "vertical";
export type ToggleGroupOverflow = "separate" | "joined" | "scroll";
export type ToggleGroupSurface = "outlined" | "filled";

export type ToggleGroupProps = React.HTMLAttributes<HTMLElement> & {
  slots?: string;
  selectionMode?: ToggleGroupSelectionMode;
  selectionIndicator?: ToggleGroupSelectionIndicator;
  value?: string;
  defaultValue?: string;
  items?: string;
  options?: Array<{ label: string; value?: string; icon?: string; iconFill?: boolean; tooltip?: string; disabled?: boolean }>;
  size?: ToggleGroupSize;
  shape?: ToggleGroupShape;
  layout?: ToggleGroupLayout;
  orientation?: ToggleGroupOrientation;
  overflow?: ToggleGroupOverflow;
  disabled?: boolean;
  label?: string;
  surface?: ToggleGroupSurface;
  startIcon?: string;
  startNumber?: string;
  startTag?: string;
  endIcon?: string;
  endNumber?: string;
  endTag?: string;
  onToggleGroupChange?: (event: CustomEvent<{ value: string; values: string[] }>) => void;
};

export const ToggleGroup = React.forwardRef<HTMLElement, ToggleGroupProps>(
  ({ slots, selectionMode, selectionIndicator, value, defaultValue, items, options, size, shape, layout, orientation, overflow, disabled, label, surface, startIcon, startNumber, startTag, endIcon, endNumber, endTag, onToggleGroupChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNToggleGroup, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onToggleGroupChange) {
        const handler = onToggleGroupChange as EventListener;
        node.addEventListener("toggle-group-change", handler);
        cleanups.push(() => node.removeEventListener("toggle-group-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onToggleGroupChange]);
    return React.createElement("n-toggle-group", { ...props, ref, "defer-hydration": "", slots, "selection-mode": selectionMode, "selection-indicator": selectionIndicator, value, "default-value": defaultValue, items, options: serializedOptions, size, shape, layout, orientation, overflow, disabled: disabled === false ? "false" : disabled, label, surface, "start-icon": startIcon, "start-number": startNumber, "start-tag": startTag, "end-icon": endIcon, "end-number": endNumber, "end-tag": endTag }, children);
  },
);

ToggleGroup.displayName = "ToggleGroup";
