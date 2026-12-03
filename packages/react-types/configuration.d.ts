import * as React from "react";
export type ConfigurationSize = "14" | "16" | "18";
export type ConfigurationProps = Omit<React.HTMLAttributes<HTMLElement>, "size" | "label" | "showLabel" | "options"> & {
    size?: ConfigurationSize;
    label?: string;
    showLabel?: boolean;
    options?: object;
};
export declare const Configuration: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "size" | "label" | "options" | "showLabel"> & {
    size?: ConfigurationSize;
    label?: string;
    showLabel?: boolean;
    options?: object;
} & React.RefAttributes<HTMLElement>>;
