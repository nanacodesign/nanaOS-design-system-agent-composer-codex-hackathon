import * as React from "react";
export type BinarySelectorSurface = "outlined" | "filled" | "transparent";
export type BinarySelectorDisplayValue = "current" | "next";
export type BinarySelectorSize = "14" | "16" | "18";
export type BinarySelectorShape = "rectangle" | "round";
export type BinarySelectorProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    value?: string;
    options?: Array<{
        value: string;
        label: string;
        icon?: string;
        iconFill?: boolean;
        lang?: string;
    }>;
    surface?: BinarySelectorSurface;
    slots?: string;
    displayValue?: BinarySelectorDisplayValue;
    size?: BinarySelectorSize;
    shape?: BinarySelectorShape;
    onBinarySelectorChange?: (event: CustomEvent<{
        value: string;
        previousValue: string;
    }>) => void;
};
export declare const BinarySelector: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    value?: string;
    options?: Array<{
        value: string;
        label: string;
        icon?: string;
        iconFill?: boolean;
        lang?: string;
    }>;
    surface?: BinarySelectorSurface;
    slots?: string;
    displayValue?: BinarySelectorDisplayValue;
    size?: BinarySelectorSize;
    shape?: BinarySelectorShape;
    onBinarySelectorChange?: (event: CustomEvent<{
        value: string;
        previousValue: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
