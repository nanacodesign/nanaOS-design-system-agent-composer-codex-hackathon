import * as React from "react";
export type CollapsibleSize = "14" | "16" | "18";
export type CollapsibleSurface = "filled" | "outlined" | "transparent";
export type CollapsibleShape = "rectangle" | "round";
export type CollapsibleEmphasis = "base" | "dim1" | "dim2" | "dim3";
export type CollapsibleProps = React.HTMLAttributes<HTMLElement> & {
    size?: CollapsibleSize;
    surface?: CollapsibleSurface;
    shape?: CollapsibleShape;
    slots?: string;
    label?: string;
    open?: boolean;
    disabled?: boolean;
    emphasis?: CollapsibleEmphasis;
    onCollapsibleChange?: (event: CustomEvent<{
        open: boolean;
    }>) => void;
};
export declare const Collapsible: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    size?: CollapsibleSize;
    surface?: CollapsibleSurface;
    shape?: CollapsibleShape;
    slots?: string;
    label?: string;
    open?: boolean;
    disabled?: boolean;
    emphasis?: CollapsibleEmphasis;
    onCollapsibleChange?: (event: CustomEvent<{
        open: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
