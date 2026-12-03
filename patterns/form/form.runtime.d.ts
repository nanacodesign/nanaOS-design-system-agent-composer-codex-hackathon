export interface FormPatternSubmitDetail {
  form: HTMLFormElement;
  formData: FormData;
  submitter: HTMLElement | null;
}

/** Where a draft is kept: the shape of Web Storage. sessionStorage when omitted. */
export interface FormPatternDraftStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface FormPatternOptions {
  /**
   * Called after validation and a non-canceled form-pattern-submit event.
   * The submitted values count as saved when it returns, or when the promise
   * it returns resolves; a rejected promise leaves them unsaved.
   */
  onSubmit?: (detail: FormPatternSubmitDetail) => void | Promise<unknown>;
  /** Validation feedback; defaults to "Form is valid." and never implies persistence. */
  successMessage?: string;
  /**
   * Names the record this form edits, such as "author:42". With a key the
   * form keeps its unsaved changes as a draft and puts them back when it is
   * bound again. Passwords, card numbers and one-time codes are never kept.
   */
  draftKey?: string;
  /** Where the draft is kept. Defaults to sessionStorage: the tab, until it closes. */
  draftStore?: FormPatternDraftStore;
  /**
   * The Toast when a press beside a Drawer or Dialog, or a swipe, closes it
   * with changes kept. It goes to the page's unnamed Toast stack; the form
   * adds one when the page has none. Defaults to "Your changes aren't saved yet."
   */
  keptMessage?: string;
  /** The question before a Drawer or Dialog with changes closes. Defaults to "Discard your changes?" */
  discardQuestion?: string;
  /** The line under that question. Defaults to "The changes you made in this form will be lost." */
  discardDescription?: string;
  /** The action that keeps the sheet open. Defaults to "Keep editing". */
  keepEditingLabel?: string;
  /** The action in that question that throws the changes away. Defaults to "Discard". */
  discardLabel?: string;
}

/**
 * Bind one authored form after its custom elements hydrate. Validates controls
 * marked data-form-control after edited entry is committed and on submit.
 * Untouched and cleared blanks stay neutral before submit; reset clears that
 * interaction history. It also drives an optional authored error summary.
 * Synchronizes reset and emits form-pattern-submit. Inside a Drawer or Dialog
 * with unsaved changes, a press beside the sheet or a swipe closes it and keeps
 * the changes (a Toast says they are not saved yet, and they are in the inputs
 * when it opens again); Escape, its close button or a close action asks before
 * they are discarded.
 * No network request is made. Returns an idempotent disposer.
 */
export declare function bindFormPattern(
  form: HTMLFormElement | null | undefined,
  options?: FormPatternOptions,
): () => void;
