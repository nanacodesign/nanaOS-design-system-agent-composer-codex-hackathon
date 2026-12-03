"use client";

// AUTO-GENERATED from src/components/card/card.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCard } from "../web-components/n-card.js";
import { useElementHost } from "./element-host.js";

export type CardSurface = "outlined" | "elevated" | "filled" | "filled-hairline";
export type CardBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32";
export type CardSize = "14" | "16" | "18";
export type CardMediaPlacement = "top" | "top-inner" | "top-separate" | "bottom" | "bottom-inner" | "bottom-separate" | "inline-start" | "inline-start-inner" | "inline-start-separate" | "inline-end" | "inline-end-inner" | "inline-end-separate";
export type CardMediaRatio = "16-9" | "3-2" | "1-1";
export type CardMediaBorder = "none" | "auto";
export type CardMediaSize = "auto" | "match-content";
export type CardMediaTone = "color" | "grayscale";
export type CardMediaPlayback = "none" | "hover";
export type CardClickArea = "action" | "card";
export type CardActionPlacement = "none" | "top" | "footer" | "both";
export type CardActionPreset = "icon" | "button" | "button-pair" | "menu";
export type CardSelectPlacement = "top-start" | "bottom-end";
export type CardSelectVisibility = "visible" | "auto-hide";
export type CardTruncate = "none" | "ellipsis";

export type CardProps = React.HTMLAttributes<HTMLElement> & {
  hoverEffects?: string;
  surface?: CardSurface;
  borderRadius?: CardBorderRadius;
  size?: CardSize;
  mediaPlacement?: CardMediaPlacement;
  mediaRatio?: CardMediaRatio;
  mediaBorder?: CardMediaBorder;
  mediaSize?: CardMediaSize;
  mediaTone?: CardMediaTone;
  mediaPlayback?: CardMediaPlayback;
  clickArea?: CardClickArea;
  actionPlacement?: CardActionPlacement;
  actionPreset?: CardActionPreset;
  interactive?: boolean;
  dragged?: boolean;
  selected?: boolean;
  selectPlacement?: CardSelectPlacement;
  selectVisibility?: CardSelectVisibility;
  truncate?: CardTruncate;
  mediaLoading?: boolean;
  mediaLoadingLabel?: string;
};

export const Card = React.forwardRef<HTMLElement, CardProps>(
  ({ hoverEffects, surface, borderRadius, size, mediaPlacement, mediaRatio, mediaBorder, mediaSize, mediaTone, mediaPlayback, clickArea, actionPlacement, actionPreset, interactive, dragged, selected, selectPlacement, selectVisibility, truncate, mediaLoading, mediaLoadingLabel, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNCard, forwardedRef);
    return React.createElement("n-card", { ...props, ref, "defer-hydration": "", "hover-effects": hoverEffects, surface, "border-radius": borderRadius, size, "media-placement": mediaPlacement, "media-ratio": mediaRatio, "media-border": mediaBorder, "media-size": mediaSize, "media-tone": mediaTone, "media-playback": mediaPlayback, "click-area": clickArea, "action-placement": actionPlacement, "action-preset": actionPreset, interactive: interactive === false ? "false" : interactive, dragged: dragged === false ? "false" : dragged, selected: selected === false ? "false" : selected, "select-placement": selectPlacement, "select-visibility": selectVisibility, truncate, "media-loading": mediaLoading === false ? "false" : mediaLoading, "media-loading-label": mediaLoadingLabel }, children);
  },
);

Card.displayName = "Card";
