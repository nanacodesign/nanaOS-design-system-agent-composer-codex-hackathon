import * as React from "react";
export type ComboboxSize = "14" | "16" | "18";
export type ComboboxSurface = "outlined" | "elevated" | "transparent";
export type ComboboxFilter = "contains" | "none";
export type ComboboxProps = React.HTMLAttributes<HTMLElement> & {
    size?: ComboboxSize;
    slots?: string;
    surface?: ComboboxSurface;
    label?: string;
    description?: string;
    items?: string;
    options?: Array<{
        label: string;
        value?: string;
    }>;
    selectedOptions?: Array<{
        label: string;
        value?: string;
    }>;
    filter?: ComboboxFilter;
    loading?: boolean;
    loadingText?: string;
    placeholder?: string;
    icon?: string;
    value?: string;
    defaultValue?: string;
    emptyText?: string;
    createLabel?: string;
    createQueryLabel?: string;
    open?: boolean;
    multiSelect?: boolean;
    autoHighlight?: boolean;
    allowCustomValue?: boolean;
    invalid?: boolean;
    disabled?: boolean;
    onComboboxChange?: (event: CustomEvent<{
        value: string;
        label: string;
        values: string[];
        labels: string[];
    }>) => void;
    onComboboxCreate?: (event: CustomEvent<{
        query: string;
    }>) => void;
    onComboboxQueryChange?: (event: CustomEvent<{
        query: string;
    }>) => void;
};
export declare const Combobox: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    size?: ComboboxSize;
    slots?: string;
    surface?: ComboboxSurface;
    label?: string;
    description?: string;
    items?: string;
    options?: Array<{
        label: string;
        value?: string;
    }>;
    selectedOptions?: Array<{
        label: string;
        value?: string;
    }>;
    filter?: ComboboxFilter;
    loading?: boolean;
    loadingText?: string;
    placeholder?: string;
    icon?: string;
    value?: string;
    defaultValue?: string;
    emptyText?: string;
    createLabel?: string;
    createQueryLabel?: string;
    open?: boolean;
    multiSelect?: boolean;
    autoHighlight?: boolean;
    allowCustomValue?: boolean;
    invalid?: boolean;
    disabled?: boolean;
    onComboboxChange?: (event: CustomEvent<{
        value: string;
        label: string;
        values: string[];
        labels: string[];
    }>) => void;
    onComboboxCreate?: (event: CustomEvent<{
        query: string;
    }>) => void;
    onComboboxQueryChange?: (event: CustomEvent<{
        query: string;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
