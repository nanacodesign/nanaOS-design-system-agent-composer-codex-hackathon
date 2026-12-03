"use client";

// AUTO-GENERATED from src/components/hover-card/hover-card.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNHoverCard } from "../web-components/n-hover-card.js";
import { useElementHost } from "./element-host.js";

export const HoverCard = React.forwardRef(
  ({ appearance, surface, label, triggerSurface, href, slots, heading, description, image, imageAlt, tag, side, align, open, borderRadius, inline, interactive, delay, closeDelay, truncate, onHoverCardChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNHoverCard, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onHoverCardChange) {
        node.addEventListener("hover-card-change", onHoverCardChange);
        cleanups.push(() => node.removeEventListener("hover-card-change", onHoverCardChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onHoverCardChange]);
    return React.createElement("n-hover-card", { ...props, ref, "defer-hydration": "", appearance, surface, label, "trigger-surface": triggerSurface, href, slots, heading, description, image, "image-alt": imageAlt, tag, side, align, open: open === false ? "false" : open, "border-radius": borderRadius, inline: inline === false ? "false" : inline, interactive: interactive === false ? "false" : interactive, delay, "close-delay": closeDelay, truncate }, children);
  },
);

HoverCard.displayName = "HoverCard";
