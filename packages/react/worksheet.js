"use client";

// AUTO-GENERATED from src/patterns/worksheet/worksheet.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNWorksheet } from "../web-components/n-worksheet.js";
import { useElementHost } from "./element-host.js";

export const Worksheet = React.forwardRef(
  ({ label, layout, size, borderRadius, dividerStyle, rule, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNWorksheet, forwardedRef);
    return React.createElement("n-worksheet", { ...props, ref, "defer-hydration": "", label, layout, size, "border-radius": borderRadius, "divider-style": dividerStyle, rule }, children);
  },
);

Worksheet.displayName = "Worksheet";
