"use client";

// AUTO-GENERATED from src/components/list/list.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNList } from "../web-components/n-list.js";
import { useElementHost } from "./element-host.js";

export const List = React.forwardRef(
  ({ appearance, hoverEffects, dimSiblings, mediaTone, slots, surface, label, size, compact, choice, emphasis, borderRadius, startAccessoryVerticalAlign, endAccessoryVerticalAlign, width, dividerStyle, truncate, fold, reorderHandle, reorderStyle, dropDot, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNList, forwardedRef);
    return React.createElement("n-list", { ...props, ref, "defer-hydration": "", appearance, "hover-effects": hoverEffects, "dim-siblings": dimSiblings, "media-tone": mediaTone, slots, surface, label, size, compact: compact === false ? "false" : compact, choice: choice === false ? "false" : choice, emphasis, "border-radius": borderRadius, "start-accessory-vertical-align": startAccessoryVerticalAlign, "end-accessory-vertical-align": endAccessoryVerticalAlign, width, "divider-style": dividerStyle, truncate, fold, "reorder-handle": reorderHandle, "reorder-style": reorderStyle, "drop-dot": dropDot }, children);
  },
);

List.displayName = "List";
