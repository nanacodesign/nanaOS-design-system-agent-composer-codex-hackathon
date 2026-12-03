import * as React from "react";
export type FieldSetSize = "14" | "16" | "18";
export type FieldSetKind = "section" | "question";
export type FieldSetDescriptionPlacement = "inline" | "tooltip";
export type FieldSetGap = "20" | "24" | "32" | "40";
export type FieldSetProps = React.HTMLAttributes<HTMLElement> & {
    size?: FieldSetSize;
    kind?: FieldSetKind;
    legend?: string;
    description?: string;
    descriptionPlacement?: FieldSetDescriptionPlacement;
    disabled?: boolean;
    gap?: FieldSetGap;
};
export declare const FieldSet: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    size?: FieldSetSize;
    kind?: FieldSetKind;
    legend?: string;
    description?: string;
    descriptionPlacement?: FieldSetDescriptionPlacement;
    disabled?: boolean;
    gap?: FieldSetGap;
} & React.RefAttributes<HTMLElement>>;
