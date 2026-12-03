import * as React from "react";
export type CalloutAppearance = "neutral" | "brand";
export type CalloutMessageTone = "note" | "success" | "warning" | "danger";
export type CalloutSurface = "outlined" | "elevated" | "filled" | "filled-hairline";
export type CalloutBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32";
export type CalloutSize = "14" | "16" | "18";
export type CalloutProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: CalloutAppearance;
    messageTone?: CalloutMessageTone;
    surface?: CalloutSurface;
    borderRadius?: CalloutBorderRadius;
    size?: CalloutSize;
    toneText?: boolean;
};
export declare const Callout: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: CalloutAppearance;
    messageTone?: CalloutMessageTone;
    surface?: CalloutSurface;
    borderRadius?: CalloutBorderRadius;
    size?: CalloutSize;
    toneText?: boolean;
} & React.RefAttributes<HTMLElement>>;
