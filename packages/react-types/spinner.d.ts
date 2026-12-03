import * as React from "react";
export type SpinnerSize = "14" | "16" | "18" | "24";
export type SpinnerProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    size?: SpinnerSize;
    showLabel?: boolean;
};
export declare const Spinner: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    size?: SpinnerSize;
    showLabel?: boolean;
} & React.RefAttributes<HTMLElement>>;
