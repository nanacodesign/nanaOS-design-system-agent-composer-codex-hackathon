import * as React from "react";
export type TooltipSide = "top" | "right" | "bottom" | "left";
export type TooltipSize = "14" | "16" | "18";
export type TooltipShape = "rectangle" | "round";
export type TooltipSurface = "base" | "inverse" | "elevated" | "outlined";
export type TooltipProps = React.HTMLAttributes<HTMLElement> & {
    slots?: string;
    label?: string;
    content?: string;
    side?: TooltipSide;
    size?: TooltipSize;
    shape?: TooltipShape;
    arrow?: boolean;
    surface?: TooltipSurface;
    open?: boolean;
    delay?: string;
    closeDelay?: string;
    dismissOnPress?: boolean;
    onTooltipChange?: (event: CustomEvent<{
        open: boolean;
    }>) => void;
};
export declare const Tooltip: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    slots?: string;
    label?: string;
    content?: string;
    side?: TooltipSide;
    size?: TooltipSize;
    shape?: TooltipShape;
    arrow?: boolean;
    surface?: TooltipSurface;
    open?: boolean;
    delay?: string;
    closeDelay?: string;
    dismissOnPress?: boolean;
    onTooltipChange?: (event: CustomEvent<{
        open: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
