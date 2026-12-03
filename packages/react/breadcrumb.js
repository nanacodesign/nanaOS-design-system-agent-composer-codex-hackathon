"use client";

// AUTO-GENERATED from src/components/breadcrumb/breadcrumb.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNBreadcrumb } from "../web-components/n-breadcrumb.js";
import { useElementHost } from "./element-host.js";

export const Breadcrumb = React.forwardRef(
  ({ label, truncate, collapse, underline, items, href, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNBreadcrumb, forwardedRef);
    return React.createElement("n-breadcrumb", { ...props, ref, "defer-hydration": "", label, truncate, collapse: collapse === false ? "false" : collapse, underline: underline === false ? "false" : underline, items, href }, children);
  },
);

Breadcrumb.displayName = "Breadcrumb";
