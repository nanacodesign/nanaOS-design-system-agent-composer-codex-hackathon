"use client";

// AUTO-GENERATED from src/components/avatar/avatar.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNAvatar } from "../web-components/n-avatar.js";
import { useElementHost } from "./element-host.js";

export const Avatar = React.forwardRef(
  ({ src, alt, fallback, size, fallbackDelay, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNAvatar, forwardedRef);
    return React.createElement("n-avatar", { ...props, ref, "defer-hydration": "", src, alt, fallback, size, "fallback-delay": fallbackDelay }, children);
  },
);

Avatar.displayName = "Avatar";
