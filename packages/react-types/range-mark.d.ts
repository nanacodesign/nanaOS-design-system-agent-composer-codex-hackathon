import * as React from "react";
export type RangeMarkKind = "suggestion" | "locked" | "conflict";
export type RangeMarkSurface = "filled-outlined" | "filled" | "outlined";
export type RangeMarkProps = React.HTMLAttributes<HTMLElement> & {
    kind?: RangeMarkKind;
    surface?: RangeMarkSurface;
    current?: boolean;
    label?: string;
    endLabel?: string;
    details?: string;
};
export declare const RangeMark: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    kind?: RangeMarkKind;
    surface?: RangeMarkSurface;
    current?: boolean;
    label?: string;
    endLabel?: string;
    details?: string;
} & React.RefAttributes<HTMLElement>>;
