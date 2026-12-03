"use client";

// AUTO-GENERATED from src/components/dialog/dialog.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDialog } from "../web-components/n-dialog.js";
import { useElementHost } from "./element-host.js";

export type DialogSurface = "outlined" | "elevated" | "transparent";
export type DialogSize = "320" | "480" | "600" | "fluid-60" | "fluid-80" | "fluid-90" | "fullscreen";
export type DialogHeight = "auto" | "fluid-80" | "fluid-90";
export type DialogPlacement = "center" | "top";
export type DialogBackdropBlur = "0" | "2" | "4" | "8" | "16";
export type DialogBackdropScrim = "32" | "40" | "64" | "80";
export type DialogScroll = "popup" | "body" | "viewport";
export type DialogRoleMode = "dialog" | "alertdialog";
export type DialogClosePlacement = "header" | "corner";
export type DialogInitialFocus = "first-tabbable" | "popup" | "close";
export type DialogBorderRadius = "0" | "16" | "32" | "64";

export type DialogProps = React.HTMLAttributes<HTMLElement> & {
  surface?: DialogSurface;
  open?: boolean;
  heading?: string;
  description?: string;
  modal?: boolean;
  dismissOnOutsidePress?: boolean;
  dismissOnEscape?: boolean;
  dismissOnBack?: boolean;
  closeLabel?: string;
  size?: DialogSize;
  height?: DialogHeight;
  placement?: DialogPlacement;
  glass?: boolean;
  backdropBlur?: DialogBackdropBlur;
  backdropScrim?: DialogBackdropScrim;
  scroll?: DialogScroll;
  roleMode?: DialogRoleMode;
  showHeading?: boolean;
  closePlacement?: DialogClosePlacement;
  showClose?: boolean;
  initialFocus?: DialogInitialFocus;
  borderRadius?: DialogBorderRadius;
  onDialogChange?: (event: CustomEvent<{ open: boolean; reason: string }>) => void;
};

export const Dialog = React.forwardRef<HTMLElement, DialogProps>(
  ({ surface, open, heading, description, modal, dismissOnOutsidePress, dismissOnEscape, dismissOnBack, closeLabel, size, height, placement, glass, backdropBlur, backdropScrim, scroll, roleMode, showHeading, closePlacement, showClose, initialFocus, borderRadius, onDialogChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNDialog, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onDialogChange) {
        const handler = onDialogChange as EventListener;
        node.addEventListener("dialog-change", handler);
        cleanups.push(() => node.removeEventListener("dialog-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onDialogChange]);
    return React.createElement("n-dialog", { ...props, ref, "defer-hydration": "", surface, open: open === false ? "false" : open, heading, description, modal: modal === false ? "false" : modal, "dismiss-on-outside-press": dismissOnOutsidePress === false ? "false" : dismissOnOutsidePress, "dismiss-on-escape": dismissOnEscape === false ? "false" : dismissOnEscape, "dismiss-on-back": dismissOnBack === false ? "false" : dismissOnBack, "close-label": closeLabel, size, height, placement, glass: glass === false ? "false" : glass, "backdrop-blur": backdropBlur, "backdrop-scrim": backdropScrim, scroll, "role-mode": roleMode, "show-heading": showHeading === false ? "false" : showHeading, "close-placement": closePlacement, "show-close": showClose === false ? "false" : showClose, "initial-focus": initialFocus, "border-radius": borderRadius }, children);
  },
);

Dialog.displayName = "Dialog";
