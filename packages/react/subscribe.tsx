"use client";

// AUTO-GENERATED from src/patterns/subscribe/subscribe.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSubscribe } from "../web-components/n-subscribe.js";
import { useElementHost } from "./element-host.js";

export type SubscribeAppearance = "neutral" | "brand";
export type SubscribeLayout = "stacked" | "inline" | "inline-icon";
export type SubscribeWidth = "480" | "full";
export type SubscribeSurface = "transparent" | "filled";
export type SubscribeValidation = "ready" | "error";
export type SubscribeSize = "14" | "16" | "18";
export type SubscribeState = "default" | "loading" | "success" | "error";

export type SubscribeProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: SubscribeAppearance;
  layout?: SubscribeLayout;
  width?: SubscribeWidth;
  surface?: SubscribeSurface;
  validation?: SubscribeValidation;
  consent?: boolean;
  size?: SubscribeSize;
  state?: SubscribeState;
  label?: string;
  emailLabel?: string;
  placeholder?: string;
  consentLabel?: string;
  submitLabel?: string;
  loadingLabel?: string;
  successLabel?: string;
  thanks?: string;
  errorText?: string;
  emailError?: string;
  consentError?: string;
};

export const Subscribe = React.forwardRef<HTMLElement, SubscribeProps>(
  ({ appearance, layout, width, surface, validation, consent, size, state, label, emailLabel, placeholder, consentLabel, submitLabel, loadingLabel, successLabel, thanks, errorText, emailError, consentError, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNSubscribe, forwardedRef);
    return React.createElement("n-subscribe", { ...props, ref, "defer-hydration": "", appearance, layout, width, surface, validation, consent: consent === false ? "false" : consent, size, state, label, "email-label": emailLabel, placeholder, "consent-label": consentLabel, "submit-label": submitLabel, "loading-label": loadingLabel, "success-label": successLabel, thanks, "error-text": errorText, "email-error": emailError, "consent-error": consentError }, children);
  },
);

Subscribe.displayName = "Subscribe";
