"use client";

// AUTO-GENERATED from src/components/button-group/button-group.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNButtonGroup } from "../web-components/n-button-group.js";
import { useElementHost } from "./element-host.js";

export const ButtonGroup = React.forwardRef(
  ({ orientation, connection, gap, wrap, label, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNButtonGroup, forwardedRef);
    return React.createElement("n-button-group", { ...props, ref, "defer-hydration": "", orientation, connection, gap, wrap: wrap === false ? "false" : wrap, label }, children);
  },
);

ButtonGroup.displayName = "ButtonGroup";
