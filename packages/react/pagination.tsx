"use client";

// AUTO-GENERATED from src/components/pagination/pagination.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNPagination } from "../web-components/n-pagination.js";
import { useElementHost } from "./element-host.js";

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
  onPaginationChange?: (event: CustomEvent<{ page: number; pageSize: number | null; previousPage: number; previousPageSize: number | null }>) => void;
};

export const Pagination = React.forwardRef<HTMLElement, PaginationProps>(
  ({ appearance, kind, page, pageCount, href, label, previousLabel, nextLabel, pageSize, pageSizes, total, rangeLabel, pageSizeLabel, onPaginationChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNPagination, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onPaginationChange) {
        const handler = onPaginationChange as EventListener;
        node.addEventListener("pagination-change", handler);
        cleanups.push(() => node.removeEventListener("pagination-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onPaginationChange]);
    return React.createElement("n-pagination", { ...props, ref, "defer-hydration": "", appearance, kind, page, "page-count": pageCount, href, label, "previous-label": previousLabel, "next-label": nextLabel, "page-size": pageSize, "page-sizes": pageSizes, total, "range-label": rangeLabel, "page-size-label": pageSizeLabel }, children);
  },
);

Pagination.displayName = "Pagination";
