"use client";

// AUTO-GENERATED from src/components/tabs/tabs.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTabs } from "../web-components/n-tabs.js";
import { useElementHost } from "./element-host.js";

export const Tabs = React.forwardRef(
  ({ appearance, slots, items, active, value, label, controls, layout, surface, indicator, shape, size, orientation, icon, counts, onTabsChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNTabs, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onTabsChange) {
        node.addEventListener("tabs-change", onTabsChange);
        cleanups.push(() => node.removeEventListener("tabs-change", onTabsChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onTabsChange]);
    return React.createElement("n-tabs", { ...props, ref, "defer-hydration": "", appearance, slots, items, active, value, label, controls, layout, surface, indicator, shape, size, orientation, icon, counts }, children);
  },
);

Tabs.displayName = "Tabs";
