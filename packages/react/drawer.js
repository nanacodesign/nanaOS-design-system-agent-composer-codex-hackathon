"use client";

// AUTO-GENERATED from src/components/drawer/drawer.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDrawer } from "../web-components/n-drawer.js";
import { useElementHost } from "./element-host.js";

export const Drawer = React.forwardRef(
  ({ surface, open, side, floating, size, swipeHandle, nonModal, snapPoints, snapPointValues, snapPoint, heading, showHeading, description, showClose, swipeToDismiss, disablePointerDismissal, dismissOnEscape, dismissOnBack, closeLabel, onDrawerChange, onDrawerSnapPointChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNDrawer, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onDrawerChange) {
        node.addEventListener("drawer-change", onDrawerChange);
        cleanups.push(() => node.removeEventListener("drawer-change", onDrawerChange));
      }
      if (onDrawerSnapPointChange) {
        node.addEventListener("drawer-snap-point-change", onDrawerSnapPointChange);
        cleanups.push(() => node.removeEventListener("drawer-snap-point-change", onDrawerSnapPointChange));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onDrawerChange, onDrawerSnapPointChange]);
    return React.createElement("n-drawer", { ...props, ref, "defer-hydration": "", surface, open: open === false ? "false" : open, side, floating: floating === false ? "false" : floating, size, "swipe-handle": swipeHandle === false ? "false" : swipeHandle, "non-modal": nonModal === false ? "false" : nonModal, "snap-points": snapPoints === false ? "false" : snapPoints, "snap-point-values": snapPointValues, "snap-point": snapPoint, heading, "show-heading": showHeading === false ? "false" : showHeading, description, "show-close": showClose === false ? "false" : showClose, "swipe-to-dismiss": swipeToDismiss === false ? "false" : swipeToDismiss, "disable-pointer-dismissal": disablePointerDismissal === false ? "false" : disablePointerDismissal, "dismiss-on-escape": dismissOnEscape === false ? "false" : dismissOnEscape, "dismiss-on-back": dismissOnBack === false ? "false" : dismissOnBack, "close-label": closeLabel }, children);
  },
);

Drawer.displayName = "Drawer";
