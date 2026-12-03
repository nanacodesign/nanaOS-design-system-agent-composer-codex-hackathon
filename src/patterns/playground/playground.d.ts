export type PlaygroundSide = "bottom" | "left" | "right";
export type PlaygroundBorderRadius = "0" | "8" | "16" | "24";
export type PlaygroundConfigurationKind =
  | "controls"
  | "radio-group"
  | "input-button"
  | "select"
  | "checkbox"
  | "control-list"
  | "composition-builder";

export interface PlaygroundOutputOptions {
  title: string;
  content: string;
  attributes?: Record<string, string | boolean>;
}

export interface PlaygroundPatternOptions {
  label?: string;
  playgroundId?: string;
  side?: PlaygroundSide;
  borderRadius?: PlaygroundBorderRadius;
  configurationKind?: PlaygroundConfigurationKind;
  /** Accessible Configuration region name; no visible heading is rendered. */
  configurationLegend?: string;
  stageContent?: string;
  stageBefore?: string;
  stageClass?: string;
  stageAttributes?: Record<string, string | boolean>;
  viewportAttributes?: Record<string, string | boolean>;
  handoff?: string;
  configuration?: string;
  outputs?: string;
  templates?: string;
  /**
   * Opt-in panel header above the Configuration Pattern region and Outputs.
   * A collapsible left or right panel is n-sidebar around a configuration Pane
   *: the title, actions, and description fill its heading,
   * heading-actions, and description regions, and its one Sidebar-rendered header
   * toggle collapses it to a toggle strip; register n-sidebar and call
   * connectPlaygroundPanels() once.
   */
  panel?: PlaygroundPanelOptions;
  /** Optional panel heading; an empty string omits it. */
  panelTitle?: string;
  /** Optional panel introduction; an empty string omits it. */
  panelDescription?: string;
  /** Compose a left or right panel as a collapsible n-sidebar; default true. */
  panelCollapsible?: boolean;
  attributes?: Record<string, string | boolean>;
}

export interface PlaygroundPanelOptions {
  /** Subject name shown as the panel title. */
  title?: string;
  description?: string;
  /** Public actions beside the title. Web Component consumers use slot="panel-actions". */
  actions?: string;
  /** False keeps a left or right panel as ordinary, always-open regions. */
  collapsible?: boolean;
  /** Heading level of the title; 2–6, default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Accessible name of the Sidebar toggle (its trigger-label); default Toggle configuration. */
  triggerLabel?: string;
}

/**
 * Connect the Playground panels under root: the header toggle each collapsible
 * side panel's n-sidebar renders carries the published hooks
 * .playground__panel-trigger and [data-playground-panel-trigger]. Returns a
 * disconnect function.
 */
export function connectPlaygroundPanels(root?: Document | Element): () => void;

/**
 * Explicit Props groups in authored order, as section Field Sets in one Field
 * Set Group. A group alone in a Playground mode (data-mode-only) reads flat in
 * that mode, so the region is never wrapped in a single section.
 */
export function renderPlaygroundPropGroups(groups?: Array<{
  title: string;
  content: string;
  /** Section visibility (data-mode-only), the data-playground-section hook and other authored DOM hooks. */
  attributes?: Record<string, string | boolean>;
  /** The section opens with a Divider: a host's props end, the content it holds begins. */
  dividerBefore?: boolean;
}>): string;

export function renderPlaygroundOutput(
  options: PlaygroundOutputOptions,
): string;

export function renderPlaygroundPattern(
  options: PlaygroundPatternOptions,
): string;
