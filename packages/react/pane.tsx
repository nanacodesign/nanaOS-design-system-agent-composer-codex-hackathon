"use client";

// AUTO-GENERATED from src/components/pane/pane.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPane } from "../web-components/n-pane.js";
import { useElementHost } from "./element-host.js";

export type PaneKind = "navigation" | "configuration";
export type PaneAppearance = "neutral" | "brand";

export type PaneProps = React.HTMLAttributes<HTMLElement> & {
  slots?: string;
  kind?: PaneKind;
  appearance?: PaneAppearance;
  collapsed?: boolean;
  triggerOnly?: boolean;
  divider?: boolean;
  tab?: string;
  onPaneTabChange?: (event: CustomEvent<{ tab: string }>) => void;
};

export const Pane = React.forwardRef<HTMLElement, PaneProps>(
  ({ slots, kind, appearance, collapsed, triggerOnly, divider, tab, onPaneTabChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNPane, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onPaneTabChange) {
        const handler = onPaneTabChange as EventListener;
        node.addEventListener("pane-tab-change", handler);
        cleanups.push(() => node.removeEventListener("pane-tab-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onPaneTabChange]);
    return React.createElement("n-pane", { ...props, ref, "defer-hydration": "", slots, kind, appearance, collapsed: collapsed === false ? "false" : collapsed, "trigger-only": triggerOnly === false ? "false" : triggerOnly, divider: divider === false ? "false" : divider, tab }, children);
  },
);

Pane.displayName = "Pane";
