"use client";

// AUTO-GENERATED from src/components/tabs/tabs.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTabs } from "../web-components/n-tabs.js";
import { useElementHost } from "./element-host.js";

export type TabsAppearance = "neutral" | "brand";
export type TabsLayout = "standalone" | "grouped";
export type TabsSurface = "filled" | "transparent";
export type TabsIndicator = "fill" | "line";
export type TabsShape = "rectangle" | "round";
export type TabsSize = "14" | "16" | "18";
export type TabsOrientation = "horizontal" | "vertical";

export type TabsProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: TabsAppearance;
  slots?: string;
  items?: string;
  active?: string;
  value?: string;
  label?: string;
  controls?: string;
  layout?: TabsLayout;
  surface?: TabsSurface;
  indicator?: TabsIndicator;
  shape?: TabsShape;
  size?: TabsSize;
  orientation?: TabsOrientation;
  icon?: string;
  counts?: string;
  onTabsChange?: (event: CustomEvent<{ active: string }>) => void;
};

export const Tabs = React.forwardRef<HTMLElement, TabsProps>(
  ({ appearance, slots, items, active, value, label, controls, layout, surface, indicator, shape, size, orientation, icon, counts, onTabsChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNTabs, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onTabsChange) {
        const handler = onTabsChange as EventListener;
        node.addEventListener("tabs-change", handler);
        cleanups.push(() => node.removeEventListener("tabs-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onTabsChange]);
    return React.createElement("n-tabs", { ...props, ref, "defer-hydration": "", appearance, slots, items, active, value, label, controls, layout, surface, indicator, shape, size, orientation, icon, counts }, children);
  },
);

Tabs.displayName = "Tabs";
