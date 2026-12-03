import * as React from "react";
export type HeaderAppearance = "neutral" | "brand";
export type HeaderSize = "14" | "16" | "18";
export type HeaderProps = Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "size" | "adaptiveContrast" | "options"> & {
    appearance?: HeaderAppearance;
    size?: HeaderSize;
    adaptiveContrast?: boolean;
    options?: object;
};
export declare const Header: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "appearance" | "size" | "options" | "adaptiveContrast"> & {
    appearance?: HeaderAppearance;
    size?: HeaderSize;
    adaptiveContrast?: boolean;
    options?: object;
} & React.RefAttributes<HTMLElement>>;
