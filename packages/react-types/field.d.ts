import * as React from "react";
export type FieldSize = "14" | "16" | "18";
export type FieldDescriptionPlacement = "inline" | "tooltip";
export type FieldOrientation = "vertical" | "horizontal" | "responsive";
export type FieldProps = React.HTMLAttributes<HTMLElement> & {
    size?: FieldSize;
    label?: string;
    description?: string;
    descriptionPlacement?: FieldDescriptionPlacement;
    error?: string;
    orientation?: FieldOrientation;
    invalid?: boolean;
    required?: boolean;
    disabled?: boolean;
};
export declare const Field: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    size?: FieldSize;
    label?: string;
    description?: string;
    descriptionPlacement?: FieldDescriptionPlacement;
    error?: string;
    orientation?: FieldOrientation;
    invalid?: boolean;
    required?: boolean;
    disabled?: boolean;
} & React.RefAttributes<HTMLElement>>;
