/** Idempotently register the shared document-level reorder behavior. */
export declare function initReorderHandleBehavior(): void;
/** The row name used for move commands and announcements. */
export declare function reorderHandleItemLabel(item: Element): string;
/** Update positional accessibility metadata for mounted reorder rows. */
export declare function refreshReorderHandlePositions(): void;
/**
 * Move a row of a root whose rows move one slot earlier (a negative delta) or
 * later, as the arrow keys do: the same slide, announcement and
 * reorder-change. False when the row cannot move that way.
 */
export declare function moveReorderHandleItem(item: Element, delta: number): boolean;
export declare function autoInitReorderHandleBehavior(): void;
