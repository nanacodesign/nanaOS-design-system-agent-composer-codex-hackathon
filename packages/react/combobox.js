"use client";

// AUTO-GENERATED from src/components/combobox/combobox.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCombobox } from "../web-components/n-combobox.js";
import { useElementHost } from "./element-host.js";

export const Combobox = React.forwardRef(
  ({ size, slots, surface, label, description, items, options, selectedOptions, filter, loading, loadingText, placeholder, icon, value, defaultValue, emptyText, createLabel, createQueryLabel, open, multiSelect, autoHighlight, allowCustomValue, invalid, disabled, onComboboxChange, onComboboxCreate, onComboboxQueryChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCombobox, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    const serializedSelectedOptions = Array.isArray(selectedOptions) ? JSON.stringify(selectedOptions) : selectedOptions;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onComboboxChange) {
        node.addEventListener("combobox-change", onComboboxChange);
        cleanups.push(() => node.removeEventListener("combobox-change", onComboboxChange));
      }
      if (onComboboxCreate) {
        node.addEventListener("combobox-create", onComboboxCreate);
        cleanups.push(() => node.removeEventListener("combobox-create", onComboboxCreate));
      }
      if (onComboboxQueryChange) {
        node.addEventListener("combobox-query-change", onComboboxQueryChange);
        cleanups.push(() => node.removeEventListener("combobox-query-change", onComboboxQueryChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onComboboxChange, onComboboxCreate, onComboboxQueryChange]);
    return React.createElement("n-combobox", { ...props, ref, "defer-hydration": "", size, slots, surface, label, description, items, options: serializedOptions, "selected-options": serializedSelectedOptions, filter, loading: loading === false ? "false" : loading, "loading-text": loadingText, placeholder, icon, value, "default-value": defaultValue, "empty-text": emptyText, "create-label": createLabel, "create-query-label": createQueryLabel, open: open === false ? "false" : open, "multi-select": multiSelect === false ? "false" : multiSelect, "auto-highlight": autoHighlight === false ? "false" : autoHighlight, "allow-custom-value": allowCustomValue === false ? "false" : allowCustomValue, invalid: invalid === false ? "false" : invalid, disabled: disabled === false ? "false" : disabled }, children);
  },
);

Combobox.displayName = "Combobox";
