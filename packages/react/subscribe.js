"use client";

// AUTO-GENERATED from src/patterns/subscribe/subscribe.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNSubscribe } from "../web-components/n-subscribe.js";
import { useElementHost } from "./element-host.js";

export const Subscribe = React.forwardRef(
  ({ appearance, layout, width, surface, validation, consent, size, state, label, emailLabel, placeholder, consentLabel, submitLabel, loadingLabel, successLabel, thanks, errorText, emailError, consentError, children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(defineCustomElementNSubscribe, forwardedRef);
    return React.createElement("n-subscribe", { ...props, ref, "defer-hydration": "", appearance, layout, width, surface, validation, consent: consent === false ? "false" : consent, size, state, label, "email-label": emailLabel, placeholder, "consent-label": consentLabel, "submit-label": submitLabel, "loading-label": loadingLabel, "success-label": successLabel, thanks, "error-text": errorText, "email-error": emailError, "consent-error": consentError }, children);
  },
);

Subscribe.displayName = "Subscribe";
