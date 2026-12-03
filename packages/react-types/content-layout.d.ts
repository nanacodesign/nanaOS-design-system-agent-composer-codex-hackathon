import * as React from "react";
export type ContentLayoutAppearance = "neutral" | "brand";
export type ContentLayoutSize = "14" | "16" | "18";
export type ContentLayoutLane = "600" | "720" | "800" | "1000" | "1200" | "1600" | "2000" | "full";
export type ContentLayoutBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32";
export type ContentLayoutProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "size" | "lane" | "borderRadius" | "options"> & {
    appearance?: ContentLayoutAppearance;
    size?: ContentLayoutSize;
    lane?: ContentLayoutLane;
    borderRadius?: ContentLayoutBorderRadius;
    options?: object;
};
export declare const ContentLayout: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "borderRadius" | "size" | "options" | "lane"> & {
    appearance?: ContentLayoutAppearance;
    size?: ContentLayoutSize;
    lane?: ContentLayoutLane;
    borderRadius?: ContentLayoutBorderRadius;
    options?: object;
} & React.RefAttributes<HTMLElement>>;
