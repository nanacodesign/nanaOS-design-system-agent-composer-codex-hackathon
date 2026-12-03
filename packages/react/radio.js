"use client";

// AUTO-GENERATED from src/components/radio/radio.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNRadio } from "../web-components/n-radio.js";
import { useElementHost } from "./element-host.js";

export const Radio = React.forwardRef(
  ({ slots, compact, choice, emphasis, borderRadius, accessory, startAccessoryVerticalAlign, endAccessoryVerticalAlign, width, dividerStyle, truncate, reorderHandle, reorderStyle, dropDot, appearance, label, description, size, kind, showLabel, checked, disabled, readOnly, required, invalid, name, value, onRadioChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNRadio, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onRadioChange) {
        node.addEventListener("radio-change", onRadioChange);
        cleanups.push(() => node.removeEventListener("radio-change", onRadioChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onRadioChange]);
    return React.createElement("n-radio", { ...props, ref, "defer-hydration": "", slots, compact: compact === false ? "false" : compact, choice: choice === false ? "false" : choice, emphasis, "border-radius": borderRadius, accessory, "start-accessory-vertical-align": startAccessoryVerticalAlign, "end-accessory-vertical-align": endAccessoryVerticalAlign, width, "divider-style": dividerStyle, truncate, "reorder-handle": reorderHandle, "reorder-style": reorderStyle, "drop-dot": dropDot, appearance, label, description, size, kind, "show-label": showLabel === false ? "false" : showLabel, checked: checked === false ? "false" : checked, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, required: required === false ? "false" : required, invalid: invalid === false ? "false" : invalid, name, value }, children);
  },
);

Radio.displayName = "Radio";
