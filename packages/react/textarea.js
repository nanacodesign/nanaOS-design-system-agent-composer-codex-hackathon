"use client";

// AUTO-GENERATED from src/components/textarea/textarea.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNTextarea } from "../web-components/n-textarea.js";
import { useElementHost } from "./element-host.js";

export const Textarea = React.forwardRef(
  ({ size, label, showLabel, description, supporting, placeholder, value, pending, name, required, readOnly, maxLength, counter, counterLimit, counterLabel, rows, resizeHandle, bare, textareaId, invalid, disabled, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNTextarea, forwardedRef);
    return React.createElement("n-textarea", { ...props, ref, "defer-hydration": "", size, label, "show-label": showLabel === false ? "false" : showLabel, description, supporting, placeholder, value, pending, name, required: required === false ? "false" : required, "read-only": readOnly === false ? "false" : readOnly, "maxlength": maxLength, counter: counter === false ? "false" : counter, "counter-limit": counterLimit, "counter-label": counterLabel, rows, "resize-handle": resizeHandle, bare: bare === false ? "false" : bare, "textarea-id": textareaId, invalid: invalid === false ? "false" : invalid, disabled: disabled === false ? "false" : disabled }, children);
  },
);

Textarea.displayName = "Textarea";
