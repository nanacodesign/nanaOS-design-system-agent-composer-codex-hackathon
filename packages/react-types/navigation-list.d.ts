import * as React from "react";
export type NavigationListAppearance = "neutral" | "brand";
export type NavigationListProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    slots?: string;
    appearance?: NavigationListAppearance;
    collapsed?: boolean;
    onNavigationListToggle?: (event: CustomEvent<{
        expanded: boolean;
        id: string;
    }>) => void;
};
export declare const NavigationList: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    slots?: string;
    appearance?: NavigationListAppearance;
    collapsed?: boolean;
    onNavigationListToggle?: (event: CustomEvent<{
        expanded: boolean;
        id: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
