import * as React from "react";
export type ChipAppearance = "neutral" | "brand";
export type ChipSize = "14" | "16" | "18";
export type ChipTrailing = "none" | "remove" | "menu";
export type ChipProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: ChipAppearance;
    slots?: string;
    size?: ChipSize;
    label?: string;
    icon?: string;
    endIcon?: string;
    selectable?: boolean;
    selected?: boolean;
    elevated?: boolean;
    trailing?: ChipTrailing;
    bodyInert?: boolean;
    trailingLabel?: string;
    disabled?: boolean;
    softDisabled?: boolean;
    alwaysFocusable?: boolean;
    dragged?: boolean;
    href?: string;
    target?: string;
    onChipChange?: (event: CustomEvent<{
        selected: boolean;
    }>) => void;
    onChipRemove?: (event: CustomEvent<{
        label: string;
    }>) => void;
    onChipMenu?: (event: CustomEvent<{
        label: string;
    }>) => void;
};
export declare const Chip: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: ChipAppearance;
    slots?: string;
    size?: ChipSize;
    label?: string;
    icon?: string;
    endIcon?: string;
    selectable?: boolean;
    selected?: boolean;
    elevated?: boolean;
    trailing?: ChipTrailing;
    bodyInert?: boolean;
    trailingLabel?: string;
    disabled?: boolean;
    softDisabled?: boolean;
    alwaysFocusable?: boolean;
    dragged?: boolean;
    href?: string;
    target?: string;
    onChipChange?: (event: CustomEvent<{
        selected: boolean;
    }>) => void;
    onChipRemove?: (event: CustomEvent<{
        label: string;
    }>) => void;
    onChipMenu?: (event: CustomEvent<{
        label: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
