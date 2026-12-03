"use client";
// AUTO-GENERATED from src/patterns/content-blocks/content-blocks.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-content-blocks.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type ContentBlocksKind = "h1" | "h2" | "h3" | "h4" | "body" | "caption" | "bulleted-list" | "numbered-list" | "to-do-list" | "collapsible-list" | "illustrated-list" | "code" | "quote" | "callout" | "table" | "divider" | "image" | "video" | "gallery" | "carousel" | "card-grid" | "diagram" | "button-group" | "subscribe";
export type ContentBlocksSize = "14" | "16" | "18";
export type ContentBlocksHeadingSize = "large" | "medium" | "small";
export type ContentBlocksSplit = "1-2" | "1-1";
export type ContentBlocksDimSiblings = "50" | "30";
export type ContentBlocksProps = Omit<React.HTMLAttributes<HTMLElement>, "kind" | "size" | "text" | "markup" | "headingSize" | "split" | "dimSiblings" | "options"> & {
  kind?: ContentBlocksKind;
  size?: ContentBlocksSize;
  text?: string;
  markup?: string;
  headingSize?: ContentBlocksHeadingSize;
  split?: ContentBlocksSplit;
  dimSiblings?: ContentBlocksDimSiblings;
  options?: object;
};

export const ContentBlocks = React.forwardRef<HTMLElement, ContentBlocksProps>(
  ({ kind, size, text, markup, headingSize, split, dimSiblings, options, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElement, forwardedRef);
    const assigned = React.useRef(new Set<string>());
    // A layout effect in the same commit as the release, so the first render
    // already has this data.
    useHostLayoutEffect(() => {
      const node = host.current as (HTMLElement & Record<string, unknown>) | null;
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
