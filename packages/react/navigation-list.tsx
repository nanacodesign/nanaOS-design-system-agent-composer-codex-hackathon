"use client";

// AUTO-GENERATED from src/components/navigation-list/navigation-list.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNNavigationList } from "../web-components/n-navigation-list.js";
import { useElementHost } from "./element-host.js";

export type NavigationListAppearance = "neutral" | "brand";

export type NavigationListProps = React.HTMLAttributes<HTMLElement> & {
  label?: string;
  slots?: string;
  appearance?: NavigationListAppearance;
  collapsed?: boolean;
  onNavigationListToggle?: (event: CustomEvent<{ expanded: boolean; id: string }>) => void;
};

export const NavigationList = React.forwardRef<HTMLElement, NavigationListProps>(
  ({ label, slots, appearance, collapsed, onNavigationListToggle, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNNavigationList, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onNavigationListToggle) {
        const handler = onNavigationListToggle as EventListener;
        node.addEventListener("navigation-list-toggle", handler);
        cleanups.push(() => node.removeEventListener("navigation-list-toggle", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onNavigationListToggle]);
    return React.createElement("n-navigation-list", { ...props, ref, "defer-hydration": "", label, slots, appearance, collapsed: collapsed === false ? "false" : collapsed }, children);
  },
);

NavigationList.displayName = "NavigationList";
