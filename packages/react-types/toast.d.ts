import * as React from "react";
export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right" | "center" | "right-center" | "left-center";
export type ToastProps = React.HTMLAttributes<HTMLElement> & {
    position?: ToastPosition;
    expand?: boolean;
    visibleToasts?: string;
    closeButton?: boolean;
    richColors?: boolean;
    duration?: string;
    name?: string;
    portal?: boolean;
    containerLabel?: string;
    hotkey?: string;
    closeLabel?: string;
};
export declare const Toast: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    position?: ToastPosition;
    expand?: boolean;
    visibleToasts?: string;
    closeButton?: boolean;
    richColors?: boolean;
    duration?: string;
    name?: string;
    portal?: boolean;
    containerLabel?: string;
    hotkey?: string;
    closeLabel?: string;
} & React.RefAttributes<HTMLElement>>;
