"use client";

// AUTO-GENERATED from src/components/navigation-list/navigation-list.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNNavigationList } from "../web-components/n-navigation-list.js";
import { useElementHost } from "./element-host.js";

export const NavigationList = React.forwardRef(
  ({ label, slots, appearance, collapsed, onNavigationListToggle, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNNavigationList, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onNavigationListToggle) {
        node.addEventListener("navigation-list-toggle", onNavigationListToggle);
        cleanups.push(() => node.removeEventListener("navigation-list-toggle", onNavigationListToggle));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onNavigationListToggle]);
    return React.createElement("n-navigation-list", { ...props, ref, "defer-hydration": "", label, slots, appearance, collapsed: collapsed === false ? "false" : collapsed }, children);
  },
);

NavigationList.displayName = "NavigationList";
