"use client";

// AUTO-GENERATED from src/components/dropdown-menu/dropdown-menu.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDropdownMenu } from "../web-components/n-dropdown-menu.js";
import { useElementHost } from "./element-host.js";

export type DropdownMenuSurface = "outlined" | "elevated" | "transparent";
export type DropdownMenuOpenOn = "press" | "hover";
export type DropdownMenuSelection = "none" | "single";
export type DropdownMenuWidth = "content" | "190" | "220" | "324";
export type DropdownMenuColumns = "1" | "5";
export type DropdownMenuSide = "top" | "right" | "bottom" | "left";
export type DropdownMenuLayout = "popover" | "inline";
export type DropdownMenuShortcutSurface = "filled" | "transparent";

export type DropdownMenuProps = React.HTMLAttributes<HTMLElement> & {
  slots?: string;
  options?: Array<{ value?: string; label: string; href?: string; startIcon?: string; endIcon?: string; shortcut?: string; description?: string; disabled?: boolean; destructive?: boolean; group?: string; footer?: boolean; separator?: boolean; swatch?: string; swatchText?: string; swatchEdge?: string }>;
  surface?: DropdownMenuSurface;
  label?: string;
  icon?: string;
  compactIcon?: string;
  openOn?: DropdownMenuOpenOn;
  items?: string;
  selection?: DropdownMenuSelection;
  selected?: string;
  width?: DropdownMenuWidth;
  columns?: DropdownMenuColumns;
  side?: DropdownMenuSide;
  anchorRect?: { x: number; y: number; width?: number; height?: number };
  layout?: DropdownMenuLayout;
  shortcutSurface?: DropdownMenuShortcutSurface;
  open?: boolean;
  disabled?: boolean;
  onDropdownMenuSelect?: (event: CustomEvent<{ value: string; label: string }>) => void;
  onDropdownMenuChange?: (event: CustomEvent<{ open: boolean }>) => void;
};

export const DropdownMenu = React.forwardRef<HTMLElement, DropdownMenuProps>(
  ({ slots, options, surface, label, icon, compactIcon, openOn, items, selection, selected, width, columns, side, anchorRect, layout, shortcutSurface, open, disabled, onDropdownMenuSelect, onDropdownMenuChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNDropdownMenu, forwardedRef);
    const serializedOptions = Array.isArray(options) ? JSON.stringify(options) : options;
    const serializedAnchorRect = anchorRect !== null && typeof anchorRect === "object" ? JSON.stringify(anchorRect) : anchorRect;
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onDropdownMenuSelect) {
        const handler = onDropdownMenuSelect as EventListener;
        node.addEventListener("dropdown-menu-select", handler);
        cleanups.push(() => node.removeEventListener("dropdown-menu-select", handler));
      }
      if (onDropdownMenuChange) {
        const handler = onDropdownMenuChange as EventListener;
        node.addEventListener("dropdown-menu-change", handler);
        cleanups.push(() => node.removeEventListener("dropdown-menu-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onDropdownMenuSelect, onDropdownMenuChange]);
    return React.createElement("n-dropdown-menu", { ...props, ref, "defer-hydration": "", slots, options: serializedOptions, surface, label, icon, "compact-icon": compactIcon, "open-on": openOn, items, selection, selected, width, columns, side, "anchor-rect": serializedAnchorRect, layout, "shortcut-surface": shortcutSurface, open: open === false ? "false" : open, disabled: disabled === false ? "false" : disabled }, children);
  },
);

DropdownMenu.displayName = "DropdownMenu";
