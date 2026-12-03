"use client";

// AUTO-GENERATED from src/components/code/code.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCode } from "../web-components/n-code.js";
import { useElementHost } from "./element-host.js";

export type CodeMode = "read" | "edit";
export type CodeActions = "copy" | "language-copy";
export type CodeCopyFeedback = "check" | "confetti";

export type CodeProps = React.HTMLAttributes<HTMLElement> & {
  mode?: CodeMode;
  actions?: CodeActions;
  copyFeedback?: CodeCopyFeedback;
  collapsible?: boolean;
  label?: string;
  language?: string;
  open?: boolean;
  placeholder?: string;
  copyLabel?: string;
  copiedLabel?: string;
  expandLabel?: string;
  collapseLabel?: string;
  onCodeLanguageChange?: (event: CustomEvent<{ value: string }>) => void;
  onCodeCopy?: (event: CustomEvent<{ text: string; success: boolean }>) => void;
};

export const Code = React.forwardRef<HTMLElement, CodeProps>(
  ({ mode, actions, copyFeedback, collapsible, label, language, open, placeholder, copyLabel, copiedLabel, expandLabel, collapseLabel, onCodeLanguageChange, onCodeCopy, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCode, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onCodeLanguageChange) {
        const handler = onCodeLanguageChange as EventListener;
        node.addEventListener("code-language-change", handler);
        cleanups.push(() => node.removeEventListener("code-language-change", handler));
      }
      if (onCodeCopy) {
        const handler = onCodeCopy as EventListener;
        node.addEventListener("code-copy", handler);
        cleanups.push(() => node.removeEventListener("code-copy", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onCodeLanguageChange, onCodeCopy]);
    return React.createElement("n-code", { ...props, ref, "defer-hydration": "", mode, actions, "copy-feedback": copyFeedback, collapsible: collapsible === false ? "false" : collapsible, label, language, open: open === false ? "false" : open, placeholder, "copy-label": copyLabel, "copied-label": copiedLabel, "expand-label": expandLabel, "collapse-label": collapseLabel }, children);
  },
);

Code.displayName = "Code";
