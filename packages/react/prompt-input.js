"use client";

// AUTO-GENERATED from src/components/prompt-input/prompt-input.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPromptInput } from "../web-components/n-prompt-input.js";
import { useElementHost } from "./element-host.js";

export const PromptInput = React.forwardRef(
  ({ size, label, showLabel, placeholder, value, parts, bare, readOnly, disabled, pending, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNPromptInput, forwardedRef);
    return React.createElement("n-prompt-input", { ...props, ref, "defer-hydration": "", size, label, "show-label": showLabel === false ? "false" : showLabel, placeholder, value, parts, bare: bare === false ? "false" : bare, "read-only": readOnly === false ? "false" : readOnly, disabled: disabled === false ? "false" : disabled, pending }, children);
  },
);

PromptInput.displayName = "PromptInput";
