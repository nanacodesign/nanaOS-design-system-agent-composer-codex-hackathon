import * as React from "react";
export type WorksheetLayout = "stacked" | "columns";
export type WorksheetSize = "14" | "16" | "18";
export type WorksheetBorderRadius = "0" | "8" | "16" | "24";
export type WorksheetDividerStyle = "solid" | "dashed" | "none";
export type WorksheetRule = "rows" | "grid";
export type WorksheetProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    layout?: WorksheetLayout;
    size?: WorksheetSize;
    borderRadius?: WorksheetBorderRadius;
    dividerStyle?: WorksheetDividerStyle;
    rule?: WorksheetRule;
};
export declare const Worksheet: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    layout?: WorksheetLayout;
    size?: WorksheetSize;
    borderRadius?: WorksheetBorderRadius;
    dividerStyle?: WorksheetDividerStyle;
    rule?: WorksheetRule;
} & React.RefAttributes<HTMLElement>>;
