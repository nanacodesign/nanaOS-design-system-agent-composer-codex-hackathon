import * as React from "react";
export type SwitchAppearance = "neutral" | "brand";
export type SwitchSize = "14" | "16" | "18";
export type SwitchControlPosition = "end" | "start";
export type SwitchProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: SwitchAppearance;
    label?: string;
    description?: string;
    checked?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    value?: string;
    uncheckedValue?: string;
    form?: string;
    size?: SwitchSize;
    controlPosition?: SwitchControlPosition;
    onSwitchChange?: (event: CustomEvent<{
        checked: boolean;
        previousChecked: boolean;
    }>) => void;
};
export declare const Switch: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: SwitchAppearance;
    label?: string;
    description?: string;
    checked?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    value?: string;
    uncheckedValue?: string;
    form?: string;
    size?: SwitchSize;
    controlPosition?: SwitchControlPosition;
    onSwitchChange?: (event: CustomEvent<{
        checked: boolean;
        previousChecked: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
