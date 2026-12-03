"use client";

// AUTO-GENERATED from src/components/tag/tag.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTag } from "../web-components/n-tag.js";
import { useElementHost } from "./element-host.js";

export type TagSurface = "filled" | "outlined" | "inverse";
export type TagAppearance = "neutral" | "brand" | "success" | "warning" | "error";
export type TagEmphasis = "base" | "dim1" | "dim2" | "dim3";
export type TagShape = "round" | "rectangle";
export type TagSize = "12" | "14" | "16" | "18";

export type TagProps = React.HTMLAttributes<HTMLElement> & {
  slots?: string;
  surface?: TagSurface;
  appearance?: TagAppearance;
  emphasis?: TagEmphasis;
  shape?: TagShape;
  size?: TagSize;
  startIcon?: string;
  startNumber?: string;
  endIcon?: string;
  endNumber?: string;
};

export const Tag = React.forwardRef<HTMLElement, TagProps>(
  ({ slots, surface, appearance, emphasis, shape, size, startIcon, startNumber, endIcon, endNumber, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNTag, forwardedRef);
    return React.createElement("n-tag", { ...props, ref, "defer-hydration": "", slots, surface, appearance, emphasis, shape, size, "start-icon": startIcon, "start-number": startNumber, "end-icon": endIcon, "end-number": endNumber }, children);
  },
);

Tag.displayName = "Tag";
