import * as React from "react";
export type AccordionAppearance = "neutral" | "brand";
export type AccordionOpenMode = "single" | "multiple";
export type AccordionBorderRadius = "0" | "4" | "8" | "16" | "32";
export type AccordionSize = "14" | "16" | "18";
export type AccordionProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: AccordionAppearance;
    items?: string;
    open?: string;
    openMode?: AccordionOpenMode;
    disabled?: boolean;
    loopFocus?: boolean;
    disabledItems?: string;
    border?: boolean;
    borderRadius?: AccordionBorderRadius;
    card?: boolean;
    heading?: string;
    description?: string;
    size?: AccordionSize;
    onAccordionChange?: (event: CustomEvent<{
        open: string[];
    }>) => void;
};
export declare const Accordion: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: AccordionAppearance;
    items?: string;
    open?: string;
    openMode?: AccordionOpenMode;
    disabled?: boolean;
    loopFocus?: boolean;
    disabledItems?: string;
    border?: boolean;
    borderRadius?: AccordionBorderRadius;
    card?: boolean;
    heading?: string;
    description?: string;
    size?: AccordionSize;
    onAccordionChange?: (event: CustomEvent<{
        open: string[];
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
