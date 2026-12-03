import * as React from "react";
export type BreadcrumbTruncate = "none" | "ellipsis" | "fade";
export type BreadcrumbProps = React.HTMLAttributes<HTMLElement> & {
    label?: string;
    truncate?: BreadcrumbTruncate;
    collapse?: boolean;
    underline?: boolean;
    items?: string;
    href?: string;
};
export declare const Breadcrumb: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    label?: string;
    truncate?: BreadcrumbTruncate;
    collapse?: boolean;
    underline?: boolean;
    items?: string;
    href?: string;
} & React.RefAttributes<HTMLElement>>;
