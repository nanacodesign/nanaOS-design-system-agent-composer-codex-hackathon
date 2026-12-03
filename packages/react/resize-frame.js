"use client";

// AUTO-GENERATED from src/components/resize-frame/resize-frame.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNResizeFrame } from "../web-components/n-resize-frame.js";
import { useElementHost } from "./element-host.js";

export const ResizeFrame = React.forwardRef(
  ({ label, handle, orientation, width, defaultWidth, minWidth, height, defaultHeight, minHeight, border, padding, onResizeFrameChange, onResizeFrameCommit, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNResizeFrame, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onResizeFrameChange) {
        node.addEventListener("resize-frame-change", onResizeFrameChange);
        cleanups.push(() => node.removeEventListener("resize-frame-change", onResizeFrameChange));
      }
      if (onResizeFrameCommit) {
        node.addEventListener("resize-frame-commit", onResizeFrameCommit);
        cleanups.push(() => node.removeEventListener("resize-frame-commit", onResizeFrameCommit));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onResizeFrameChange, onResizeFrameCommit]);
    return React.createElement("n-resize-frame", { ...props, ref, "defer-hydration": "", label, handle, orientation, width, "default-width": defaultWidth, "min-width": minWidth, height, "default-height": defaultHeight, "min-height": minHeight, border: border === false ? "false" : border, padding }, children);
  },
);

ResizeFrame.displayName = "ResizeFrame";
