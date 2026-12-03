"use client";

// AUTO-GENERATED from src/components/select/select.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSelect } from "../web-components/n-select.js";
import { useElementHost } from "./element-host.js";

export type SelectSize = "14" | "16" | "18";
export type SelectSurface = "outlined" | "elevated" | "transparent";

export type SelectProps = React.HTMLAttributes<HTMLElement> & {
  size?: SelectSize;
  surface?: SelectSurface;
  label?: string;
  ariaLabel?: string;
  items?: string;
  options?: Array<{ label: string; value?: string; disabled?: boolean }>;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  name?: string;
  required?: boolean;
  description?: string;
  supporting?: string;
  disabledItems?: string;
  open?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  onSelectChange?: (event: CustomEvent<{ value: string; label: string }>) => void;
};

export const Select = React.forwardRef<HTMLElement, SelectProps>(
  ({ size, surface, label, ariaLabel, items, options, placeholder, value, defaultValue, name, required, description, supporting, disabledItems, open, invalid, disabled, readOnly, onSelectChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNSelect, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onSelectChange) {
        const handler = onSelectChange as EventListener;
        node.addEventListener("select-change", handler);
        cleanups.push(() => node.removeEventListener("select-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onSelectChange]);
    return React.createElement("n-select", { ...props, ref, "defer-hydration": "", size, surface, label, "aria-label": ariaLabel, items, options: serializedOptions, placeholder, value, "default-value": defaultValue, name, required: required === false ? "false" : required, description, supporting, "disabled-items": disabledItems, open: open === false ? "false" : open, invalid: invalid === false ? "false" : invalid, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly }, children);
  },
);

Select.displayName = "Select";
