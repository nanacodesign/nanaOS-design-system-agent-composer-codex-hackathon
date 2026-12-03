"use client";

// AUTO-GENERATED from src/components/accordion/accordion.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNAccordion } from "../web-components/n-accordion.js";
import { useElementHost } from "./element-host.js";

export type AccordionAppearance = "neutral" | "brand";
export type AccordionOpenMode = "single" | "multiple";
export type AccordionBorderRadius = "0" | "4" | "8" | "16" | "32";
export type AccordionSize = "14" | "16" | "18";

export type AccordionProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: AccordionAppearance;
  items?: string;
  open?: string;
  openMode?: AccordionOpenMode;
  disabled?: boolean;
  loopFocus?: boolean;
  disabledItems?: string;
  border?: boolean;
  borderRadius?: AccordionBorderRadius;
  card?: boolean;
  heading?: string;
  description?: string;
  size?: AccordionSize;
  onAccordionChange?: (event: CustomEvent<{ open: string[] }>) => void;
};

export const Accordion = React.forwardRef<HTMLElement, AccordionProps>(
  ({ appearance, items, open, openMode, disabled, loopFocus, disabledItems, border, borderRadius, card, heading, description, size, onAccordionChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNAccordion, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onAccordionChange) {
        const handler = onAccordionChange as EventListener;
        node.addEventListener("accordion-change", handler);
        cleanups.push(() => node.removeEventListener("accordion-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onAccordionChange]);
    return React.createElement("n-accordion", { ...props, ref, "defer-hydration": "", appearance, items, open, "open-mode": openMode, disabled: disabled === false ? "false" : disabled, "loop-focus": loopFocus === false ? "false" : loopFocus, "disabled-items": disabledItems, border: border === false ? "false" : border, "border-radius": borderRadius, card: card === false ? "false" : card, heading, description, size }, children);
  },
);

Accordion.displayName = "Accordion";
