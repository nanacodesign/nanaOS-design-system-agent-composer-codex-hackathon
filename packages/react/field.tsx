"use client";

// AUTO-GENERATED from src/components/field/field.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNField } from "../web-components/n-field.js";
import { useElementHost } from "./element-host.js";

export type FieldSize = "14" | "16" | "18";
export type FieldDescriptionPlacement = "inline" | "tooltip";
export type FieldOrientation = "vertical" | "horizontal" | "responsive";

export type FieldProps = React.HTMLAttributes<HTMLElement> & {
  size?: FieldSize;
  label?: string;
  description?: string;
  descriptionPlacement?: FieldDescriptionPlacement;
  error?: string;
  orientation?: FieldOrientation;
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
};

export const Field = React.forwardRef<HTMLElement, FieldProps>(
  ({ size, label, description, descriptionPlacement, error, orientation, invalid, required, disabled, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNField, forwardedRef);
    return React.createElement("n-field", { ...props, ref, "defer-hydration": "", size, label, description, "description-placement": descriptionPlacement, error, orientation, invalid: invalid === false ? "false" : invalid, required: required === false ? "false" : required, disabled: disabled === false ? "false" : disabled }, children);
  },
);

Field.displayName = "Field";
