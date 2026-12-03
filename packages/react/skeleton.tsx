"use client";

// AUTO-GENERATED from src/components/skeleton/skeleton.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSkeleton } from "../web-components/n-skeleton.js";
import { useElementHost } from "./element-host.js";

export type SkeletonShape = "block" | "text" | "circle" | "media" | "inherit";
export type SkeletonExample = "none" | "avatar" | "card" | "text" | "form" | "table";

export type SkeletonProps = React.HTMLAttributes<HTMLElement> & {
  shape?: SkeletonShape;
  example?: SkeletonExample;
  animated?: boolean;
};

export const Skeleton = React.forwardRef<HTMLElement, SkeletonProps>(
  ({ shape, example, animated, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNSkeleton, forwardedRef);
    return React.createElement("n-skeleton", { ...props, ref, "defer-hydration": "", shape, example, animated: animated === false ? "false" : animated }, children);
  },
);

Skeleton.displayName = "Skeleton";
