import * as React from "react";
export type EmptyAppearance = "neutral" | "brand";
export type EmptyProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: EmptyAppearance;
    heading?: string;
    description?: string;
    border?: boolean;
};
export declare const Empty: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: EmptyAppearance;
    heading?: string;
    description?: string;
    border?: boolean;
} & React.RefAttributes<HTMLElement>>;
