"use client";

// AUTO-GENERATED from src/patterns/sidebar/sidebar.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSidebar } from "../web-components/n-sidebar.js";
import { useElementHost } from "./element-host.js";

export const Sidebar = React.forwardRef(
  ({ appearance, open, mobileOpen, side, floating, inset, raised, workspace, collapsible, trigger, label, triggerLabel, resizable, separator, resizeLabel, shortcut, mobileModal, dismissOnEscape, dismissOnBackdrop, closeOnNavigate, onSidebarChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNSidebar, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onSidebarChange) {
        node.addEventListener("sidebar-change", onSidebarChange);
        cleanups.push(() => node.removeEventListener("sidebar-change", onSidebarChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onSidebarChange]);
    return React.createElement("n-sidebar", { ...props, ref, "defer-hydration": "", appearance, open: open === false ? "false" : open, "mobile-open": mobileOpen === false ? "false" : mobileOpen, side, floating: floating === false ? "false" : floating, inset: inset === false ? "false" : inset, raised: raised === false ? "false" : raised, workspace: workspace === false ? "false" : workspace, collapsible, trigger: trigger === false ? "false" : trigger, label, "trigger-label": triggerLabel, resizable: resizable === false ? "false" : resizable, separator, "resize-label": resizeLabel, shortcut, "mobile-modal": mobileModal === false ? "false" : mobileModal, "dismiss-on-escape": dismissOnEscape === false ? "false" : dismissOnEscape, "dismiss-on-backdrop": dismissOnBackdrop === false ? "false" : dismissOnBackdrop, "close-on-navigate": closeOnNavigate === false ? "false" : closeOnNavigate }, children);
  },
);

Sidebar.displayName = "Sidebar";
