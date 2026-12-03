"use client";

// AUTO-GENERATED from src/components/resize-frame/resize-frame.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNResizeFrame } from "../web-components/n-resize-frame.js";
import { useElementHost } from "./element-host.js";

export type ResizeFrameHandle = "corner" | "edge";
export type ResizeFrameOrientation = "horizontal" | "vertical" | "both";
export type ResizeFramePadding = "0" | "8" | "16" | "24";

export type ResizeFrameProps = React.HTMLAttributes<HTMLElement> & {
  label?: string;
  handle?: ResizeFrameHandle;
  orientation?: ResizeFrameOrientation;
  width?: number;
  defaultWidth?: number;
  minWidth?: number;
  height?: number;
  defaultHeight?: number;
  minHeight?: number;
  border?: boolean;
  padding?: ResizeFramePadding;
  onResizeFrameChange?: (event: CustomEvent<{ width?: number; height?: number }>) => void;
  onResizeFrameCommit?: (event: CustomEvent<{ width?: number; height?: number }>) => void;
};

export const ResizeFrame = React.forwardRef<HTMLElement, ResizeFrameProps>(
  ({ label, handle, orientation, width, defaultWidth, minWidth, height, defaultHeight, minHeight, border, padding, onResizeFrameChange, onResizeFrameCommit, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNResizeFrame, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onResizeFrameChange) {
        const handler = onResizeFrameChange as EventListener;
        node.addEventListener("resize-frame-change", handler);
        cleanups.push(() => node.removeEventListener("resize-frame-change", handler));
      }
      if (onResizeFrameCommit) {
        const handler = onResizeFrameCommit as EventListener;
        node.addEventListener("resize-frame-commit", handler);
        cleanups.push(() => node.removeEventListener("resize-frame-commit", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onResizeFrameChange, onResizeFrameCommit]);
    return React.createElement("n-resize-frame", { ...props, ref, "defer-hydration": "", label, handle, orientation, width, "default-width": defaultWidth, "min-width": minWidth, height, "default-height": defaultHeight, "min-height": minHeight, border: border === false ? "false" : border, padding }, children);
  },
);

ResizeFrame.displayName = "ResizeFrame";
