"use client";

// AUTO-GENERATED from src/components/checkbox/checkbox.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCheckbox } from "../web-components/n-checkbox.js";
import { useElementHost } from "./element-host.js";

export type CheckboxAppearance = "neutral" | "brand";
export type CheckboxSize = "14" | "16" | "18";
export type CheckboxClickArea = "control-and-label" | "control";
export type CheckboxShape = "rectangle" | "round";

export type CheckboxProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: CheckboxAppearance;
  label?: string;
  showLabel?: boolean;
  description?: string;
  size?: CheckboxSize;
  clickArea?: CheckboxClickArea;
  shape?: CheckboxShape;
  floating?: boolean;
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  name?: string;
  value?: string;
  onCheckboxChange?: (event: CustomEvent<{ checked: boolean; indeterminate: boolean }>) => void;
};

export const Checkbox = React.forwardRef<HTMLElement, CheckboxProps>(
  ({ appearance, label, showLabel, description, size, clickArea, shape, floating, checked, indeterminate, disabled, readOnly, required, invalid, name, value, onCheckboxChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCheckbox, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onCheckboxChange) {
        const handler = onCheckboxChange as EventListener;
        node.addEventListener("checkbox-change", handler);
        cleanups.push(() => node.removeEventListener("checkbox-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onCheckboxChange]);
    return React.createElement("n-checkbox", { ...props, ref, "defer-hydration": "", appearance, label, "show-label": showLabel === false ? "false" : showLabel, description, size, "click-area": clickArea, shape, floating: floating === false ? "false" : floating, checked: checked === false ? "false" : checked, indeterminate: indeterminate === false ? "false" : indeterminate, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, required: required === false ? "false" : required, invalid: invalid === false ? "false" : invalid, name, value }, children);
  },
);

Checkbox.displayName = "Checkbox";
