export interface SearchMountOptions {
  /** Defaults to data-expandable presence; omitted keeps the field visible. */
  expandable?: boolean;
  /** Defaults to true unless data-border=false; false removes the decorative Input border. */
  border?: boolean;
}

export interface SearchRenderOptions extends SearchMountOptions {
  /** Forwarded to Input; defaults to round and expandable always uses round. */
  shape?: "rectangle" | "round";
  size?: "14" | "16" | "18";
  /** Public Input content slots; omitted uses start-icon, empty hides all optional slots. */
  slots?: string | string[];
  label?: string;
  placeholder?: string;
  value?: string;
  /** Public Input help, connected to its accessible description. */
  description?: string;
  /** Public Input supporting message after the field: the validation message while invalid, or the confirmation while success. */
  supporting?: string;
  /** Disables both the public Input and disclosure Button. */
  disabled?: boolean;
  invalid?: boolean;
  success?: boolean;
}

/** Render an authored Search composition using public Input and Button. */
export declare function renderSearch(options?: SearchRenderOptions): string;

/** Mount one authored Search and return an idempotent disposer. */
export declare function mountSearch(
  root: Element | null | undefined,
  options?: SearchMountOptions,
): () => void;
