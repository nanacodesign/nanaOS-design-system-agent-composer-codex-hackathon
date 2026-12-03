"use client";

// AUTO-GENERATED from src/components/tag/tag.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTag } from "../web-components/n-tag.js";
import { useElementHost } from "./element-host.js";

export const Tag = React.forwardRef(
  ({ slots, surface, appearance, emphasis, shape, size, startIcon, startNumber, endIcon, endNumber, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNTag, forwardedRef);
    return React.createElement("n-tag", { ...props, ref, "defer-hydration": "", slots, surface, appearance, emphasis, shape, size, "start-icon": startIcon, "start-number": startNumber, "end-icon": endIcon, "end-number": endNumber }, children);
  },
);

Tag.displayName = "Tag";
