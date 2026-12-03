"use client";

// AUTO-GENERATED from src/components/range-mark/range-mark.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNRangeMark } from "../web-components/n-range-mark.js";
import { useElementHost } from "./element-host.js";

export type RangeMarkKind = "suggestion" | "locked" | "conflict";
export type RangeMarkSurface = "filled-outlined" | "filled" | "outlined";

export type RangeMarkProps = React.HTMLAttributes<HTMLElement> & {
  kind?: RangeMarkKind;
  surface?: RangeMarkSurface;
  current?: boolean;
  label?: string;
  endLabel?: string;
  details?: string;
};

export const RangeMark = React.forwardRef<HTMLElement, RangeMarkProps>(
  ({ kind, surface, current, label, endLabel, details, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNRangeMark, forwardedRef);
    return React.createElement("n-range-mark", { ...props, ref, "defer-hydration": "", kind, surface, current: current === false ? "false" : current, label, "end-label": endLabel, details }, children);
  },
);

RangeMark.displayName = "RangeMark";
