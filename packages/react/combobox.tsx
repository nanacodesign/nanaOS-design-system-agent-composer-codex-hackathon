"use client";

// AUTO-GENERATED from src/components/combobox/combobox.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCombobox } from "../web-components/n-combobox.js";
import { useElementHost } from "./element-host.js";

export type ComboboxSize = "14" | "16" | "18";
export type ComboboxSurface = "outlined" | "elevated" | "transparent";
export type ComboboxFilter = "contains" | "none";

export type ComboboxProps = React.HTMLAttributes<HTMLElement> & {
  size?: ComboboxSize;
  slots?: string;
  surface?: ComboboxSurface;
  label?: string;
  description?: string;
  items?: string;
  options?: Array<{ label: string; value?: string }>;
  selectedOptions?: Array<{ label: string; value?: string }>;
  filter?: ComboboxFilter;
  loading?: boolean;
  loadingText?: string;
  placeholder?: string;
  icon?: string;
  value?: string;
  defaultValue?: string;
  emptyText?: string;
  createLabel?: string;
  createQueryLabel?: string;
  open?: boolean;
  multiSelect?: boolean;
  autoHighlight?: boolean;
  allowCustomValue?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  onComboboxChange?: (event: CustomEvent<{ value: string; label: string; values: string[]; labels: string[] }>) => void;
  onComboboxCreate?: (event: CustomEvent<{ query: string }>) => void;
  onComboboxQueryChange?: (event: CustomEvent<{ query: string }>) => void;
};

export const Combobox = React.forwardRef<HTMLElement, ComboboxProps>(
  ({ size, slots, surface, label, description, items, options, selectedOptions, filter, loading, loadingText, placeholder, icon, value, defaultValue, emptyText, createLabel, createQueryLabel, open, multiSelect, autoHighlight, allowCustomValue, invalid, disabled, onComboboxChange, onComboboxCreate, onComboboxQueryChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCombobox, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    const serializedSelectedOptions = Array.isArray(selectedOptions) ? JSON.stringify(selectedOptions) : selectedOptions;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onComboboxChange) {
        const handler = onComboboxChange as EventListener;
        node.addEventListener("combobox-change", handler);
        cleanups.push(() => node.removeEventListener("combobox-change", handler));
      }
      if (onComboboxCreate) {
        const handler = onComboboxCreate as EventListener;
        node.addEventListener("combobox-create", handler);
        cleanups.push(() => node.removeEventListener("combobox-create", handler));
      }
      if (onComboboxQueryChange) {
        const handler = onComboboxQueryChange as EventListener;
        node.addEventListener("combobox-query-change", handler);
        cleanups.push(() => node.removeEventListener("combobox-query-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onComboboxChange, onComboboxCreate, onComboboxQueryChange]);
    return React.createElement("n-combobox", { ...props, ref, "defer-hydration": "", size, slots, surface, label, description, items, options: serializedOptions, "selected-options": serializedSelectedOptions, filter, loading: loading === false ? "false" : loading, "loading-text": loadingText, placeholder, icon, value, "default-value": defaultValue, "empty-text": emptyText, "create-label": createLabel, "create-query-label": createQueryLabel, open: open === false ? "false" : open, "multi-select": multiSelect === false ? "false" : multiSelect, "auto-highlight": autoHighlight === false ? "false" : autoHighlight, "allow-custom-value": allowCustomValue === false ? "false" : allowCustomValue, invalid: invalid === false ? "false" : invalid, disabled: disabled === false ? "false" : disabled }, children);
  },
);

Combobox.displayName = "Combobox";
