import * as React from "react";
export type CardGridTemplateColumns = "auto" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12";
export type CardGridAlignItems = "stretch" | "start" | "center" | "end";
export type CardGridMinTrackSize = "160" | "200" | "240" | "320";
export type CardGridAutoRows = "auto" | "1fr";
export type CardGridGap = "0" | "4" | "8" | "12" | "16" | "20" | "24" | "32" | "40";
export type CardGridColumnGap = "inherit" | "0" | "4" | "8" | "12" | "16" | "20" | "24" | "32" | "40";
export type CardGridRowGap = "inherit" | "0" | "4" | "8" | "12" | "16" | "20" | "24" | "32" | "40";
export type CardGridProps = React.HTMLAttributes<HTMLElement> & {
    gridTemplateColumns?: CardGridTemplateColumns;
    alignItems?: CardGridAlignItems;
    minTrackSize?: CardGridMinTrackSize;
    gridAutoRows?: CardGridAutoRows;
    gap?: CardGridGap;
    columnGap?: CardGridColumnGap;
    rowGap?: CardGridRowGap;
    label?: string;
};
export declare const CardGrid: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    gridTemplateColumns?: CardGridTemplateColumns;
    alignItems?: CardGridAlignItems;
    minTrackSize?: CardGridMinTrackSize;
    gridAutoRows?: CardGridAutoRows;
    gap?: CardGridGap;
    columnGap?: CardGridColumnGap;
    rowGap?: CardGridRowGap;
    label?: string;
} & React.RefAttributes<HTMLElement>>;
