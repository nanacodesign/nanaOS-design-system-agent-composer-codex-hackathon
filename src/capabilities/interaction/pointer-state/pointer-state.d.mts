export type PointerState = "hover" | "active";
export declare const POINTER_STATES: readonly PointerState[];
export interface PointerStateOptions {
  /** Which pseudo-classes to derive; both by default. */
  states?: readonly PointerState[];
  /** Narrow the derived rules by selector text. */
  filter?: RegExp | ((selector: string) => boolean);
}
export interface PointerStateDerivation {
  /** The derived CSS text. */
  text: string;
  /** How many rules each state found; 0 means the loaded CSS paints nothing for it. */
  rules: Partial<Record<PointerState, number>>;
  /** Sheets that could not be read (cross-origin); while any is listed the derivation may be incomplete. */
  skipped: { href: string | null; reason: string }[];
}
export interface PointerStateStyles {
  attribute(state: PointerState): string;
  /** False when no loaded rule paints that state: report it, never a silent success. */
  supports(state: PointerState): boolean;
  rules(): Partial<Record<PointerState, number>>;
  skipped(): { href: string | null; reason: string }[];
  /** False while a sheet could not be read, so supports() may understate. */
  complete(): boolean;
  /** Rebuild the derived text after the document's stylesheets changed. */
  refresh(): void;
  release(): void;
}
/** `data-pointer-<state>` */
export declare function pointerStateAttribute(state: PointerState): string;
/** Only the branches that require a state are kept, with the pseudo-class rewritten; null when none does. */
export declare function rewritePointerSelector(selector: string, states?: readonly PointerState[]): { selector: string; states: PointerState[] } | null;
/** Derive attribute-gated copies of every loaded :hover / :active rule (cross-origin sheets are skipped). */
export declare function pointerStateStyleText(document: Document, options?: PointerStateOptions): PointerStateDerivation;
/** Install the derived rules once per document, reference counted. */
export declare function installPointerStateStyles(document: Document, options?: PointerStateOptions): PointerStateStyles;
/** Set or clear the state on an element and, for a registered host, its direct children. */
export declare function setPointerState(element: Element, state: PointerState, on?: boolean): void;
