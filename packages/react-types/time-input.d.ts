import * as React from "react";
export type TimeInputSize = "14" | "16" | "18";
export type TimeInputSurface = "outlined" | "transparent";
export type TimeInputHourCycle = "12" | "24";
export type TimeInputProps = React.HTMLAttributes<HTMLElement> & {
    value?: string;
    label?: string;
    showLabel?: boolean;
    description?: string;
    name?: string;
    size?: TimeInputSize;
    surface?: TimeInputSurface;
    placeholder?: string;
    min?: string;
    max?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
    errorMessage?: string;
    hourCycle?: TimeInputHourCycle;
    minuteStep?: number;
    onTimeInput?: (event: CustomEvent<{
        value: string;
        draft: string;
        valid: boolean;
    }>) => void;
    onTimeChange?: (event: CustomEvent<{
        value: string;
    }>) => void;
};
export declare const TimeInput: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    value?: string;
    label?: string;
    showLabel?: boolean;
    description?: string;
    name?: string;
    size?: TimeInputSize;
    surface?: TimeInputSurface;
    placeholder?: string;
    min?: string;
    max?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
    errorMessage?: string;
    hourCycle?: TimeInputHourCycle;
    minuteStep?: number;
    onTimeInput?: (event: CustomEvent<{
        value: string;
        draft: string;
        valid: boolean;
    }>) => void;
    onTimeChange?: (event: CustomEvent<{
        value: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
