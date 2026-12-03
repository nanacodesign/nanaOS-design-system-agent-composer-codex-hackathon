import * as React from "react";
export type SelectSize = "14" | "16" | "18";
export type SelectSurface = "outlined" | "elevated" | "transparent";
export type SelectProps = React.HTMLAttributes<HTMLElement> & {
    size?: SelectSize;
    surface?: SelectSurface;
    label?: string;
    ariaLabel?: string;
    items?: string;
    options?: Array<{
        label: string;
        value?: string;
        disabled?: boolean;
    }>;
    placeholder?: string;
    value?: string;
    defaultValue?: string;
    name?: string;
    required?: boolean;
    description?: string;
    supporting?: string;
    disabledItems?: string;
    open?: boolean;
    invalid?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    onSelectChange?: (event: CustomEvent<{
        value: string;
        label: string;
    }>) => void;
};
export declare const Select: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    size?: SelectSize;
    surface?: SelectSurface;
    label?: string;
    ariaLabel?: string;
    items?: string;
    options?: Array<{
        label: string;
        value?: string;
        disabled?: boolean;
    }>;
    placeholder?: string;
    value?: string;
    defaultValue?: string;
    name?: string;
    required?: boolean;
    description?: string;
    supporting?: string;
    disabledItems?: string;
    open?: boolean;
    invalid?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    onSelectChange?: (event: CustomEvent<{
        value: string;
        label: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
