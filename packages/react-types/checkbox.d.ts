import * as React from "react";
export type CheckboxAppearance = "neutral" | "brand";
export type CheckboxSize = "14" | "16" | "18";
export type CheckboxClickArea = "control-and-label" | "control";
export type CheckboxShape = "rectangle" | "round";
export type CheckboxProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: CheckboxAppearance;
    label?: string;
    showLabel?: boolean;
    description?: string;
    size?: CheckboxSize;
    clickArea?: CheckboxClickArea;
    shape?: CheckboxShape;
    floating?: boolean;
    checked?: boolean;
    indeterminate?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    invalid?: boolean;
    name?: string;
    value?: string;
    onCheckboxChange?: (event: CustomEvent<{
        checked: boolean;
        indeterminate: boolean;
    }>) => void;
};
export declare const Checkbox: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: CheckboxAppearance;
    label?: string;
    showLabel?: boolean;
    description?: string;
    size?: CheckboxSize;
    clickArea?: CheckboxClickArea;
    shape?: CheckboxShape;
    floating?: boolean;
    checked?: boolean;
    indeterminate?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    invalid?: boolean;
    name?: string;
    value?: string;
    onCheckboxChange?: (event: CustomEvent<{
        checked: boolean;
        indeterminate: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
