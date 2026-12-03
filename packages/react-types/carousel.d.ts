import * as React from "react";
export type CarouselNavigation = "pagination" | "tabs";
export type CarouselSlideView = "single" | "peek";
export type CarouselSlideSize = "fixed" | "fill";
export type CarouselProps = Omit<React.HTMLAttributes<HTMLElement>, "navigation" | "slideView" | "slideSize" | "arrows" | "options" | "label"> & {
    navigation?: CarouselNavigation;
    slideView?: CarouselSlideView;
    slideSize?: CarouselSlideSize;
    arrows?: boolean;
    options?: Record<string, unknown> | string;
    label?: string;
};
export declare const Carousel: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "label" | "navigation" | "options" | "slideView" | "slideSize" | "arrows"> & {
    navigation?: CarouselNavigation;
    slideView?: CarouselSlideView;
    slideSize?: CarouselSlideSize;
    arrows?: boolean;
    options?: Record<string, unknown> | string;
    label?: string;
} & React.RefAttributes<HTMLElement>>;
