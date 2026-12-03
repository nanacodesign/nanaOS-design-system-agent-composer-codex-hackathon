import * as React from "react";
export type DividerOrientation = "horizontal" | "vertical";
export type DividerDividerStyle = "solid" | "dashed" | "none";
export type DividerProps = React.HTMLAttributes<HTMLElement> & {
    orientation?: DividerOrientation;
    dividerStyle?: DividerDividerStyle;
};
export declare const Divider: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    orientation?: DividerOrientation;
    dividerStyle?: DividerDividerStyle;
} & React.RefAttributes<HTMLElement>>;
