"use client";

// AUTO-GENERATED from src/components/checkbox/checkbox.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCheckbox } from "../web-components/n-checkbox.js";
import { useElementHost } from "./element-host.js";

export const Checkbox = React.forwardRef(
  ({ appearance, label, showLabel, description, size, clickArea, shape, floating, checked, indeterminate, disabled, readOnly, required, invalid, name, value, onCheckboxChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCheckbox, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onCheckboxChange) {
        node.addEventListener("checkbox-change", onCheckboxChange);
        cleanups.push(() => node.removeEventListener("checkbox-change", onCheckboxChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onCheckboxChange]);
    return React.createElement("n-checkbox", { ...props, ref, "defer-hydration": "", appearance, label, "show-label": showLabel === false ? "false" : showLabel, description, size, "click-area": clickArea, shape, floating: floating === false ? "false" : floating, checked: checked === false ? "false" : checked, indeterminate: indeterminate === false ? "false" : indeterminate, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, required: required === false ? "false" : required, invalid: invalid === false ? "false" : invalid, name, value }, children);
  },
);

Checkbox.displayName = "Checkbox";
