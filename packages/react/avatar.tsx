"use client";

// AUTO-GENERATED from src/components/avatar/avatar.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNAvatar } from "../web-components/n-avatar.js";
import { useElementHost } from "./element-host.js";

export type AvatarSize = "16" | "24" | "32" | "44" | "72" | "80";

export type AvatarProps = React.HTMLAttributes<HTMLElement> & {
  src?: string;
  alt?: string;
  fallback?: string;
  size?: AvatarSize;
  fallbackDelay?: string;
};

export const Avatar = React.forwardRef<HTMLElement, AvatarProps>(
  ({ src, alt, fallback, size, fallbackDelay, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNAvatar, forwardedRef);
    return React.createElement("n-avatar", { ...props, ref, "defer-hydration": "", src, alt, fallback, size, "fallback-delay": fallbackDelay }, children);
  },
);

Avatar.displayName = "Avatar";
