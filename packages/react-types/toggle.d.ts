import * as React from "react";
export type ToggleSurface = "outlined" | "filled" | "transparent";
export type ToggleSize = "14" | "16" | "18";
export type ToggleShape = "rectangle" | "round";
export type ToggleProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    slots?: string;
    pressed?: boolean;
    disabled?: boolean;
    surface?: ToggleSurface;
    size?: ToggleSize;
    shape?: ToggleShape;
    startIcon?: string;
    startNumber?: string;
    startTag?: string;
    endIcon?: string;
    endNumber?: string;
    endTag?: string;
    onToggleChange?: (event: CustomEvent<{
        pressed: boolean;
        previousPressed: boolean;
    }>) => void;
};
export declare const Toggle: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    slots?: string;
    pressed?: boolean;
    disabled?: boolean;
    surface?: ToggleSurface;
    size?: ToggleSize;
    shape?: ToggleShape;
    startIcon?: string;
    startNumber?: string;
    startTag?: string;
    endIcon?: string;
    endNumber?: string;
    endTag?: string;
    onToggleChange?: (event: CustomEvent<{
        pressed: boolean;
        previousPressed: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
