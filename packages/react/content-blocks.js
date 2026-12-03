"use client";
// AUTO-GENERATED from src/patterns/content-blocks/content-blocks.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-content-blocks.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";

export const ContentBlocks = React.forwardRef(
  ({ kind, size, text, markup, headingSize, split, dimSiblings, options, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElement, forwardedRef);
    const assigned = React.useRef(new Set());
    // A layout effect in the same commit as the release, so the first render
    // already has this data.
    useHostLayoutEffect(() => {
      const node = host.current;
      if (!node) return;
      for (const [key, entry] of Object.entries({ options })) {
        if (entry !== undefined || assigned.current.has(key)) node[key] = entry;
        if (entry === undefined) assigned.current.delete(key); else assigned.current.add(key);
      }
    }, [options]);
    return React.createElement("n-content-blocks", { ...props, ref, "defer-hydration": "", kind, size, text, markup, "heading-size": headingSize, split, "dim-siblings": dimSiblings }, children);
  },
);
ContentBlocks.displayName = "ContentBlocks";
