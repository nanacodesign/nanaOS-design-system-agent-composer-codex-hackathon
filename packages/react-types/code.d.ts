import * as React from "react";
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
    onCodeLanguageChange?: (event: CustomEvent<{
        value: string;
    }>) => void;
    onCodeCopy?: (event: CustomEvent<{
        text: string;
        success: boolean;
    }>) => void;
};
export declare const Code: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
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
    onCodeLanguageChange?: (event: CustomEvent<{
        value: string;
    }>) => void;
    onCodeCopy?: (event: CustomEvent<{
        text: string;
        success: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
