import * as React from "react";
export type LightboxPaginationKind = "numbered" | "counter";
export type LightboxProps = Omit<React.HTMLAttributes<HTMLElement>, "paginationKind" | "options"> & {
    paginationKind?: LightboxPaginationKind;
    options?: Record<string, unknown> | string;
};
export declare const Lightbox: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "options" | "paginationKind"> & {
    paginationKind?: LightboxPaginationKind;
    options?: Record<string, unknown> | string;
} & React.RefAttributes<HTMLElement>>;
