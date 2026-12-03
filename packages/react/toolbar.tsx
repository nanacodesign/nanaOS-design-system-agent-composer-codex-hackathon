"use client";

// AUTO-GENERATED from src/components/toolbar/toolbar.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNToolbar } from "../web-components/n-toolbar.js";
import { useElementHost } from "./element-host.js";

export type ToolbarOrientation = "horizontal" | "vertical";
export type ToolbarSize = "14" | "16" | "18";

export type ToolbarProps = React.HTMLAttributes<HTMLElement> & {
  label?: string;
  orientation?: ToolbarOrientation;
  size?: ToolbarSize;
  overflowLabel?: string;
};

export const Toolbar = React.forwardRef<HTMLElement, ToolbarProps>(
  ({ label, orientation, size, overflowLabel, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNToolbar, forwardedRef);
    return React.createElement("n-toolbar", { ...props, ref, "defer-hydration": "", label, orientation, size, "overflow-label": overflowLabel }, children);
  },
);

Toolbar.displayName = "Toolbar";
