"use client";

// AUTO-GENERATED from src/components/callout/callout.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCallout } from "../web-components/n-callout.js";
import { useElementHost } from "./element-host.js";

export const Callout = React.forwardRef(
  ({ appearance, messageTone, surface, borderRadius, size, toneText, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNCallout, forwardedRef);
    return React.createElement("n-callout", { ...props, ref, "defer-hydration": "", appearance, "message-tone": messageTone, surface, "border-radius": borderRadius, size, "tone-text": toneText === false ? "false" : toneText }, children);
  },
);

Callout.displayName = "Callout";
