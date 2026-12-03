"use client";

// AUTO-GENERATED from src/patterns/sidebar/sidebar.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSidebar } from "../web-components/n-sidebar.js";
import { useElementHost } from "./element-host.js";

export type SidebarAppearance = "neutral" | "brand";
export type SidebarSide = "start" | "end";
export type SidebarCollapsible = "offcanvas" | "icon" | "none" | "peek";
export type SidebarSeparator = "auto" | "visible";

export type SidebarProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: SidebarAppearance;
  open?: boolean;
  mobileOpen?: boolean;
  side?: SidebarSide;
  floating?: boolean;
  inset?: boolean;
  raised?: boolean;
  workspace?: boolean;
  collapsible?: SidebarCollapsible;
  trigger?: boolean;
  label?: string;
  triggerLabel?: string;
  resizable?: boolean;
  separator?: SidebarSeparator;
  resizeLabel?: string;
  shortcut?: string;
  mobileModal?: boolean;
  dismissOnEscape?: boolean;
  dismissOnBackdrop?: boolean;
  closeOnNavigate?: boolean;
  onSidebarChange?: (event: CustomEvent<{ open: boolean; mobileOpen: boolean; mode: 'desktop' | 'mobile'; reason: string; width?: number }>) => void;
};

export const Sidebar = React.forwardRef<HTMLElement, SidebarProps>(
  ({ appearance, open, mobileOpen, side, floating, inset, raised, workspace, collapsible, trigger, label, triggerLabel, resizable, separator, resizeLabel, shortcut, mobileModal, dismissOnEscape, dismissOnBackdrop, closeOnNavigate, onSidebarChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNSidebar, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onSidebarChange) {
        const handler = onSidebarChange as EventListener;
        node.addEventListener("sidebar-change", handler);
        cleanups.push(() => node.removeEventListener("sidebar-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onSidebarChange]);
    return React.createElement("n-sidebar", { ...props, ref, "defer-hydration": "", appearance, open: open === false ? "false" : open, "mobile-open": mobileOpen === false ? "false" : mobileOpen, side, floating: floating === false ? "false" : floating, inset: inset === false ? "false" : inset, raised: raised === false ? "false" : raised, workspace: workspace === false ? "false" : workspace, collapsible, trigger: trigger === false ? "false" : trigger, label, "trigger-label": triggerLabel, resizable: resizable === false ? "false" : resizable, separator, "resize-label": resizeLabel, shortcut, "mobile-modal": mobileModal === false ? "false" : mobileModal, "dismiss-on-escape": dismissOnEscape === false ? "false" : dismissOnEscape, "dismiss-on-backdrop": dismissOnBackdrop === false ? "false" : dismissOnBackdrop, "close-on-navigate": closeOnNavigate === false ? "false" : closeOnNavigate }, children);
  },
);

Sidebar.displayName = "Sidebar";
