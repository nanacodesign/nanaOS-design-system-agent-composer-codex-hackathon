import * as React from "react";
export type TabsAppearance = "neutral" | "brand";
export type TabsLayout = "standalone" | "grouped";
export type TabsSurface = "filled" | "transparent";
export type TabsIndicator = "fill" | "line";
export type TabsShape = "rectangle" | "round";
export type TabsSize = "14" | "16" | "18";
export type TabsOrientation = "horizontal" | "vertical";
export type TabsProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: TabsAppearance;
    slots?: string;
    items?: string;
    active?: string;
    value?: string;
    label?: string;
    controls?: string;
    layout?: TabsLayout;
    surface?: TabsSurface;
    indicator?: TabsIndicator;
    shape?: TabsShape;
    size?: TabsSize;
    orientation?: TabsOrientation;
    icon?: string;
    counts?: string;
    onTabsChange?: (event: CustomEvent<{
        active: string;
    }>) => void;
};
export declare const Tabs: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: TabsAppearance;
    slots?: string;
    items?: string;
    active?: string;
    value?: string;
    label?: string;
    controls?: string;
    layout?: TabsLayout;
    surface?: TabsSurface;
    indicator?: TabsIndicator;
    shape?: TabsShape;
    size?: TabsSize;
    orientation?: TabsOrientation;
    icon?: string;
    counts?: string;
    onTabsChange?: (event: CustomEvent<{
        active: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
