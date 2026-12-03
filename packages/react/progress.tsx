"use client";

// AUTO-GENERATED from src/components/progress/progress.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNProgress } from "../web-components/n-progress.js";
import { useElementHost } from "./element-host.js";

export type ProgressAppearance = "neutral" | "brand";
export type ProgressRingSize = "16" | "40";
export type ProgressWidth = "bounded" | "full";

export type ProgressProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: ProgressAppearance;
  value?: string;
  min?: string;
  max?: string;
  label?: string;
  showValue?: boolean;
  circular?: boolean;
  ringSize?: ProgressRingSize;
  width?: ProgressWidth;
};

export const Progress = React.forwardRef<HTMLElement, ProgressProps>(
  ({ appearance, value, min, max, label, showValue, circular, ringSize, width, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNProgress, forwardedRef);
    return React.createElement("n-progress", { ...props, ref, "defer-hydration": "", appearance, value, min, max, label, "show-value": showValue === false ? "false" : showValue, circular: circular === false ? "false" : circular, "ring-size": ringSize, width }, children);
  },
);

Progress.displayName = "Progress";
