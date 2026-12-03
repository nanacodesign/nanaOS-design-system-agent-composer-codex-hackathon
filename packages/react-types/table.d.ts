import * as React from "react";
export type TableSurface = "outlined" | "elevated" | "transparent";
export type TableStripe = "none" | "even" | "odd";
export type TableBorderRadius = "0" | "4" | "8" | "12" | "16" | "24" | "32" | "800";
export type TableDividerStyle = "solid" | "dashed" | "none";
export type TableDividers = "all" | "rows";
export type TableActionsVisibility = "visible" | "auto-hide";
export type TableWidth = "full" | "content";
export type TableSize = "14" | "16" | "18";
export type TableReorderHandle = "none" | "invisible" | "auto-hide" | "visible";
export type TableReorderStyle = "live" | "indicator";
export type TableDropDot = "start" | "both" | "none";
export type TableFold = "none" | "stack";
export type TableSortDirection = "none" | "ascending" | "descending";
export type TableProps = React.HTMLAttributes<HTMLElement> & {
    surface?: TableSurface;
    stripe?: TableStripe;
    borderRadius?: TableBorderRadius;
    dividerStyle?: TableDividerStyle;
    dividers?: TableDividers;
    actionsVisibility?: TableActionsVisibility;
    width?: TableWidth;
    size?: TableSize;
    reorderHandle?: TableReorderHandle;
    reorderStyle?: TableReorderStyle;
    dropDot?: TableDropDot;
    columnSizing?: boolean;
    fold?: TableFold;
    selectable?: boolean;
    interactive?: boolean;
    emptyLabel?: string;
    sortColumn?: string;
    sortDirection?: TableSortDirection;
    onTableSelectionChange?: (event: CustomEvent<{
        selected: string[];
    }>) => void;
    onTableSort?: (event: CustomEvent<{
        column: string;
        direction: "ascending" | "descending";
    }>) => void;
};
export declare const Table: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    surface?: TableSurface;
    stripe?: TableStripe;
    borderRadius?: TableBorderRadius;
    dividerStyle?: TableDividerStyle;
    dividers?: TableDividers;
    actionsVisibility?: TableActionsVisibility;
    width?: TableWidth;
    size?: TableSize;
    reorderHandle?: TableReorderHandle;
    reorderStyle?: TableReorderStyle;
    dropDot?: TableDropDot;
    columnSizing?: boolean;
    fold?: TableFold;
    selectable?: boolean;
    interactive?: boolean;
    emptyLabel?: string;
    sortColumn?: string;
    sortDirection?: TableSortDirection;
    onTableSelectionChange?: (event: CustomEvent<{
        selected: string[];
    }>) => void;
    onTableSort?: (event: CustomEvent<{
        column: string;
        direction: "ascending" | "descending";
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
