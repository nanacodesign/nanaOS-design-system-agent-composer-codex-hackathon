import * as React from "react";
export type PriceUnit = "major" | "minor";
export type PriceSize = "14" | "16" | "18";
export type PriceProps = React.HTMLAttributes<HTMLElement> & {
    amount?: string;
    currency?: string;
    unit?: PriceUnit;
    locale?: string;
    value?: string;
    period?: string;
    note?: string;
    size?: PriceSize;
    display?: boolean;
};
export declare const Price: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    amount?: string;
    currency?: string;
    unit?: PriceUnit;
    locale?: string;
    value?: string;
    period?: string;
    note?: string;
    size?: PriceSize;
    display?: boolean;
} & React.RefAttributes<HTMLElement>>;
