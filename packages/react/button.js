"use client";

// AUTO-GENERATED from src/components/button/button.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNButton } from "../web-components/n-button.js";
import { useElementHost } from "./element-host.js";

export const Button = React.forwardRef(
  ({ kind, appearance, as, size, compact, surface, destructive, shape, icon, slots, label, startIcon, endIcon, shortcut, type, href, target, rel, state, loadingLabel, successLabel, disabled, ariaDescription, ariaPressed, ariaExpanded, ariaHasPopup, ariaControls, ariaLabelledby, ariaDisabled, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNButton, forwardedRef);
    return React.createElement("n-button", { ...props, ref, "defer-hydration": "", kind, appearance, as, size, compact: compact === false ? "false" : compact, surface, destructive: destructive === false ? "false" : destructive, shape, icon, slots, label, "start-icon": startIcon, "end-icon": endIcon, shortcut, type, href, target, rel, state, "loading-label": loadingLabel, "success-label": successLabel, disabled: disabled === false ? "false" : disabled, "aria-description": ariaDescription, "aria-pressed": ariaPressed, "aria-expanded": ariaExpanded, "aria-haspopup": ariaHasPopup, "aria-controls": ariaControls, "aria-labelledby": ariaLabelledby, "aria-disabled": ariaDisabled }, children);
  },
);

Button.displayName = "Button";
