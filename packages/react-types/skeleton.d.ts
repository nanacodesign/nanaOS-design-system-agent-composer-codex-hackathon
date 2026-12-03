import * as React from "react";
export type SkeletonShape = "block" | "text" | "circle" | "media" | "inherit";
export type SkeletonExample = "none" | "avatar" | "card" | "text" | "form" | "table";
export type SkeletonProps = React.HTMLAttributes<HTMLElement> & {
    shape?: SkeletonShape;
    example?: SkeletonExample;
    animated?: boolean;
};
export declare const Skeleton: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    shape?: SkeletonShape;
    example?: SkeletonExample;
    animated?: boolean;
} & React.RefAttributes<HTMLElement>>;
