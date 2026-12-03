import * as React from "react";
export type ResizeFrameHandle = "corner" | "edge";
export type ResizeFrameOrientation = "horizontal" | "vertical" | "both";
export type ResizeFramePadding = "0" | "8" | "16" | "24";
export type ResizeFrameProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    handle?: ResizeFrameHandle;
    orientation?: ResizeFrameOrientation;
    width?: number;
    defaultWidth?: number;
    minWidth?: number;
    height?: number;
    defaultHeight?: number;
    minHeight?: number;
    border?: boolean;
    padding?: ResizeFramePadding;
    onResizeFrameChange?: (event: CustomEvent<{
        width?: number;
        height?: number;
    }>) => void;
    onResizeFrameCommit?: (event: CustomEvent<{
        width?: number;
        height?: number;
    }>) => void;
};
export declare const ResizeFrame: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    handle?: ResizeFrameHandle;
    orientation?: ResizeFrameOrientation;
    width?: number;
    defaultWidth?: number;
    minWidth?: number;
    height?: number;
    defaultHeight?: number;
    minHeight?: number;
    border?: boolean;
    padding?: ResizeFramePadding;
    onResizeFrameChange?: (event: CustomEvent<{
        width?: number;
        height?: number;
    }>) => void;
    onResizeFrameCommit?: (event: CustomEvent<{
        width?: number;
        height?: number;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
