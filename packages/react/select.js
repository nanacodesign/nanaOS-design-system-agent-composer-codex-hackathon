"use client";

// AUTO-GENERATED from src/components/select/select.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSelect } from "../web-components/n-select.js";
import { useElementHost } from "./element-host.js";

export const Select = React.forwardRef(
  ({ size, surface, label, ariaLabel, items, options, placeholder, value, defaultValue, name, required, description, supporting, disabledItems, open, invalid, disabled, readOnly, onSelectChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNSelect, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onSelectChange) {
        node.addEventListener("select-change", onSelectChange);
        cleanups.push(() => node.removeEventListener("select-change", onSelectChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onSelectChange]);
    return React.createElement("n-select", { ...props, ref, "defer-hydration": "", size, surface, label, "aria-label": ariaLabel, items, options: serializedOptions, placeholder, value, "default-value": defaultValue, name, required: required === false ? "false" : required, description, supporting, "disabled-items": disabledItems, open: open === false ? "false" : open, invalid: invalid === false ? "false" : invalid, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly }, children);
  },
);

Select.displayName = "Select";
