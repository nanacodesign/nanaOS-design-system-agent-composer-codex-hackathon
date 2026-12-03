"use client";

// AUTO-GENERATED from src/components/toast/toast.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNToast } from "../web-components/n-toast.js";
import { useElementHost } from "./element-host.js";

export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right" | "center" | "right-center" | "left-center";

export type ToastProps = React.HTMLAttributes<HTMLElement> & {
  position?: ToastPosition;
  expand?: boolean;
  visibleToasts?: string;
  closeButton?: boolean;
  richColors?: boolean;
  duration?: string;
  name?: string;
  portal?: boolean;
  containerLabel?: string;
  hotkey?: string;
  closeLabel?: string;
};

export const Toast = React.forwardRef<HTMLElement, ToastProps>(
  ({ position, expand, visibleToasts, closeButton, richColors, duration, name, portal, containerLabel, hotkey, closeLabel, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNToast, forwardedRef);
    return React.createElement("n-toast", { ...props, ref, "defer-hydration": "", position, expand: expand === false ? "false" : expand, "visible-toasts": visibleToasts, "close-button": closeButton === false ? "false" : closeButton, "rich-colors": richColors === false ? "false" : richColors, duration, name, portal: portal === false ? "false" : portal, "container-label": containerLabel, hotkey, "close-label": closeLabel }, children);
  },
);

Toast.displayName = "Toast";
