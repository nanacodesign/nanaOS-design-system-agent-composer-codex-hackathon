import * as React from "react";
export type IconSize = "16" | "20" | "24" | "32" | "48";
export type IconProps = React.HTMLAttributes<HTMLElement> & {
    icon?: string;
    size?: IconSize;
    label?: string;
    decorative?: boolean;
    fill?: boolean;
};
export declare const Icon: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    icon?: string;
    size?: IconSize;
    label?: string;
    decorative?: boolean;
    fill?: boolean;
} & React.RefAttributes<HTMLElement>>;
