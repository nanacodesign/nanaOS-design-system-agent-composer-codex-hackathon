import * as React from "react";
export type PaneTriggerSide = "start" | "end";
export type PaneTriggerSize = "32" | "48";
export type PaneTriggerShape = "rectangle" | "round";
export type PaneTriggerProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    open?: boolean;
    controls?: string;
    side?: PaneTriggerSide;
    size?: PaneTriggerSize;
    shape?: PaneTriggerShape;
    onPaneTriggerChange?: (event: CustomEvent<{
        open: boolean;
        previousOpen: boolean;
    }>) => void;
};
export declare const PaneTrigger: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    open?: boolean;
    controls?: string;
    side?: PaneTriggerSide;
    size?: PaneTriggerSize;
    shape?: PaneTriggerShape;
    onPaneTriggerChange?: (event: CustomEvent<{
        open: boolean;
        previousOpen: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
