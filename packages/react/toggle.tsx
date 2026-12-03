"use client";

// AUTO-GENERATED from src/components/toggle/toggle.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNToggle } from "../web-components/n-toggle.js";
import { useElementHost } from "./element-host.js";

export type ToggleSurface = "outlined" | "filled" | "transparent";
export type ToggleSize = "14" | "16" | "18";
export type ToggleShape = "rectangle" | "round";

export type ToggleProps = React.HTMLAttributes<HTMLElement> & {
  label?: string;
  slots?: string;
  pressed?: boolean;
  disabled?: boolean;
  surface?: ToggleSurface;
  size?: ToggleSize;
  shape?: ToggleShape;
  startIcon?: string;
  startNumber?: string;
  startTag?: string;
  endIcon?: string;
  endNumber?: string;
  endTag?: string;
  onToggleChange?: (event: CustomEvent<{ pressed: boolean; previousPressed: boolean }>) => void;
};

export const Toggle = React.forwardRef<HTMLElement, ToggleProps>(
  ({ label, slots, pressed, disabled, surface, size, shape, startIcon, startNumber, startTag, endIcon, endNumber, endTag, onToggleChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNToggle, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onToggleChange) {
        const handler = onToggleChange as EventListener;
        node.addEventListener("toggle-change", handler);
        cleanups.push(() => node.removeEventListener("toggle-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onToggleChange]);
    return React.createElement("n-toggle", { ...props, ref, "defer-hydration": "", label, slots, pressed: pressed === false ? "false" : pressed, disabled: disabled === false ? "false" : disabled, surface, size, shape, "start-icon": startIcon, "start-number": startNumber, "start-tag": startTag, "end-icon": endIcon, "end-number": endNumber, "end-tag": endTag }, children);
  },
);

Toggle.displayName = "Toggle";
