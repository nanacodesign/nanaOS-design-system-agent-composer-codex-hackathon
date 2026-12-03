"use client";

// AUTO-GENERATED from src/components/binary-selector/binary-selector.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNBinarySelector } from "../web-components/n-binary-selector.js";
import { useElementHost } from "./element-host.js";

export type BinarySelectorSurface = "outlined" | "filled" | "transparent";
export type BinarySelectorDisplayValue = "current" | "next";
export type BinarySelectorSize = "14" | "16" | "18";
export type BinarySelectorShape = "rectangle" | "round";

export type BinarySelectorProps = React.HTMLAttributes<HTMLElement> & {
  label?: string;
  value?: string;
  options?: Array<{ value: string; label: string; icon?: string; iconFill?: boolean; lang?: string }>;
  surface?: BinarySelectorSurface;
  slots?: string;
  displayValue?: BinarySelectorDisplayValue;
  size?: BinarySelectorSize;
  shape?: BinarySelectorShape;
  onBinarySelectorChange?: (event: CustomEvent<{ value: string; previousValue: string }>) => void;
};

export const BinarySelector = React.forwardRef<HTMLElement, BinarySelectorProps>(
  ({ label, value, options, surface, slots, displayValue, size, shape, onBinarySelectorChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNBinarySelector, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onBinarySelectorChange) {
        const handler = onBinarySelectorChange as EventListener;
        node.addEventListener("binary-selector-change", handler);
        cleanups.push(() => node.removeEventListener("binary-selector-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onBinarySelectorChange]);
    return React.createElement("n-binary-selector", { ...props, ref, "defer-hydration": "", label, value, options: serializedOptions, surface, slots, "display-value": displayValue, size, shape }, children);
  },
);

BinarySelector.displayName = "BinarySelector";
