"use client";

// AUTO-GENERATED from src/components/slider/slider.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSlider } from "../web-components/n-slider.js";
import { useElementHost } from "./element-host.js";

export type SliderHandle = "inset" | "bar" | "dot";
export type SliderAppearance = "neutral" | "brand";
export type SliderShowValueIndicator = "always" | "active" | "never";
export type SliderValueIndicatorSurface = "transparent" | "filled" | "outlined";
export type SliderValuePosition = "center" | "end" | "thumb";
export type SliderMarks = "none" | "steps";
export type SliderSize = "14" | "16" | "18";
export type SliderTrackSize = "auto" | "16" | "24" | "40" | "56" | "96";

export type SliderProps = React.HTMLAttributes<HTMLElement> & {
  handle?: SliderHandle;
  appearance?: SliderAppearance;
  label?: string;
  showLabel?: boolean;
  showValueIndicator?: SliderShowValueIndicator;
  valueIndicatorSurface?: SliderValueIndicatorSurface;
  valuePosition?: SliderValuePosition;
  valueText?: string;
  value?: string;
  range?: boolean;
  valueStart?: string;
  valueEnd?: string;
  labelStart?: string;
  labelEnd?: string;
  min?: string;
  max?: string;
  step?: string;
  marks?: SliderMarks;
  icon?: string;
  size?: SliderSize;
  trackSize?: SliderTrackSize;
  disabled?: boolean;
  readOnly?: boolean;
  name?: string;
  nameStart?: string;
  nameEnd?: string;
  form?: string;
  onSliderChange?: (event: CustomEvent<{ value: number; previousValue: number; thumb?: "start" | "end"; valueStart?: number; valueEnd?: number }>) => void;
  onSliderCommit?: (event: CustomEvent<{ value: number; previousValue: number; thumb?: "start" | "end"; valueStart?: number; valueEnd?: number }>) => void;
};

export const Slider = React.forwardRef<HTMLElement, SliderProps>(
  ({ handle, appearance, label, showLabel, showValueIndicator, valueIndicatorSurface, valuePosition, valueText, value, range, valueStart, valueEnd, labelStart, labelEnd, min, max, step, marks, icon, size, trackSize, disabled, readOnly, name, nameStart, nameEnd, form, onSliderChange, onSliderCommit, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNSlider, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onSliderChange) {
        const handler = onSliderChange as EventListener;
        node.addEventListener("slider-change", handler);
        cleanups.push(() => node.removeEventListener("slider-change", handler));
      }
      if (onSliderCommit) {
        const handler = onSliderCommit as EventListener;
        node.addEventListener("slider-commit", handler);
        cleanups.push(() => node.removeEventListener("slider-commit", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onSliderChange, onSliderCommit]);
    return React.createElement("n-slider", { ...props, ref, "defer-hydration": "", handle, appearance, label, "show-label": showLabel === false ? "false" : showLabel, "show-value-indicator": showValueIndicator, "value-indicator-surface": valueIndicatorSurface, "value-position": valuePosition, "value-text": valueText, value, range: range === false ? "false" : range, "value-start": valueStart, "value-end": valueEnd, "label-start": labelStart, "label-end": labelEnd, min, max, step, marks, icon, size, "track-size": trackSize, disabled: disabled === false ? "false" : disabled, "read-only": readOnly === false ? "false" : readOnly, name, "name-start": nameStart, "name-end": nameEnd, form }, children);
  },
);

Slider.displayName = "Slider";
