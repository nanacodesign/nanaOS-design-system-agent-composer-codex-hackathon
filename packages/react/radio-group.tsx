"use client";

// AUTO-GENERATED from src/components/radio-group/radio-group.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNRadioGroup } from "../web-components/n-radio-group.js";
import { useElementHost } from "./element-host.js";

export type RadioGroupSize = "14" | "16" | "18";
export type RadioGroupEmphasis = "base" | "dim1" | "dim2" | "dim3";
export type RadioGroupBorderRadius = "0" | "8" | "16" | "24" | "32" | "800";
export type RadioGroupAccessory = "none" | "start" | "end" | "both";
export type RadioGroupStartAccessoryVerticalAlign = "start" | "center" | "end";
export type RadioGroupEndAccessoryVerticalAlign = "start" | "center" | "end";
export type RadioGroupWidth = "full" | "content";
export type RadioGroupDividerStyle = "solid" | "dashed" | "none";
export type RadioGroupTruncate = "none" | "ellipsis" | "fade";
export type RadioGroupReorderHandle = "none" | "invisible" | "auto-hide" | "visible";
export type RadioGroupReorderStyle = "live" | "indicator";
export type RadioGroupDropDot = "start" | "both" | "none";
export type RadioGroupAppearance = "neutral" | "brand";
export type RadioGroupOrientation = "vertical" | "horizontal";
export type RadioGroupKind = "base" | "card" | "list";

export type RadioGroupProps = React.HTMLAttributes<HTMLElement> & {
  size?: RadioGroupSize;
  slots?: string;
  compact?: boolean;
  choice?: boolean;
  emphasis?: RadioGroupEmphasis;
  borderRadius?: RadioGroupBorderRadius;
  accessory?: RadioGroupAccessory;
  startAccessoryVerticalAlign?: RadioGroupStartAccessoryVerticalAlign;
  endAccessoryVerticalAlign?: RadioGroupEndAccessoryVerticalAlign;
  width?: RadioGroupWidth;
  dividerStyle?: RadioGroupDividerStyle;
  truncate?: RadioGroupTruncate;
  reorderHandle?: RadioGroupReorderHandle;
  reorderStyle?: RadioGroupReorderStyle;
  dropDot?: RadioGroupDropDot;
  appearance?: RadioGroupAppearance;
  label?: string;
  legend?: string;
  description?: string;
  name?: string;
  value?: string;
  orientation?: RadioGroupOrientation;
  kind?: RadioGroupKind;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  onRadioGroupChange?: (event: CustomEvent<{ value: string; index: number }>) => void;
};

export const RadioGroup = React.forwardRef<HTMLElement, RadioGroupProps>(
  ({ size, slots, compact, choice, emphasis, borderRadius, accessory, startAccessoryVerticalAlign, endAccessoryVerticalAlign, width, dividerStyle, truncate, reorderHandle, reorderStyle, dropDot, appearance, label, legend, description, name, value, orientation, kind, disabled, required, invalid, onRadioGroupChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNRadioGroup, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onRadioGroupChange) {
        const handler = onRadioGroupChange as EventListener;
        node.addEventListener("radio-group-change", handler);
        cleanups.push(() => node.removeEventListener("radio-group-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onRadioGroupChange]);
    return React.createElement("n-radio-group", { ...props, ref, "defer-hydration": "", size, slots, compact: compact === false ? "false" : compact, choice: choice === false ? "false" : choice, emphasis, "border-radius": borderRadius, accessory, "start-accessory-vertical-align": startAccessoryVerticalAlign, "end-accessory-vertical-align": endAccessoryVerticalAlign, width, "divider-style": dividerStyle, truncate, "reorder-handle": reorderHandle, "reorder-style": reorderStyle, "drop-dot": dropDot, appearance, label, legend, description, name, value, orientation, kind, disabled: disabled === false ? "false" : disabled, required: required === false ? "false" : required, invalid: invalid === false ? "false" : invalid }, children);
  },
);

RadioGroup.displayName = "RadioGroup";
