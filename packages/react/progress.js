"use client";

// AUTO-GENERATED from src/components/progress/progress.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNProgress } from "../web-components/n-progress.js";
import { useElementHost } from "./element-host.js";

export const Progress = React.forwardRef(
  ({ appearance, value, min, max, label, showValue, circular, ringSize, width, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNProgress, forwardedRef);
    return React.createElement("n-progress", { ...props, ref, "defer-hydration": "", appearance, value, min, max, label, "show-value": showValue === false ? "false" : showValue, circular: circular === false ? "false" : circular, "ring-size": ringSize, width }, children);
  },
);

Progress.displayName = "Progress";
