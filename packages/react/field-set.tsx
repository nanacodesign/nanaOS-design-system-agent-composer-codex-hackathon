"use client";

// AUTO-GENERATED from src/components/field-set/field-set.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNFieldSet } from "../web-components/n-field-set.js";
import { useElementHost } from "./element-host.js";

export type FieldSetSize = "14" | "16" | "18";
export type FieldSetKind = "section" | "question";
export type FieldSetDescriptionPlacement = "inline" | "tooltip";
export type FieldSetGap = "20" | "24" | "32" | "40";

export type FieldSetProps = React.HTMLAttributes<HTMLElement> & {
  size?: FieldSetSize;
  kind?: FieldSetKind;
  legend?: string;
  description?: string;
  descriptionPlacement?: FieldSetDescriptionPlacement;
  disabled?: boolean;
  gap?: FieldSetGap;
};

export const FieldSet = React.forwardRef<HTMLElement, FieldSetProps>(
  ({ size, kind, legend, description, descriptionPlacement, disabled, gap, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNFieldSet, forwardedRef);
    return React.createElement("n-field-set", { ...props, ref, "defer-hydration": "", size, kind, legend, description, "description-placement": descriptionPlacement, disabled: disabled === false ? "false" : disabled, gap }, children);
  },
);

FieldSet.displayName = "FieldSet";
