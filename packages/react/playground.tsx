"use client";
// AUTO-GENERATED from src/patterns/playground/playground.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/n-playground.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
export type PlaygroundSide = "left" | "right" | "bottom";
export type PlaygroundBorderRadius = "0" | "8" | "16" | "24";
export type PlaygroundConfigurationKind = "controls" | "radio-group" | "input-button" | "select" | "checkbox" | "control-list" | "composition-builder";
export type PlaygroundProps = Omit<React.HTMLAttributes<HTMLElement>, "side" | "borderRadius" | "configurationKind" | "label" | "panelTitle" | "panelDescription" | "panelCollapsible" | "options"> & {
  side?: PlaygroundSide;
  borderRadius?: PlaygroundBorderRadius;
  configurationKind?: PlaygroundConfigurationKind;
  label?: string;
  panelTitle?: string;
  panelDescription?: string;
  panelCollapsible?: boolean;
  options?: object;
};

export const Playground = React.forwardRef<HTMLElement, PlaygroundProps>(
  ({ side, borderRadius, configurationKind, label, panelTitle, panelDescription, panelCollapsible, options, children, ...props }, forwardedRef) => {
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
    return React.createElement("n-playground", { ...props, ref, "defer-hydration": "", side, "border-radius": borderRadius, "configuration-kind": configurationKind, label, "panel-title": panelTitle, "panel-description": panelDescription, "panel-collapsible": panelCollapsible === false ? "false" : panelCollapsible }, children);
  },
);
Playground.displayName = "Playground";
