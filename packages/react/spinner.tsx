"use client";

// AUTO-GENERATED from src/components/spinner/spinner.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSpinner } from "../web-components/n-spinner.js";
import { useElementHost } from "./element-host.js";

export type SpinnerSize = "14" | "16" | "18" | "24";

export type SpinnerProps = React.HTMLAttributes<HTMLElement> & {
  label?: string;
  size?: SpinnerSize;
  showLabel?: boolean;
};

export const Spinner = React.forwardRef<HTMLElement, SpinnerProps>(
  ({ label, size, showLabel, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNSpinner, forwardedRef);
    return React.createElement("n-spinner", { ...props, ref, "defer-hydration": "", label, size, "show-label": showLabel === false ? "false" : showLabel }, children);
  },
);

Spinner.displayName = "Spinner";
