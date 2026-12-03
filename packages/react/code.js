"use client";

// AUTO-GENERATED from src/components/code/code.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCode } from "../web-components/n-code.js";
import { useElementHost } from "./element-host.js";

export const Code = React.forwardRef(
  ({ mode, actions, copyFeedback, collapsible, label, language, open, placeholder, copyLabel, copiedLabel, expandLabel, collapseLabel, onCodeLanguageChange, onCodeCopy, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCode, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
      if (onCodeLanguageChange) {
        node.addEventListener("code-language-change", onCodeLanguageChange);
        cleanups.push(() => node.removeEventListener("code-language-change", onCodeLanguageChange));
      }
      if (onCodeCopy) {
        node.addEventListener("code-copy", onCodeCopy);
        cleanups.push(() => node.removeEventListener("code-copy", onCodeCopy));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onCodeLanguageChange, onCodeCopy]);
    return React.createElement("n-code", { ...props, ref, "defer-hydration": "", mode, actions, "copy-feedback": copyFeedback, collapsible: collapsible === false ? "false" : collapsible, label, language, open: open === false ? "false" : open, placeholder, "copy-label": copyLabel, "copied-label": copiedLabel, "expand-label": expandLabel, "collapse-label": collapseLabel }, children);
  },
);

Code.displayName = "Code";
