import * as React from "react";
export type PromptInputSize = "14" | "16" | "18";
export type PromptInputProps = React.HTMLAttributes<HTMLElement> & {
    size?: PromptInputSize;
    label?: string;
    showLabel?: boolean;
    placeholder?: string;
    value?: string;
    parts?: ReadonlyArray<{
        type: "text";
        text: string;
    } | {
        type: "reference";
        id: string;
        kind: "skill" | "app" | "plugin" | "command";
        label: string;
        trigger: "@" | "/";
        icon?: string;
        value?: string;
    }> | string;
    bare?: boolean;
    readOnly?: boolean;
    disabled?: boolean;
    pending?: string;
};
export declare const PromptInput: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    size?: PromptInputSize;
    label?: string;
    showLabel?: boolean;
    placeholder?: string;
    value?: string;
    parts?: ReadonlyArray<{
        type: "text";
        text: string;
    } | {
        type: "reference";
        id: string;
        kind: "skill" | "app" | "plugin" | "command";
        label: string;
        trigger: "@" | "/";
        icon?: string;
        value?: string;
    }> | string;
    bare?: boolean;
    readOnly?: boolean;
    disabled?: boolean;
    pending?: string;
} & React.RefAttributes<HTMLElement>>;
