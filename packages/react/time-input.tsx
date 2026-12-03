"use client";

// AUTO-GENERATED from src/components/time-input/time-input.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTimeInput } from "../web-components/n-time-input.js";
import { useElementHost } from "./element-host.js";

export type TimeInputSize = "14" | "16" | "18";
export type TimeInputSurface = "outlined" | "transparent";
export type TimeInputHourCycle = "12" | "24";

export type TimeInputProps = React.HTMLAttributes<HTMLElement> & {
  value?: string;
  label?: string;
  showLabel?: boolean;
  description?: string;
  name?: string;
  size?: TimeInputSize;
  surface?: TimeInputSurface;
  placeholder?: string;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  errorMessage?: string;
  hourCycle?: TimeInputHourCycle;
  minuteStep?: number;
  onTimeInput?: (event: CustomEvent<{ value: string; draft: string; valid: boolean }>) => void;
  onTimeChange?: (event: CustomEvent<{ value: string }>) => void;
};

export const TimeInput = React.forwardRef<HTMLElement, TimeInputProps>(
  ({ value, label, showLabel, description, name, size, surface, placeholder, min, max, required, disabled, readOnly, invalid, errorMessage, hourCycle, minuteStep, onTimeInput, onTimeChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNTimeInput, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onTimeInput) {
        const handler = onTimeInput as EventListener;
        node.addEventListener("time-input", handler);
        cleanups.push(() => node.removeEventListener("time-input", handler));
      }
      if (onTimeChange) {
        const handler = onTimeChange as EventListener;
        node.addEventListener("time-change", handler);
        cleanups.push(() => node.removeEventListener("time-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onTimeInput, onTimeChange]);
    return React.createElement("n-time-input", { ...props, ref, "defer-hydration": "", value, label, "show-label": showLabel === false ? "false" : showLabel, description, name, size, surface, placeholder, min, max, required: required === false ? "false" : required, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, invalid: invalid === false ? "false" : invalid, "error-message": errorMessage, "hour-cycle": hourCycle, "minute-step": minuteStep }, children);
  },
);

TimeInput.displayName = "TimeInput";
