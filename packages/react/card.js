"use client";

// AUTO-GENERATED from src/components/card/card.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCard } from "../web-components/n-card.js";
import { useElementHost } from "./element-host.js";

export const Card = React.forwardRef(
  ({ hoverEffects, surface, borderRadius, size, mediaPlacement, mediaRatio, mediaBorder, mediaSize, mediaTone, mediaPlayback, clickArea, actionPlacement, actionPreset, interactive, dragged, selected, selectPlacement, selectVisibility, truncate, mediaLoading, mediaLoadingLabel, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNCard, forwardedRef);
    return React.createElement("n-card", { ...props, ref, "defer-hydration": "", "hover-effects": hoverEffects, surface, "border-radius": borderRadius, size, "media-placement": mediaPlacement, "media-ratio": mediaRatio, "media-border": mediaBorder, "media-size": mediaSize, "media-tone": mediaTone, "media-playback": mediaPlayback, "click-area": clickArea, "action-placement": actionPlacement, "action-preset": actionPreset, interactive: interactive === false ? "false" : interactive, dragged: dragged === false ? "false" : dragged, selected: selected === false ? "false" : selected, "select-placement": selectPlacement, "select-visibility": selectVisibility, truncate, "media-loading": mediaLoading === false ? "false" : mediaLoading, "media-loading-label": mediaLoadingLabel }, children);
  },
);

Card.displayName = "Card";
