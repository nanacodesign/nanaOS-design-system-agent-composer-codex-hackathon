"use client";

// AUTO-GENERATED from src/components/input/input.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNInput } from "../web-components/n-input.js";
import { useElementHost } from "./element-host.js";

export const Input = React.forwardRef(
  ({ slots, endIcon, shortcut, shape, size, border, label, showLabel, icon, endMark, clearable, description, supporting, placeholder, type, value, name, required, readOnly, autoComplete, inputMode, enterKeyHint, pattern, minLength, maxLength, counter, counterLimit, counterLabel, min, max, step, inputId, invalid, success, disabled, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNInput, forwardedRef);
    return React.createElement("n-input", { ...props, ref, "defer-hydration": "", slots, "end-icon": endIcon, shortcut, shape, size, border: border === false ? "false" : border, label, "show-label": showLabel === false ? "false" : showLabel, icon, "end-mark": endMark, clearable: clearable === false ? "false" : clearable, description, supporting, placeholder, type, value, name, required: required === false ? "false" : required, "read-only": readOnly === false ? "false" : readOnly, "autocomplete": autoComplete, "inputmode": inputMode, "enterkeyhint": enterKeyHint, pattern, "minlength": minLength, "maxlength": maxLength, counter: counter === false ? "false" : counter, "counter-limit": counterLimit, "counter-label": counterLabel, min, max, step, "input-id": inputId, invalid: invalid === false ? "false" : invalid, success: success === false ? "false" : success, disabled: disabled === false ? "false" : disabled }, children);
  },
);

Input.displayName = "Input";
