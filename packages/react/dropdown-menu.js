"use client";

// AUTO-GENERATED from src/components/dropdown-menu/dropdown-menu.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDropdownMenu } from "../web-components/n-dropdown-menu.js";
import { useElementHost } from "./element-host.js";

export const DropdownMenu = React.forwardRef(
  ({ slots, options, surface, label, icon, compactIcon, openOn, items, selection, selected, width, columns, side, anchorRect, layout, shortcutSurface, open, disabled, onDropdownMenuSelect, onDropdownMenuChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNDropdownMenu, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    const serializedAnchorRect = anchorRect !== null && typeof anchorRect === "object" ? JSON.stringify(anchorRect) : anchorRect;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onDropdownMenuSelect) {
        node.addEventListener("dropdown-menu-select", onDropdownMenuSelect);
        cleanups.push(() => node.removeEventListener("dropdown-menu-select", onDropdownMenuSelect));
      }
      if (onDropdownMenuChange) {
        node.addEventListener("dropdown-menu-change", onDropdownMenuChange);
        cleanups.push(() => node.removeEventListener("dropdown-menu-change", onDropdownMenuChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onDropdownMenuSelect, onDropdownMenuChange]);
    return React.createElement("n-dropdown-menu", { ...props, ref, "defer-hydration": "", slots, options: serializedOptions, surface, label, icon, "compact-icon": compactIcon, "open-on": openOn, items, selection, selected, width, columns, side, "anchor-rect": serializedAnchorRect, layout, "shortcut-surface": shortcutSurface, open: open === false ? "false" : open, disabled: disabled === false ? "false" : disabled }, children);
  },
);

DropdownMenu.displayName = "DropdownMenu";
