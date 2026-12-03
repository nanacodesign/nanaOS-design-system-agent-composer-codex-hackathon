import * as React from "react";
export type ScrollAreaSurface = "outlined" | "elevated" | "transparent";
export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";
export type ScrollAreaPadding = "0" | "10" | "16";
export type ScrollAreaMaxBlock = "240" | "320" | "400" | "480" | "600" | "none";
export type ScrollAreaProps = React.HTMLAttributes<HTMLElement> & {
    surface?: ScrollAreaSurface;
    orientation?: ScrollAreaOrientation;
    padding?: ScrollAreaPadding;
    maxBlock?: ScrollAreaMaxBlock;
    edgeFade?: boolean;
    label?: string;
};
export declare const ScrollArea: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    surface?: ScrollAreaSurface;
    orientation?: ScrollAreaOrientation;
    padding?: ScrollAreaPadding;
    maxBlock?: ScrollAreaMaxBlock;
    edgeFade?: boolean;
    label?: string;
} & React.RefAttributes<HTMLElement>>;
