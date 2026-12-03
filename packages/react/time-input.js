"use client";

// AUTO-GENERATED from src/components/time-input/time-input.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTimeInput } from "../web-components/n-time-input.js";
import { useElementHost } from "./element-host.js";

export const TimeInput = React.forwardRef(
  ({ value, label, showLabel, description, name, size, surface, placeholder, min, max, required, disabled, readOnly, invalid, errorMessage, hourCycle, minuteStep, onTimeInput, onTimeChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNTimeInput, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onTimeInput) {
        node.addEventListener("time-input", onTimeInput);
        cleanups.push(() => node.removeEventListener("time-input", onTimeInput));
      }
      if (onTimeChange) {
        node.addEventListener("time-change", onTimeChange);
        cleanups.push(() => node.removeEventListener("time-change", onTimeChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onTimeInput, onTimeChange]);
    return React.createElement("n-time-input", { ...props, ref, "defer-hydration": "", value, label, "show-label": showLabel === false ? "false" : showLabel, description, name, size, surface, placeholder, min, max, required: required === false ? "false" : required, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, invalid: invalid === false ? "false" : invalid, "error-message": errorMessage, "hour-cycle": hourCycle, "minute-step": minuteStep }, children);
  },
);

TimeInput.displayName = "TimeInput";
