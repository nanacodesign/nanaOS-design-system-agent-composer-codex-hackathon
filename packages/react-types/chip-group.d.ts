import * as React from "react";
export type ChipGroupAppearance = "neutral" | "brand";
export type ChipGroupSelection = "none" | "single" | "multiple";
export type ChipGroupWidth = "content" | "full";
export type ChipGroupProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: ChipGroupAppearance;
    label?: string;
    nowrap?: boolean;
    selection?: ChipGroupSelection;
    width?: ChipGroupWidth;
    onChipGroupChange?: (event: CustomEvent<{
        selection: "none" | "single" | "multiple";
        index: number;
        selected: boolean;
        selectedIndexes: number[];
        selectedValues: string[];
    }>) => void;
};
export declare const ChipGroup: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: ChipGroupAppearance;
    label?: string;
    nowrap?: boolean;
    selection?: ChipGroupSelection;
    width?: ChipGroupWidth;
    onChipGroupChange?: (event: CustomEvent<{
        selection: "none" | "single" | "multiple";
        index: number;
        selected: boolean;
        selectedIndexes: number[];
        selectedValues: string[];
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
