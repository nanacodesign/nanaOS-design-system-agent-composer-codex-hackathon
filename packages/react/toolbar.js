"use client";

// AUTO-GENERATED from src/components/toolbar/toolbar.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNToolbar } from "../web-components/n-toolbar.js";
import { useElementHost } from "./element-host.js";

export const Toolbar = React.forwardRef(
  ({ label, orientation, size, overflowLabel, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNToolbar, forwardedRef);
    return React.createElement("n-toolbar", { ...props, ref, "defer-hydration": "", label, orientation, size, "overflow-label": overflowLabel }, children);
  },
);

Toolbar.displayName = "Toolbar";
