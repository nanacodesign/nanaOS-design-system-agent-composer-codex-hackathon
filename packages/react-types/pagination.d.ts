import * as React from "react";
export type PaginationAppearance = "neutral" | "brand";
export type PaginationKind = "numbered" | "counter";
export type PaginationProps = React.HTMLAttributes<HTMLElement> & {
    appearance?: PaginationAppearance;
    kind?: PaginationKind;
    page?: string;
    pageCount?: string;
    href?: string;
    label?: string;
    previousLabel?: string;
    nextLabel?: string;
    pageSize?: string;
    pageSizes?: string;
    total?: string;
    rangeLabel?: string;
    pageSizeLabel?: string;
    onPaginationChange?: (event: CustomEvent<{
        page: number;
        pageSize: number | null;
        previousPage: number;
        previousPageSize: number | null;
    }>) => void;
};
export declare const Pagination: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    appearance?: PaginationAppearance;
    kind?: PaginationKind;
    page?: string;
    pageCount?: string;
    href?: string;
    label?: string;
    previousLabel?: string;
    nextLabel?: string;
    pageSize?: string;
    pageSizes?: string;
    total?: string;
    rangeLabel?: string;
    pageSizeLabel?: string;
    onPaginationChange?: (event: CustomEvent<{
        page: number;
        pageSize: number | null;
        previousPage: number;
        previousPageSize: number | null;
    }>) => void;
} & React.RefAttributes<HTMLElement>>;
