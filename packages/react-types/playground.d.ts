import * as React from "react";
export type PlaygroundSide = "left" | "right" | "bottom";
export type PlaygroundBorderRadius = "0" | "8" | "16" | "24";
export type PlaygroundConfigurationKind = "controls" | "radio-group" | "input-button" | "select" | "checkbox" | "control-list" | "composition-builder";
export type PlaygroundProps = Omit<React.HTMLAttributes<HTMLElement>, "side" | "borderRadius" | "configurationKind" | "label" | "panelTitle" | "panelDescription" | "panelCollapsible" | "options"> & {
    side?: PlaygroundSide;
    borderRadius?: PlaygroundBorderRadius;
    configurationKind?: PlaygroundConfigurationKind;
    label?: string;
    panelTitle?: string;
    panelDescription?: string;
    panelCollapsible?: boolean;
    options?: object;
};
export declare const Playground: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "borderRadius" | "label" | "options" | "side" | "configurationKind" | "panelTitle" | "panelDescription" | "panelCollapsible"> & {
    side?: PlaygroundSide;
    borderRadius?: PlaygroundBorderRadius;
    configurationKind?: PlaygroundConfigurationKind;
    label?: string;
    panelTitle?: string;
    panelDescription?: string;
    panelCollapsible?: boolean;
    options?: object;
} & React.RefAttributes<HTMLElement>>;
