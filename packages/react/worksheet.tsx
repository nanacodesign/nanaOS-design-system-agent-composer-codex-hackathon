"use client";

// AUTO-GENERATED from src/patterns/worksheet/worksheet.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNWorksheet } from "../web-components/n-worksheet.js";
import { useElementHost } from "./element-host.js";

export type WorksheetLayout = "stacked" | "columns";
export type WorksheetSize = "14" | "16" | "18";
export type WorksheetBorderRadius = "0" | "8" | "16" | "24";
export type WorksheetDividerStyle = "solid" | "dashed" | "none";
export type WorksheetRule = "rows" | "grid";

export type WorksheetProps = React.HTMLAttributes<HTMLElement> & {
  label?: string;
  layout?: WorksheetLayout;
  size?: WorksheetSize;
  borderRadius?: WorksheetBorderRadius;
  dividerStyle?: WorksheetDividerStyle;
  rule?: WorksheetRule;
};

export const Worksheet = React.forwardRef<HTMLElement, WorksheetProps>(
  ({ label, layout, size, borderRadius, dividerStyle, rule, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNWorksheet, forwardedRef);
    return React.createElement("n-worksheet", { ...props, ref, "defer-hydration": "", label, layout, size, "border-radius": borderRadius, "divider-style": dividerStyle, rule }, children);
  },
);

Worksheet.displayName = "Worksheet";
