"use client";

// AUTO-GENERATED from src/components/date-input/date-input.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDateInput } from "../web-components/n-date-input.js";
import { useElementHost } from "./element-host.js";

export type DateInputSize = "14" | "16" | "18";
export type DateInputSurface = "outlined" | "transparent";
export type DateInputMonthDisplay = "text" | "numeric";
export type DateInputDateOrder = "auto" | "ymd" | "dmy" | "mdy";

export type DateInputProps = React.HTMLAttributes<HTMLElement> & {
  value?: string;
  label?: string;
  showLabel?: boolean;
  description?: string;
  name?: string;
  size?: DateInputSize;
  surface?: DateInputSurface;
  placeholder?: string;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  errorMessage?: string;
  monthDisplay?: DateInputMonthDisplay;
  dateOrder?: DateInputDateOrder;
  locale?: string;
  onDateInput?: (event: CustomEvent<{ value: string; draft: string; valid: boolean }>) => void;
  onDateChange?: (event: CustomEvent<{ value: string }>) => void;
};

export const DateInput = React.forwardRef<HTMLElement, DateInputProps>(
  ({ value, label, showLabel, description, name, size, surface, placeholder, min, max, required, disabled, readOnly, invalid, errorMessage, monthDisplay, dateOrder, locale, onDateInput, onDateChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNDateInput, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onDateInput) {
        const handler = onDateInput as EventListener;
        node.addEventListener("date-input", handler);
        cleanups.push(() => node.removeEventListener("date-input", handler));
      }
      if (onDateChange) {
        const handler = onDateChange as EventListener;
        node.addEventListener("date-change", handler);
        cleanups.push(() => node.removeEventListener("date-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onDateInput, onDateChange]);
    return React.createElement("n-date-input", { ...props, ref, "defer-hydration": "", value, label, "show-label": showLabel === false ? "false" : showLabel, description, name, size, surface, placeholder, min, max, required: required === false ? "false" : required, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, invalid: invalid === false ? "false" : invalid, "error-message": errorMessage, "month-display": monthDisplay, "date-order": dateOrder, locale }, children);
  },
);

DateInput.displayName = "DateInput";
