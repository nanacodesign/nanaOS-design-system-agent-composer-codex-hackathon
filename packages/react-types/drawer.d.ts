import * as React from "react";
export type DrawerSurface = "outlined" | "elevated" | "plain";
export type DrawerSide = "bottom" | "left" | "right" | "top";
export type DrawerSize = "400" | "720" | "fluid-90" | "fullscreen";
export type DrawerProps = React.HTMLAttributes<HTMLElement> & {
    surface?: DrawerSurface;
    open?: boolean;
    side?: DrawerSide;
    floating?: boolean;
    size?: DrawerSize;
    swipeHandle?: boolean;
    nonModal?: boolean;
    snapPoints?: boolean;
    snapPointValues?: string;
    snapPoint?: string;
    heading?: string;
    showHeading?: boolean;
    description?: string;
    showClose?: boolean;
    swipeToDismiss?: boolean;
    disablePointerDismissal?: boolean;
    dismissOnEscape?: boolean;
    dismissOnBack?: boolean;
    closeLabel?: string;
    onDrawerChange?: (event: CustomEvent<{
        open: boolean;
        reason: string;
    }>) => void;
    onDrawerSnapPointChange?: (event: CustomEvent<{
        snapPoint: string;
    }>) => void;
};
export declare const Drawer: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    surface?: DrawerSurface;
    open?: boolean;
    side?: DrawerSide;
    floating?: boolean;
    size?: DrawerSize;
    swipeHandle?: boolean;
    nonModal?: boolean;
    snapPoints?: boolean;
    snapPointValues?: string;
    snapPoint?: string;
    heading?: string;
    showHeading?: boolean;
    description?: string;
    showClose?: boolean;
    swipeToDismiss?: boolean;
    disablePointerDismissal?: boolean;
    dismissOnEscape?: boolean;
    dismissOnBack?: boolean;
    closeLabel?: string;
    onDrawerChange?: (event: CustomEvent<{
        open: boolean;
        reason: string;
    }>) => void;
    onDrawerSnapPointChange?: (event: CustomEvent<{
        snapPoint: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
