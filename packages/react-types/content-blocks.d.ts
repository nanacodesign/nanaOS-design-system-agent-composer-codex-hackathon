import * as React from "react";
export type ContentBlocksKind = "h1" | "h2" | "h3" | "h4" | "body" | "caption" | "bulleted-list" | "numbered-list" | "to-do-list" | "collapsible-list" | "illustrated-list" | "code" | "quote" | "callout" | "table" | "divider" | "image" | "video" | "gallery" | "carousel" | "card-grid" | "diagram" | "button-group" | "subscribe";
export type ContentBlocksSize = "14" | "16" | "18";
export type ContentBlocksHeadingSize = "large" | "medium" | "small";
export type ContentBlocksSplit = "1-2" | "1-1";
export type ContentBlocksDimSiblings = "50" | "30";
export type ContentBlocksProps = Omit<React.HTMLAttributes<HTMLElement>, "kind" | "size" | "text" | "markup" | "headingSize" | "split" | "dimSiblings" | "options"> & {
    kind?: ContentBlocksKind;
    size?: ContentBlocksSize;
    text?: string;
    markup?: string;
    headingSize?: ContentBlocksHeadingSize;
    split?: ContentBlocksSplit;
    dimSiblings?: ContentBlocksDimSiblings;
    options?: object;
};
export declare const ContentBlocks: React.ForwardRefExoticComponent<Omit<React.HTMLAttributes<HTMLElement>, "size" | "text" | "options" | "kind" | "split" | "markup" | "headingSize" | "dimSiblings"> & {
    kind?: ContentBlocksKind;
    size?: ContentBlocksSize;
    text?: string;
    markup?: string;
    headingSize?: ContentBlocksHeadingSize;
    split?: ContentBlocksSplit;
    dimSiblings?: ContentBlocksDimSiblings;
    options?: object;
} & React.RefAttributes<HTMLElement>>;
