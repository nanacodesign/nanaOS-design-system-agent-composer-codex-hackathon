import * as React from "react";
export type ProgressAppearance = "neutral" | "brand";
export type ProgressRingSize = "16" | "40";
export type ProgressWidth = "bounded" | "full";
export type ProgressProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: ProgressAppearance;
    value?: string;
    min?: string;
    max?: string;
    label?: string;
    showValue?: boolean;
    circular?: boolean;
    ringSize?: ProgressRingSize;
    width?: ProgressWidth;
};
export declare const Progress: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: ProgressAppearance;
    value?: string;
    min?: string;
    max?: string;
    label?: string;
    showValue?: boolean;
    circular?: boolean;
    ringSize?: ProgressRingSize;
    width?: ProgressWidth;
} & React.RefAttributes<HTMLElement>>;
