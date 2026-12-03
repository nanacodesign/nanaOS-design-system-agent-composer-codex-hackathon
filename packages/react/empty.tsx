"use client";

// AUTO-GENERATED from src/components/empty/empty.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNEmpty } from "../web-components/n-empty.js";
import { useElementHost } from "./element-host.js";

export type EmptyAppearance = "neutral" | "brand";

export type EmptyProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: EmptyAppearance;
  heading?: string;
  description?: string;
  border?: boolean;
};

export const Empty = React.forwardRef<HTMLElement, EmptyProps>(
  ({ appearance, heading, description, border, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNEmpty, forwardedRef);
    return React.createElement("n-empty", { ...props, ref, "defer-hydration": "", appearance, heading, description, border: border === false ? "false" : border }, children);
  },
);

Empty.displayName = "Empty";
