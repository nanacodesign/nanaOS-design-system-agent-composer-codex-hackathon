"use client";

// AUTO-GENERATED from src/components/pane/pane.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPane } from "../web-components/n-pane.js";
import { useElementHost } from "./element-host.js";

export const Pane = React.forwardRef(
  ({ slots, kind, appearance, collapsed, triggerOnly, divider, tab, onPaneTabChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNPane, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onPaneTabChange) {
        node.addEventListener("pane-tab-change", onPaneTabChange);
        cleanups.push(() => node.removeEventListener("pane-tab-change", onPaneTabChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onPaneTabChange]);
    return React.createElement("n-pane", { ...props, ref, "defer-hydration": "", slots, kind, appearance, collapsed: collapsed === false ? "false" : collapsed, "trigger-only": triggerOnly === false ? "false" : triggerOnly, divider: divider === false ? "false" : divider, tab }, children);
  },
);

Pane.displayName = "Pane";
