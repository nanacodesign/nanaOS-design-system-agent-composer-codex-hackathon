"use client";
// AUTO-GENERATED from src/patterns/carousel/carousel.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-carousel.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type CarouselNavigation = "pagination" | "tabs";
export type CarouselSlideView = "single" | "peek";
export type CarouselSlideSize = "fixed" | "fill";
export type CarouselProps = Omit<React.HTMLAttributes<HTMLElement>, "navigation" | "slideView" | "slideSize" | "arrows" | "options" | "label"> & {
  navigation?: CarouselNavigation;
  slideView?: CarouselSlideView;
  slideSize?: CarouselSlideSize;
  arrows?: boolean;
  options?: Record<string, unknown> | string;
  label?: string;
};

export const Carousel = React.forwardRef<HTMLElement, CarouselProps>(
  ({ navigation, slideView, slideSize, arrows, options, label, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElement, forwardedRef);
    const assigned = React.useRef(new Set<string>());
    // A layout effect in the same commit as the release, so the first render
    // already has this data.
    useHostLayoutEffect(() => {
      const node = host.current as (HTMLElement & Record<string, unknown>) | null;
      if (!node) return;
      for (const [key, entry] of Object.entries({ options })) {
        if (entry !== undefined || assigned.current.has(key)) node[key] = entry;
        if (entry === undefined) assigned.current.delete(key); else assigned.current.add(key);
      }
    }, [options]);
    return React.createElement("n-carousel", { ...props, ref, "defer-hydration": "", navigation, "slide-view": slideView, "slide-size": slideSize, arrows: arrows === false ? "false" : arrows, label }, children);
  },
);
Carousel.displayName = "Carousel";
