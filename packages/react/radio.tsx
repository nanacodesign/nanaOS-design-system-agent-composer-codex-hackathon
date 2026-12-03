"use client";

// AUTO-GENERATED from src/components/radio/radio.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNRadio } from "../web-components/n-radio.js";
import { useElementHost } from "./element-host.js";

export type RadioEmphasis = "base" | "dim1" | "dim2" | "dim3";
export type RadioBorderRadius = "0" | "8" | "16" | "24" | "32" | "800";
export type RadioAccessory = "none" | "start" | "end" | "both";
export type RadioStartAccessoryVerticalAlign = "start" | "center" | "end";
export type RadioEndAccessoryVerticalAlign = "start" | "center" | "end";
export type RadioWidth = "full" | "content";
export type RadioDividerStyle = "solid" | "dashed" | "none";
export type RadioTruncate = "none" | "ellipsis" | "fade";
export type RadioReorderHandle = "none" | "invisible" | "auto-hide" | "visible";
export type RadioReorderStyle = "live" | "indicator";
export type RadioDropDot = "start" | "both" | "none";
export type RadioAppearance = "neutral" | "brand";
export type RadioSize = "14" | "16" | "18";
export type RadioKind = "base" | "card" | "list";

export type RadioProps = React.HTMLAttributes<HTMLElement> & {
  slots?: string;
  compact?: boolean;
  choice?: boolean;
  emphasis?: RadioEmphasis;
  borderRadius?: RadioBorderRadius;
  accessory?: RadioAccessory;
  startAccessoryVerticalAlign?: RadioStartAccessoryVerticalAlign;
  endAccessoryVerticalAlign?: RadioEndAccessoryVerticalAlign;
  width?: RadioWidth;
  dividerStyle?: RadioDividerStyle;
  truncate?: RadioTruncate;
  reorderHandle?: RadioReorderHandle;
  reorderStyle?: RadioReorderStyle;
  dropDot?: RadioDropDot;
  appearance?: RadioAppearance;
  label?: string;
  description?: string;
  size?: RadioSize;
  kind?: RadioKind;
  showLabel?: boolean;
  checked?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  name?: string;
  value?: string;
  onRadioChange?: (event: CustomEvent<{ checked: boolean; value: string }>) => void;
};

export const Radio = React.forwardRef<HTMLElement, RadioProps>(
  ({ slots, compact, choice, emphasis, borderRadius, accessory, startAccessoryVerticalAlign, endAccessoryVerticalAlign, width, dividerStyle, truncate, reorderHandle, reorderStyle, dropDot, appearance, label, description, size, kind, showLabel, checked, disabled, readOnly, required, invalid, name, value, onRadioChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNRadio, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onRadioChange) {
        const handler = onRadioChange as EventListener;
        node.addEventListener("radio-change", handler);
        cleanups.push(() => node.removeEventListener("radio-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onRadioChange]);
    return React.createElement("n-radio", { ...props, ref, "defer-hydration": "", slots, compact: compact === false ? "false" : compact, choice: choice === false ? "false" : choice, emphasis, "border-radius": borderRadius, accessory, "start-accessory-vertical-align": startAccessoryVerticalAlign, "end-accessory-vertical-align": endAccessoryVerticalAlign, width, "divider-style": dividerStyle, truncate, "reorder-handle": reorderHandle, "reorder-style": reorderStyle, "drop-dot": dropDot, appearance, label, description, size, kind, "show-label": showLabel === false ? "false" : showLabel, checked: checked === false ? "false" : checked, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, required: required === false ? "false" : required, invalid: invalid === false ? "false" : invalid, name, value }, children);
  },
);

Radio.displayName = "Radio";
