import * as React from "react";
export type PaneKind = "navigation" | "configuration";
export type PaneAppearance = "neutral" | "brand";
export type PaneProps = React.HTMLAttributes<HTMLElement> & {
    slots?: string;
    kind?: PaneKind;
    appearance?: PaneAppearance;
    collapsed?: boolean;
    triggerOnly?: boolean;
    divider?: boolean;
    tab?: string;
    onPaneTabChange?: (event: CustomEvent<{
        tab: string;
    }>) => void;
};
export declare const Pane: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    slots?: string;
    kind?: PaneKind;
    appearance?: PaneAppearance;
    collapsed?: boolean;
    triggerOnly?: boolean;
    divider?: boolean;
    tab?: string;
    onPaneTabChange?: (event: CustomEvent<{
        tab: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
