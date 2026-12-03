export type ConfigurationSize = "14" | "16" | "18";

export interface ConfigurationOptions {
  content?: string;
  /** Region name. Accessible only unless showLabel shows it as the title. */
  label?: string;
  /** Shows the label as the region's title, which then names the group. */
  showLabel?: boolean;
  /** Id of the shown title; a new document-unique one when omitted. */
  titleId?: string;
  size?: ConfigurationSize;
  /** Extra root attributes. A class value is appended to `configuration`. */
  attributes?: Record<string, string | boolean>;
}

/** The named Configuration region: public Field, Field Set, and control Components. */
export function renderConfiguration(options?: ConfigurationOptions): string;

/** A document-unique id for a region title. */
export function configurationTitleId(): string;

export interface ConfigurationFieldOptions {
  label?: string;
  labelHtml?: string;
  /** The value's note: the Field's description. */
  description?: string;
  /** tooltip shows the description in a Tooltip on an info Button beside the label; it stays the control's description. */
  descriptionPlacement?: "inline" | "tooltip";
  content?: string;
  attributes?: Record<string, string | boolean>;
  extraAttributes?: string;
  hideLabel?: boolean;
  labelId?: string;
  /** Field size; pass the region size. */
  size?: ConfigurationSize;
}

/** Field owns the label and help for one configured value. */
export function renderConfigurationField(options?: ConfigurationFieldOptions): string;

export interface ConfigurationBooleanOptions {
  label?: string;
  labelHtml?: string;
  /** The value's note: the Field's description. */
  description?: string;
  /** tooltip shows the description in a Tooltip on an info Button beside the label; it stays the control's description. */
  descriptionPlacement?: "inline" | "tooltip";
  checked?: boolean;
  /** Switch attributes such as data-prop or name. */
  attributes?: Record<string, string | boolean>;
  /** Field attributes such as visibility hooks. */
  fieldAttributes?: Record<string, string | boolean>;
  extraAttributes?: string;
  labelId?: string;
  size?: ConfigurationSize;
}

/** One boolean: a horizontal Field whose label names a text-free Switch at the row end. */
export function renderConfigurationBoolean(options?: ConfigurationBooleanOptions): string;

export type ConfigurationChoiceOption =
  | string
  | { value: string; label?: string; disabled?: boolean };

export interface ConfigurationChoiceOptions {
  options?: ConfigurationChoiceOption[];
  value?: string;
  /**
   * Canonical default, marked with an asterisk after its label. Follows
   * `value`; pass null for a choice without a canonical default.
   */
  defaultValue?: string | null;
  /** Control attributes such as data-prop or name. */
  attributes?: Record<string, string | boolean>;
  size?: ConfigurationSize;
}

/**
 * One exclusive choice: a grouped, filled Toggle Group for two to six values,
 * a Select for seven or more. Neither label lengths nor width decide: where
 * its Field is narrower than the rail, the Toggle Group wraps its choices onto
 * joined rows (overflow="joined"). Returns the control only; compose it in
 * renderConfigurationField. The canonical default option carries data-default
 * and an asterisk.
 */
export function renderConfigurationChoice(options?: ConfigurationChoiceOptions): string;

export interface ConfigurationFieldSetOptions {
  legend?: string;
  legendHtml?: string;
  /** The group's note: the Field Set's description. */
  description?: string;
  /** tooltip shows the description in a Tooltip on an info Button after the legend's text; it stays the group's description. */
  descriptionPlacement?: "inline" | "tooltip";
  content?: string;
  attributes?: Record<string, string | boolean>;
  extraAttributes?: string;
  layout?: "inline" | "stack";
  kind?: "section" | "question";
  hideLegend?: boolean;
  legendId?: string;
  /** Field Set size; pass the region size. */
  size?: ConfigurationSize;
}

/** Field Set owns the shared question for multiple related Configuration values. */
export function renderConfigurationFieldSet(options?: ConfigurationFieldSetOptions): string;
