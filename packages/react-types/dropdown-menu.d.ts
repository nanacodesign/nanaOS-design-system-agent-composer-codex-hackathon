import * as React from "react";
export type DropdownMenuSurface = "outlined" | "elevated" | "transparent";
export type DropdownMenuOpenOn = "press" | "hover";
export type DropdownMenuSelection = "none" | "single";
export type DropdownMenuWidth = "content" | "190" | "220" | "324";
export type DropdownMenuColumns = "1" | "5";
export type DropdownMenuSide = "top" | "right" | "bottom" | "left";
export type DropdownMenuLayout = "popover" | "inline";
export type DropdownMenuShortcutSurface = "filled" | "transparent";
export type DropdownMenuProps = React.HTMLAttributes<HTMLElement> & {
    slots?: string;
    options?: Array<{
        value?: string;
        label: string;
        href?: string;
        startIcon?: string;
        endIcon?: string;
        shortcut?: string;
        description?: string;
        disabled?: boolean;
        destructive?: boolean;
        group?: string;
        footer?: boolean;
        separator?: boolean;
        swatch?: string;
        swatchText?: string;
        swatchEdge?: string;
    }>;
    surface?: DropdownMenuSurface;
    label?: string;
    icon?: string;
    compactIcon?: string;
    openOn?: DropdownMenuOpenOn;
    items?: string;
    selection?: DropdownMenuSelection;
    selected?: string;
    width?: DropdownMenuWidth;
    columns?: DropdownMenuColumns;
    side?: DropdownMenuSide;
    anchorRect?: {
        x: number;
        y: number;
        width?: number;
        height?: number;
    };
    layout?: DropdownMenuLayout;
    shortcutSurface?: DropdownMenuShortcutSurface;
    open?: boolean;
    disabled?: boolean;
    onDropdownMenuSelect?: (event: CustomEvent<{
        value: string;
        label: string;
    }>) => void;
    onDropdownMenuChange?: (event: CustomEvent<{
        open: boolean;
    }>) => void;
};
export declare const DropdownMenu: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    slots?: string;
    options?: Array<{
        value?: string;
        label: string;
        href?: string;
        startIcon?: string;
        endIcon?: string;
        shortcut?: string;
        description?: string;
        disabled?: boolean;
        destructive?: boolean;
        group?: string;
        footer?: boolean;
        separator?: boolean;
        swatch?: string;
        swatchText?: string;
        swatchEdge?: string;
    }>;
    surface?: DropdownMenuSurface;
    label?: string;
    icon?: string;
    compactIcon?: string;
    openOn?: DropdownMenuOpenOn;
    items?: string;
    selection?: DropdownMenuSelection;
    selected?: string;
    width?: DropdownMenuWidth;
    columns?: DropdownMenuColumns;
    side?: DropdownMenuSide;
    anchorRect?: {
        x: number;
        y: number;
        width?: number;
        height?: number;
    };
    layout?: DropdownMenuLayout;
    shortcutSurface?: DropdownMenuShortcutSurface;
    open?: boolean;
    disabled?: boolean;
    onDropdownMenuSelect?: (event: CustomEvent<{
        value: string;
        label: string;
    }>) => void;
    onDropdownMenuChange?: (event: CustomEvent<{
        open: boolean;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
