import * as React from "react";
export type DateInputSize = "14" | "16" | "18";
export type DateInputSurface = "outlined" | "transparent";
export type DateInputMonthDisplay = "text" | "numeric";
export type DateInputDateOrder = "auto" | "ymd" | "dmy" | "mdy";
export type DateInputProps = React.HTMLAttributes<HTMLElement> & {
    value?: string;
    label?: string;
    showLabel?: boolean;
    description?: string;
    name?: string;
    size?: DateInputSize;
    surface?: DateInputSurface;
    placeholder?: string;
    min?: string;
    max?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
    errorMessage?: string;
    monthDisplay?: DateInputMonthDisplay;
    dateOrder?: DateInputDateOrder;
    locale?: string;
    onDateInput?: (event: CustomEvent<{
        value: string;
        draft: string;
        valid: boolean;
    }>) => void;
    onDateChange?: (event: CustomEvent<{
        value: string;
    }>) => void;
};
export declare const DateInput: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    value?: string;
    label?: string;
    showLabel?: boolean;
    description?: string;
    name?: string;
    size?: DateInputSize;
    surface?: DateInputSurface;
    placeholder?: string;
    min?: string;
    max?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
    errorMessage?: string;
    monthDisplay?: DateInputMonthDisplay;
    dateOrder?: DateInputDateOrder;
    locale?: string;
    onDateInput?: (event: CustomEvent<{
        value: string;
        draft: string;
        valid: boolean;
    }>) => void;
    onDateChange?: (event: CustomEvent<{
        value: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
