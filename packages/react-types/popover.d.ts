import * as React from "react";
export type PopoverSurface = "outlined" | "elevated" | "transparent";
export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";
export type PopoverBorderRadius = "8" | "10" | "12" | "14" | "16" | "20" | "24";
export type PopoverWidth = "fixed" | "content";
export type PopoverProps = React.HTMLAttributes<HTMLElement> & {
    surface?: PopoverSurface;
    label?: string;
    heading?: string;
    description?: string;
    ariaLabel?: string;
    side?: PopoverSide;
    align?: PopoverAlign;
    borderRadius?: PopoverBorderRadius;
    anchor?: string;
    anchorRect?: {
        x: number;
        y: number;
        width?: number;
        height?: number;
    };
    width?: PopoverWidth;
    open?: boolean;
    onPopoverChange?: (event: CustomEvent<{
        open: boolean;
    }>) => void;
};
export declare const Popover: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    surface?: PopoverSurface;
    label?: string;
    heading?: string;
    description?: string;
    ariaLabel?: string;
    side?: PopoverSide;
    align?: PopoverAlign;
    borderRadius?: PopoverBorderRadius;
    anchor?: string;
    anchorRect?: {
        x: number;
        y: number;
        width?: number;
        height?: number;
    };
    width?: PopoverWidth;
    open?: boolean;
    onPopoverChange?: (event: CustomEvent<{
        open: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
