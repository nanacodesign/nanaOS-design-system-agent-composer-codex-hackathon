"use client";

// AUTO-GENERATED from src/components/drawer/drawer.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNDrawer } from "../web-components/n-drawer.js";
import { useElementHost } from "./element-host.js";

export type DrawerSurface = "outlined" | "elevated" | "plain";
export type DrawerSide = "bottom" | "left" | "right" | "top";
export type DrawerSize = "400" | "720" | "fluid-90" | "fullscreen";

export type DrawerProps = React.HTMLAttributes<HTMLElement> & {
  surface?: DrawerSurface;
  open?: boolean;
  side?: DrawerSide;
  floating?: boolean;
  size?: DrawerSize;
  swipeHandle?: boolean;
  nonModal?: boolean;
  snapPoints?: boolean;
  snapPointValues?: string;
  snapPoint?: string;
  heading?: string;
  showHeading?: boolean;
  description?: string;
  showClose?: boolean;
  swipeToDismiss?: boolean;
  disablePointerDismissal?: boolean;
  dismissOnEscape?: boolean;
  dismissOnBack?: boolean;
  closeLabel?: string;
  onDrawerChange?: (event: CustomEvent<{ open: boolean; reason: string }>) => void;
  onDrawerSnapPointChange?: (event: CustomEvent<{ snapPoint: string }>) => void;
};

export const Drawer = React.forwardRef<HTMLElement, DrawerProps>(
  ({ surface, open, side, floating, size, swipeHandle, nonModal, snapPoints, snapPointValues, snapPoint, heading, showHeading, description, showClose, swipeToDismiss, disablePointerDismissal, dismissOnEscape, dismissOnBack, closeLabel, onDrawerChange, onDrawerSnapPointChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNDrawer, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onDrawerChange) {
        const handler = onDrawerChange as EventListener;
        node.addEventListener("drawer-change", handler);
        cleanups.push(() => node.removeEventListener("drawer-change", handler));
      }
      if (onDrawerSnapPointChange) {
        const handler = onDrawerSnapPointChange as EventListener;
        node.addEventListener("drawer-snap-point-change", handler);
        cleanups.push(() => node.removeEventListener("drawer-snap-point-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onDrawerChange, onDrawerSnapPointChange]);
    return React.createElement("n-drawer", { ...props, ref, "defer-hydration": "", surface, open: open === false ? "false" : open, side, floating: floating === false ? "false" : floating, size, "swipe-handle": swipeHandle === false ? "false" : swipeHandle, "non-modal": nonModal === false ? "false" : nonModal, "snap-points": snapPoints === false ? "false" : snapPoints, "snap-point-values": snapPointValues, "snap-point": snapPoint, heading, "show-heading": showHeading === false ? "false" : showHeading, description, "show-close": showClose === false ? "false" : showClose, "swipe-to-dismiss": swipeToDismiss === false ? "false" : swipeToDismiss, "disable-pointer-dismissal": disablePointerDismissal === false ? "false" : disablePointerDismissal, "dismiss-on-escape": dismissOnEscape === false ? "false" : dismissOnEscape, "dismiss-on-back": dismissOnBack === false ? "false" : dismissOnBack, "close-label": closeLabel }, children);
  },
);

Drawer.displayName = "Drawer";
