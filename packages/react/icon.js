"use client";

// AUTO-GENERATED from src/components/icon/icon.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNIcon } from "../web-components/n-icon.js";
import { useElementHost } from "./element-host.js";

export const Icon = React.forwardRef(
  ({ icon, size, label, decorative, fill, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNIcon, forwardedRef);
    return React.createElement("n-icon", { ...props, ref, "defer-hydration": "", icon, size, label, decorative: decorative === false ? "false" : decorative, fill: fill === false ? "false" : fill }, children);
  },
);

Icon.displayName = "Icon";
