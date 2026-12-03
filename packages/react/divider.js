"use client";

// AUTO-GENERATED from src/components/divider/divider.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDivider } from "../web-components/n-divider.js";
import { useElementHost } from "./element-host.js";

export const Divider = React.forwardRef(
  ({ orientation, dividerStyle, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNDivider, forwardedRef);
    return React.createElement("n-divider", { ...props, ref, "defer-hydration": "", orientation, "divider-style": dividerStyle }, children);
  },
);

Divider.displayName = "Divider";
