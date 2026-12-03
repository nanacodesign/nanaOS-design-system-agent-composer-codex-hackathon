"use client";

// AUTO-GENERATED from src/components/price/price.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPrice } from "../web-components/n-price.js";
import { useElementHost } from "./element-host.js";

export type PriceUnit = "major" | "minor";
export type PriceSize = "14" | "16" | "18";

export type PriceProps = React.HTMLAttributes<HTMLElement> & {
  amount?: string;
  currency?: string;
  unit?: PriceUnit;
  locale?: string;
  value?: string;
  period?: string;
  note?: string;
  size?: PriceSize;
  display?: boolean;
};

export const Price = React.forwardRef<HTMLElement, PriceProps>(
  ({ amount, currency, unit, locale, value, period, note, size, display, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNPrice, forwardedRef);
    return React.createElement("n-price", { ...props, ref, "defer-hydration": "", amount, currency, unit, locale, value, period, note, size, display: display === false ? "false" : display }, children);
  },
);

Price.displayName = "Price";
