import * as React from "react";
export type FooterAppearance = "neutral" | "brand";
export type FooterBaselineLayout = "start" | "end" | "center" | "space-between";
export type FooterProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "regions" | "baselineLayout" | "options"> & {
    appearance?: FooterAppearance;
    regions?: string;
    baselineLayout?: FooterBaselineLayout;
    options?: object;
};
export declare const Footer: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "options" | "regions" | "baselineLayout"> & {
    appearance?: FooterAppearance;
    regions?: string;
    baselineLayout?: FooterBaselineLayout;
    options?: object;
} & React.RefAttributes<HTMLElement>>;
