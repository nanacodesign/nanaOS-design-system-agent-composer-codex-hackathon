"use client";

// AUTO-GENERATED from src/components/hover-card/hover-card.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNHoverCard } from "../web-components/n-hover-card.js";
import { useElementHost } from "./element-host.js";

export type HoverCardAppearance = "neutral" | "brand";
export type HoverCardSurface = "outlined" | "elevated" | "transparent";
export type HoverCardTriggerSurface = "link" | "outlined";
export type HoverCardSide = "top" | "right" | "bottom" | "left";
export type HoverCardAlign = "start" | "center" | "end";
export type HoverCardBorderRadius = "8" | "12" | "16" | "20" | "24";
export type HoverCardTruncate = "none" | "ellipsis" | "fade";

export type HoverCardProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: HoverCardAppearance;
  surface?: HoverCardSurface;
  label?: string;
  triggerSurface?: HoverCardTriggerSurface;
  href?: string;
  slots?: string;
  heading?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  tag?: string;
  side?: HoverCardSide;
  align?: HoverCardAlign;
  open?: boolean;
  borderRadius?: HoverCardBorderRadius;
  inline?: boolean;
  interactive?: boolean;
  delay?: string;
  closeDelay?: string;
  truncate?: HoverCardTruncate;
  onHoverCardChange?: (event: CustomEvent<{ open: boolean }>) => void;
};

export const HoverCard = React.forwardRef<HTMLElement, HoverCardProps>(
  ({ appearance, surface, label, triggerSurface, href, slots, heading, description, image, imageAlt, tag, side, align, open, borderRadius, inline, interactive, delay, closeDelay, truncate, onHoverCardChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNHoverCard, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onHoverCardChange) {
        const handler = onHoverCardChange as EventListener;
        node.addEventListener("hover-card-change", handler);
        cleanups.push(() => node.removeEventListener("hover-card-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onHoverCardChange]);
    return React.createElement("n-hover-card", { ...props, ref, "defer-hydration": "", appearance, surface, label, "trigger-surface": triggerSurface, href, slots, heading, description, image, "image-alt": imageAlt, tag, side, align, open: open === false ? "false" : open, "border-radius": borderRadius, inline: inline === false ? "false" : inline, interactive: interactive === false ? "false" : interactive, delay, "close-delay": closeDelay, truncate }, children);
  },
);

HoverCard.displayName = "HoverCard";
