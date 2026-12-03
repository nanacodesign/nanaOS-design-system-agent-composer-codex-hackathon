"use client";

// AUTO-GENERATED from src/components/binary-selector/binary-selector.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNBinarySelector } from "../web-components/n-binary-selector.js";
import { useElementHost } from "./element-host.js";

export const BinarySelector = React.forwardRef(
  ({ label, value, options, surface, slots, displayValue, size, shape, onBinarySelectorChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNBinarySelector, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onBinarySelectorChange) {
        node.addEventListener("binary-selector-change", onBinarySelectorChange);
        cleanups.push(() => node.removeEventListener("binary-selector-change", onBinarySelectorChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onBinarySelectorChange]);
    return React.createElement("n-binary-selector", { ...props, ref, "defer-hydration": "", label, value, options: serializedOptions, surface, slots, "display-value": displayValue, size, shape }, children);
  },
);

BinarySelector.displayName = "BinarySelector";
