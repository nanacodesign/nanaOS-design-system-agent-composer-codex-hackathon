import * as React from "react";
export type FormAppearance = "neutral" | "brand";
export type FormLayout = "stacked" | "paired";
export type FormGap = "32" | "40" | "48";
export type FormDividerStyle = "none" | "solid" | "dashed";
export type FormProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "layout" | "gap" | "dividerStyle" | "options"> & {
    appearance?: FormAppearance;
    layout?: FormLayout;
    gap?: FormGap;
    dividerStyle?: FormDividerStyle;
    options?: Record<string, unknown> | string;
};
export declare const Form: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "options" | "gap" | "dividerStyle" | "layout"> & {
    appearance?: FormAppearance;
    layout?: FormLayout;
    gap?: FormGap;
    dividerStyle?: FormDividerStyle;
    options?: Record<string, unknown> | string;
} & React.RefAttributes<HTMLElement>>;
