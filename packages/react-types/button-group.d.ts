import * as React from "react";
export type ButtonGroupOrientation = "horizontal" | "vertical";
export type ButtonGroupConnection = "standard" | "connected";
export type ButtonGroupGap = "0" | "4" | "8" | "16" | "32";
export type ButtonGroupProps = React.HTMLAttributes<HTMLElement> & {
    orientation?: ButtonGroupOrientation;
    connection?: ButtonGroupConnection;
    gap?: ButtonGroupGap;
    wrap?: boolean;
    label?: string;
};
export declare const ButtonGroup: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    orientation?: ButtonGroupOrientation;
    connection?: ButtonGroupConnection;
    gap?: ButtonGroupGap;
    wrap?: boolean;
    label?: string;
} & React.RefAttributes<HTMLElement>>;
