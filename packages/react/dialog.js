"use client";

// AUTO-GENERATED from src/components/dialog/dialog.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDialog } from "../web-components/n-dialog.js";
import { useElementHost } from "./element-host.js";

export const Dialog = React.forwardRef(
  ({ surface, open, heading, description, modal, dismissOnOutsidePress, dismissOnEscape, dismissOnBack, closeLabel, size, height, placement, glass, backdropBlur, backdropScrim, scroll, roleMode, showHeading, closePlacement, showClose, initialFocus, borderRadius, onDialogChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNDialog, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onDialogChange) {
        node.addEventListener("dialog-change", onDialogChange);
        cleanups.push(() => node.removeEventListener("dialog-change", onDialogChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onDialogChange]);
    return React.createElement("n-dialog", { ...props, ref, "defer-hydration": "", surface, open: open === false ? "false" : open, heading, description, modal: modal === false ? "false" : modal, "dismiss-on-outside-press": dismissOnOutsidePress === false ? "false" : dismissOnOutsidePress, "dismiss-on-escape": dismissOnEscape === false ? "false" : dismissOnEscape, "dismiss-on-back": dismissOnBack === false ? "false" : dismissOnBack, "close-label": closeLabel, size, height, placement, glass: glass === false ? "false" : glass, "backdrop-blur": backdropBlur, "backdrop-scrim": backdropScrim, scroll, "role-mode": roleMode, "show-heading": showHeading === false ? "false" : showHeading, "close-placement": closePlacement, "show-close": showClose === false ? "false" : showClose, "initial-focus": initialFocus, "border-radius": borderRadius }, children);
  },
);

Dialog.displayName = "Dialog";
