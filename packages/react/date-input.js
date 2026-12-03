"use client";

// AUTO-GENERATED from src/components/date-input/date-input.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDateInput } from "../web-components/n-date-input.js";
import { useElementHost } from "./element-host.js";

export const DateInput = React.forwardRef(
  ({ value, label, showLabel, description, name, size, surface, placeholder, min, max, required, disabled, readOnly, invalid, errorMessage, monthDisplay, dateOrder, locale, onDateInput, onDateChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNDateInput, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onDateInput) {
        node.addEventListener("date-input", onDateInput);
        cleanups.push(() => node.removeEventListener("date-input", onDateInput));
      }
      if (onDateChange) {
        node.addEventListener("date-change", onDateChange);
        cleanups.push(() => node.removeEventListener("date-change", onDateChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onDateInput, onDateChange]);
    return React.createElement("n-date-input", { ...props, ref, "defer-hydration": "", value, label, "show-label": showLabel === false ? "false" : showLabel, description, name, size, surface, placeholder, min, max, required: required === false ? "false" : required, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, invalid: invalid === false ? "false" : invalid, "error-message": errorMessage, "month-display": monthDisplay, "date-order": dateOrder, locale }, children);
  },
);

DateInput.displayName = "DateInput";
