import * as React from "react";
export type AvatarSize = "16" | "24" | "32" | "44" | "72" | "80";
export type AvatarProps = React.HTMLAttributes<HTMLElement> & {
    src?: string;
    alt?: string;
    fallback?: string;
    size?: AvatarSize;
    fallbackDelay?: string;
};
export declare const Avatar: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLElement> & {
    src?: string;
    alt?: string;
    fallback?: string;
    size?: AvatarSize;
    fallbackDelay?: string;
} & React.RefAttributes<HTMLElement>>;
