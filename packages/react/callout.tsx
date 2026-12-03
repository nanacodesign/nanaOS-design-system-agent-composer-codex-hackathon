"use client";

// AUTO-GENERATED from src/components/callout/callout.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCallout } from "../web-components/n-callout.js";
import { useElementHost } from "./element-host.js";

export type CalloutAppearance = "neutral" | "brand";
export type CalloutMessageTone = "note" | "success" | "warning" | "danger";
export type CalloutSurface = "outlined" | "elevated" | "filled" | "filled-hairline";
export type CalloutBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32";
export type CalloutSize = "14" | "16" | "18";

export type CalloutProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: CalloutAppearance;
  messageTone?: CalloutMessageTone;
  surface?: CalloutSurface;
  borderRadius?: CalloutBorderRadius;
  size?: CalloutSize;
  toneText?: boolean;
};

export const Callout = React.forwardRef<HTMLElement, CalloutProps>(
  ({ appearance, messageTone, surface, borderRadius, size, toneText, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNCallout, forwardedRef);
    return React.createElement("n-callout", { ...props, ref, "defer-hydration": "", appearance, "message-tone": messageTone, surface, "border-radius": borderRadius, size, "tone-text": toneText === false ? "false" : toneText }, children);
  },
);

Callout.displayName = "Callout";
