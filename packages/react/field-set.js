"use client";

// AUTO-GENERATED from src/components/field-set/field-set.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNFieldSet } from "../web-components/n-field-set.js";
import { useElementHost } from "./element-host.js";

export const FieldSet = React.forwardRef(
  ({ size, kind, legend, description, descriptionPlacement, disabled, gap, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNFieldSet, forwardedRef);
    return React.createElement("n-field-set", { ...props, ref, "defer-hydration": "", size, kind, legend, description, "description-placement": descriptionPlacement, disabled: disabled === false ? "false" : disabled, gap }, children);
  },
);

FieldSet.displayName = "FieldSet";
