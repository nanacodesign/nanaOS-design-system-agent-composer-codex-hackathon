import * as React from "react";
export type ToolbarOrientation = "horizontal" | "vertical";
export type ToolbarSize = "14" | "16" | "18";
export type ToolbarProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    orientation?: ToolbarOrientation;
    size?: ToolbarSize;
    overflowLabel?: string;
};
export declare const Toolbar: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    orientation?: ToolbarOrientation;
    size?: ToolbarSize;
    overflowLabel?: string;
} & React.RefAttributes<HTMLElement>>;
