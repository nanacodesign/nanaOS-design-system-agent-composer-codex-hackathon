"use client";

// AUTO-GENERATED from src/components/radio-group/radio-group.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNRadioGroup } from "../web-components/n-radio-group.js";
import { useElementHost } from "./element-host.js";

export const RadioGroup = React.forwardRef(
  ({ size, slots, compact, choice, emphasis, borderRadius, accessory, startAccessoryVerticalAlign, endAccessoryVerticalAlign, width, dividerStyle, truncate, reorderHandle, reorderStyle, dropDot, appearance, label, legend, description, name, value, orientation, kind, disabled, required, invalid, onRadioGroupChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNRadioGroup, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onRadioGroupChange) {
        node.addEventListener("radio-group-change", onRadioGroupChange);
        cleanups.push(() => node.removeEventListener("radio-group-change", onRadioGroupChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onRadioGroupChange]);
    return React.createElement("n-radio-group", { ...props, ref, "defer-hydration": "", size, slots, compact: compact === false ? "false" : compact, choice: choice === false ? "false" : choice, emphasis, "border-radius": borderRadius, accessory, "start-accessory-vertical-align": startAccessoryVerticalAlign, "end-accessory-vertical-align": endAccessoryVerticalAlign, width, "divider-style": dividerStyle, truncate, "reorder-handle": reorderHandle, "reorder-style": reorderStyle, "drop-dot": dropDot, appearance, label, legend, description, name, value, orientation, kind, disabled: disabled === false ? "false" : disabled, required: required === false ? "false" : required, invalid: invalid === false ? "false" : invalid }, children);
  },
);

RadioGroup.displayName = "RadioGroup";
