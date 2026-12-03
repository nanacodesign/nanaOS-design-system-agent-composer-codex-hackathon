"use client";

// AUTO-GENERATED from src/components/slider/slider.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSlider } from "../web-components/n-slider.js";
import { useElementHost } from "./element-host.js";

export const Slider = React.forwardRef(
  ({ handle, appearance, label, showLabel, showValueIndicator, valueIndicatorSurface, valuePosition, valueText, value, range, valueStart, valueEnd, labelStart, labelEnd, min, max, step, marks, icon, size, trackSize, disabled, readOnly, name, nameStart, nameEnd, form, onSliderChange, onSliderCommit, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNSlider, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onSliderChange) {
        node.addEventListener("slider-change", onSliderChange);
        cleanups.push(() => node.removeEventListener("slider-change", onSliderChange));
      }
      if (onSliderCommit) {
        node.addEventListener("slider-commit", onSliderCommit);
        cleanups.push(() => node.removeEventListener("slider-commit", onSliderCommit));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onSliderChange, onSliderCommit]);
    return React.createElement("n-slider", { ...props, ref, "defer-hydration": "", handle, appearance, label, "show-label": showLabel === false ? "false" : showLabel, "show-value-indicator": showValueIndicator, "value-indicator-surface": valueIndicatorSurface, "value-position": valuePosition, "value-text": valueText, value, range: range === false ? "false" : range, "value-start": valueStart, "value-end": valueEnd, "label-start": labelStart, "label-end": labelEnd, min, max, step, marks, icon, size, "track-size": trackSize, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, name, "name-start": nameStart, "name-end": nameEnd, form }, children);
  },
);

Slider.displayName = "Slider";
