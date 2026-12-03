"use client";

// AUTO-GENERATED from src/components/switch/switch.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSwitch } from "../web-components/n-switch.js";
import { useElementHost } from "./element-host.js";

export type SwitchAppearance = "neutral" | "brand";
export type SwitchSize = "14" | "16" | "18";
export type SwitchControlPosition = "end" | "start";

export type SwitchProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: SwitchAppearance;
  label?: string;
  description?: string;
  checked?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  value?: string;
  uncheckedValue?: string;
  form?: string;
  size?: SwitchSize;
  controlPosition?: SwitchControlPosition;
  onSwitchChange?: (event: CustomEvent<{ checked: boolean; previousChecked: boolean }>) => void;
};

export const Switch = React.forwardRef<HTMLElement, SwitchProps>(
  ({ appearance, label, description, checked, disabled, readOnly, required, name, value, uncheckedValue, form, size, controlPosition, onSwitchChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNSwitch, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onSwitchChange) {
        const handler = onSwitchChange as EventListener;
        node.addEventListener("switch-change", handler);
        cleanups.push(() => node.removeEventListener("switch-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onSwitchChange]);
    return React.createElement("n-switch", { ...props, ref, "defer-hydration": "", appearance, label, description, checked: checked === false ? "false" : checked, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, required: required === false ? "false" : required, name, value, "unchecked-value": uncheckedValue, form, size, "control-position": controlPosition }, children);
  },
);

Switch.displayName = "Switch";
