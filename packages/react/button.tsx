"use client";

// AUTO-GENERATED from src/components/button/button.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNButton } from "../web-components/n-button.js";
import { useElementHost } from "./element-host.js";

export type ButtonKind = "base" | "list";
export type ButtonAppearance = "neutral" | "brand";
export type ButtonAs = "button" | "a";
export type ButtonSize = "14" | "16" | "18";
export type ButtonSurface = "filled" | "outlined" | "transparent" | "link";
export type ButtonShape = "rectangle" | "round";
export type ButtonType = "button" | "submit" | "reset";
export type ButtonState = "default" | "loading" | "success";

export type ButtonProps = React.HTMLAttributes<HTMLElement> & {
  kind?: ButtonKind;
  appearance?: ButtonAppearance;
  as?: ButtonAs;
  size?: ButtonSize;
  compact?: boolean;
  surface?: ButtonSurface;
  destructive?: boolean;
  shape?: ButtonShape;
  icon?: string;
  slots?: string;
  label?: string;
  startIcon?: string;
  endIcon?: string;
  shortcut?: string;
  type?: ButtonType;
  href?: string;
  target?: string;
  rel?: string;
  state?: ButtonState;
  loadingLabel?: string;
  successLabel?: string;
  disabled?: boolean;
  ariaDescription?: string;
  ariaPressed?: string;
  ariaExpanded?: string;
  ariaHasPopup?: string;
  ariaControls?: string;
  ariaLabelledby?: string;
  ariaDisabled?: string;
};

export const Button = React.forwardRef<HTMLElement, ButtonProps>(
  ({ kind, appearance, as, size, compact, surface, destructive, shape, icon, slots, label, startIcon, endIcon, shortcut, type, href, target, rel, state, loadingLabel, successLabel, disabled, ariaDescription, ariaPressed, ariaExpanded, ariaHasPopup, ariaControls, ariaLabelledby, ariaDisabled, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNButton, forwardedRef);
    return React.createElement("n-button", { ...props, ref, "defer-hydration": "", kind, appearance, as, size, compact: compact === false ? "false" : compact, surface, destructive: destructive === false ? "false" : destructive, shape, icon, slots, label, "start-icon": startIcon, "end-icon": endIcon, shortcut, type, href, target, rel, state, "loading-label": loadingLabel, "success-label": successLabel, disabled: disabled === false ? "false" : disabled, "aria-description": ariaDescription, "aria-pressed": ariaPressed, "aria-expanded": ariaExpanded, "aria-haspopup": ariaHasPopup, "aria-controls": ariaControls, "aria-labelledby": ariaLabelledby, "aria-disabled": ariaDisabled }, children);
  },
);

Button.displayName = "Button";
