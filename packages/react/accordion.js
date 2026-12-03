"use client";

// AUTO-GENERATED from src/components/accordion/accordion.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNAccordion } from "../web-components/n-accordion.js";
import { useElementHost } from "./element-host.js";

export const Accordion = React.forwardRef(
  ({ appearance, items, open, openMode, disabled, loopFocus, disabledItems, border, borderRadius, card, heading, description, size, onAccordionChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNAccordion, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onAccordionChange) {
        node.addEventListener("accordion-change", onAccordionChange);
        cleanups.push(() => node.removeEventListener("accordion-change", onAccordionChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onAccordionChange]);
    return React.createElement("n-accordion", { ...props, ref, "defer-hydration": "", appearance, items, open, "open-mode": openMode, disabled: disabled === false ? "false" : disabled, "loop-focus": loopFocus === false ? "false" : loopFocus, "disabled-items": disabledItems, border: border === false ? "false" : border, "border-radius": borderRadius, card: card === false ? "false" : card, heading, description, size }, children);
  },
);

Accordion.displayName = "Accordion";
