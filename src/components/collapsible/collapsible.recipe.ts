import { html, type PropertyValues, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots, snapshotAuthoredChildNodes } from "../axes/content-slots";
import { syncPanelDimension } from "../../capabilities/motion/panel-dimension";

const COLLAPSIBLE_SIZES = ["14", "16", "18"] as const;
const COLLAPSIBLE_BUTTON_SURFACES = ["filled", "outlined", "transparent"] as const;
const COLLAPSIBLE_BUTTON_SHAPES = ["rectangle", "round"] as const;
const COLLAPSIBLE_EMPHASES = ["base", "dim1", "dim2", "dim3"] as const;
const COLLAPSIBLE_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "icon-only"],
  defaults: ["label", "end-icon"],
  standalone: ["icon-only"],
} as const;

export type CollapsibleSize = (typeof COLLAPSIBLE_SIZES)[number];
export type CollapsibleButtonSurface = (typeof COLLAPSIBLE_BUTTON_SURFACES)[number];
export type CollapsibleButtonShape = (typeof COLLAPSIBLE_BUTTON_SHAPES)[number];
export type CollapsibleEmphasis = (typeof COLLAPSIBLE_EMPHASES)[number];

const COLLAPSIBLE_BODY_HTML =
  '<p class="typography-body-16" data-composition-role="body" data-composition-slot="body">Keep recovery keys somewhere safe, separate from your account. They can help you get back in if sign-in fails.</p>';

const collapsibleRecipe = defineRecipe({
  name: "Collapsible",
  slug: "collapsible",
  reconciliation: {
    signals: ["collapsible", "disclosure", "expander", "show-more"],
  },
  tag: "n-collapsible",
  description: "Bare inline disclosure with a Button-backed trigger that reuses Button size, surface, shape, and content slots.",
  version: "6.0.0",
  source: "src/components/collapsible/collapsible.recipe.ts",
  previewCustomElement: true,
  summary:
    "Disclosure control for one labelled region. Its trigger reuses Button size, surface, shape, and content slots; the parent owns layout width.",
  props: [
    { name: "size", type: [...COLLAPSIBLE_SIZES], default: "16", description: "Button size for the trigger and the matching Collapsible panel text and spacing. An omitted size follows the nearest size context, else 16." },
    {
      name: "surface",
      type: [...COLLAPSIBLE_BUTTON_SURFACES],
      default: "transparent",
      description: "Button surface for the trigger. filled, outlined, and transparent are action surfaces; link is navigation-only and is not valid for a disclosure action.",
    },
    {
      name: "shape",
      type: [...COLLAPSIBLE_BUTTON_SHAPES],
      default: "rectangle",
      description: "Button shape for the trigger: rectangle or round.",
    },
    {
      name: "slots",
      type: "string",
      default: "label end-icon",
      description: "Button content slots: label with optional start-icon and end-icon, or icon-only. The fixed disclosure chevron follows the selected icon slot, preferring end-icon when both are selected. icon-only keeps the label available to assistive technology.",
    },
    { name: "label", type: "string", default: "Recovery keys", description: "Visible label and accessible name for the disclosure trigger and panel." },
    { name: "open", type: "boolean", default: false, description: "Whether the panel is open." },
    { name: "disabled", type: "boolean", default: false, description: "Disable the Button trigger." },
    {
      name: "emphasis",
      type: ["base", "dim1", "dim2", "dim3"],
      default: "base",
      description: "Foreground emphasis for panel content. The Button trigger keeps its own foreground and icon colors for the selected surface.",
    },
  ],
  contentSlots: COLLAPSIBLE_CONTENT_SLOTS,
  variants: {
    state: ["closed", "open"],
    size: ["14", "16", "18"],
    surface: [...COLLAPSIBLE_BUTTON_SURFACES],
    shape: [...COLLAPSIBLE_BUTTON_SHAPES],
    emphasis: ["base", "dim1", "dim2", "dim3"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "triggerButton",
    relations: {
      triggerButton: {
        kind: "component-size",
        resolution: "inherit",
        family: "button.size",
        progression: "strict",
        values: { "14": "14", "16": "16", "18": "18" },
        note: "The internal Button trigger reads the Collapsible's size context (its explicit size or the nearest region); no size is forwarded.",
      },
      panelTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: {
          "14": "body-14-style",
          "16": "body-16-style",
          "18": "body-18-style",
        },
      },
      panelInlinePadding: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20",
        },
        note: "Panel inline-start padding matches the Button label inset so panel text starts on the label's text edge. Leading-icon triggers use the Button mark edge; icon-only triggers set it to --spacing-0.",
      },
      panelBlockPadding: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20",
        },
      },
    },
    invariants: { activationTarget: "--target-size-32" },
    context: {
      participates: true,
      fallback: "16",
      governs: "the collapsible: the Button trigger, panel text and panel padding",
      markers: ['.collapsible[data-size="{size}"]'],
    },
  },
  defaults: {
    slots: "label end-icon",
    label: "Recovery keys",
    open: "false",
    disabled: "false",
    size: "16",
    surface: "transparent",
    shape: "rectangle",
    emphasis: "base",
  },
  previewCss: `
[data-playground-id="collapsible-playground"] .playground__preview.recipe-playground-preview {
  inline-size: var(--container-320);
  max-inline-size: var(--container-full);
}

[data-playground-id="collapsible-playground"] .collapsible-playground-frame {
  inline-size: var(--container-full);
}
  `,
  playgroundStage: {
    web: `<div class="collapsible-playground-frame"><n-collapsible slots="{{slots}}" label="{{label}}" size="{{size}}" surface="{{surface}}" shape="{{shape}}" emphasis="{{emphasis}}"{{#disabled}} disabled{{/disabled}}{{#open}} open{{/open}}>
{{#slotsStartIcon}}{{#slotsEndIcon}}<span slot="start" class="icon" aria-hidden="true">info</span>{{/slotsEndIcon}}{{/slotsStartIcon}}
${COLLAPSIBLE_BODY_HTML}
</n-collapsible></div>`,
  },
  slots: [
    {
      name: "trigger",
      description: "Optional consumer-supplied Button or native button that replaces the built-in Button trigger. A single Tooltip wrapper may contain the button. Give the button an accessible name; Collapsible synchronizes aria-expanded and aria-controls and handles activation.",
      className: "",
      element: "n-button",
    },
    {
      name: "start",
      description: "Optional presentational Button start-slot content. Interactive descendants are not allowed.",
      className: "collapsible__accessory collapsible__accessory--start",
      element: "span",
    },
    {
      name: "default",
      description: "Panel content rendered inside .collapsible__content.",
      className: "collapsible__content",
      element: "div",
    },
    {
      name: "end",
      description: "Optional presentational Button end-slot content. Interactive descendants are not allowed.",
      className: "collapsible__accessory collapsible__accessory--end",
      element: "span",
    },
  ],
  tokens: {
    "indicator-open-rotation": "270deg",
  },
  states: ["closed", "open", "hover", "active", "focus-visible", "disabled"],
  capabilities: {
    surface: { surfaceState: { source: "src/capabilities/surface/state/_index.scss", states: ["hover", "pressing", "disabled"], selection: "expanded is disclosure, not selected" } },
    interaction: {
      nativeControl: "button",
      roles: ["region"],
      keyboard: ["Enter", "Space"],
      event: "collapsible-change",
      stateSync: [
        "data-panel-open",
        "data-open",
        "data-disabled",
        "data-size",
        "data-slots",
        "data-emphasis",
        "aria-expanded",
        "aria-controls",
        "aria-labelledby",
      ],
    },
    motion: {
      enter: { hook: "panel-dimension", semantic: "panel-expand-500", dimension: "height" },
      exit: { hook: "panel-dimension", semantic: "panel-collapse-500", dimension: "height" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "The default button uses aria-labelledby to reference the visible label. A custom trigger keeps its own accessible name and receives aria-expanded from Collapsible.",
      "Trigger aria-controls points to the panel id.",
      "Panel uses role='region' and is named by the visible label or the Collapsible label in custom-trigger mode.",
      "A closed panel is hidden with visibility once it has collapsed, so the controls inside it take no focus and are not read.",
      "The fixed chevron follows the selected Button icon slot. The icon-only composition keeps the Collapsible label available to assistive technology.",
      "A custom trigger must be a focusable button-like element, directly or inside one non-interactive wrapper, and expose aria-expanded and aria-controls for the labelled region.",
      "Start and end slots are presentational only and must not contain links, buttons, inputs, or other interactive descendants.",
      "Disabled trigger uses native disabled, aria-disabled='true', and [data-disabled].",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "trigger.Enter": "Toggle the panel instantly without spatial motion.",
      "trigger.Space": "Toggle the panel instantly without spatial motion.",
    },
  },
  semantics: {
    trigger: {
      element: "button",
      requiredAttributes: ["type", "aria-expanded", "aria-controls", "aria-labelledby or aria-label"],
      activation: ["Enter", "Space"],
      disabledPattern: "disabled + aria-disabled='true'",
    },
    panel: {
      element: "div",
      requiredAttributes: ["role='region'", "aria-labelledby or aria-label", "id"],
    },
  },
  packageTypes: [
    "CollapsibleChangeDetail",
    "CollapsibleButtonSurface",
    "CollapsibleButtonShape",
    "CollapsibleSize",
    "CollapsibleEmphasis",
  ],
  constraints: [
    "slots follows Button content composition: label with optional start-icon/end-icon, or icon-only. The default is label end-icon, and a selection with neither label nor icon-only shows the default. The fixed chevron follows the selected icon slot, preferring end-icon when both are selected. icon-only keeps the Collapsible label visually hidden but available to assistive technology.",
    "Bare inline disclosure: the root carries no border, radius, or surface background — chrome comes from a wrapping surface, never from Collapsible itself.",
    "The disclosure chevron is fixed. Button slots choose its position; start and end slots provide optional presentational content.",
    "The built-in trigger is one Button action. Start and end slots are aria-hidden and must remain non-interactive so the Button never nests another control.",
    "The disclosure chevron rotates with CSS transitions.",
    "Keyboard activation is instant; pointer activation uses --panel-expand-500 / --panel-collapse-500 and existing enter / exit intents.",
    "Panel height interpolates through syncPanelDimension and --panel-height, measured from the content, so an open panel grows and gets shorter with what it holds.",
    "Size 14, 16, or 18 sets the size context for the Button trigger and coordinates panel text and spacing. An omitted size follows the nearest size context, else 16; the trigger always reads the Collapsible's context.",
    "Panel text starts on the trigger's text edge: label-first triggers share the Button label inset (--spacing-12 / 16 / 20), leading-icon triggers share the Button mark edge, and icon-only triggers sit flush with the root.",
    "The transparent surface is Button's transparent surface: the frame and padding of filled and outlined, no fill or edge at rest, and the state box on hover and press. Panel text starts on the label's edge, as it does under a filled or outlined trigger.",
    "Surface accepts filled, outlined, or transparent and shape accepts rectangle or round, matching Button. The link surface is excluded because Button reserves it for navigation and Collapsible performs an action.",
    "Button's destructive prop is not exposed because Collapsible toggles disclosure visibility and does not perform a destructive action.",
    "Button size changes trigger size and coordinates panel content typography and spacing without changing disclosure mechanics.",
    "Emphasis accepts base, dim1, dim2, or dim3 and applies to panel content, each the foreground rung of that name. Button owns trigger foreground, surface, icon color, and interaction states.",
    "Inline sizing comes from the parent layout; frame and radius remain wrapper-owned.",
    "Panel content is an unrestricted slot. The Playground and Open example use a Body 16 paragraph; consumers choose the content that fits their context.",
    "A custom trigger supplied through slot='trigger' replaces the built-in n-button. It must be a focusable Button or native button with its own accessible name, directly or inside one non-interactive wrapper such as Tooltip; Collapsible wires activation and disclosure state attributes to both.",
    "Expose boolean state through presence attributes, not is-* classes.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  events: [
    { name: "collapsible-change", detail: "{ open: boolean }", description: "Fires when the collapsible expands or collapses." },
  ],
  examples: [
    {
      id: "default",
      title: "Closed",
      group: "Collapsible",
      props: { label: "Recovery keys" },
      html: '<div class="collapsible" data-size="16" data-slots="label end-icon" data-emphasis="base"><button class="collapsible__trigger button button--transparent button--16 button--rectangle button--icon-end" type="button" id="recovery-trigger" aria-expanded="false" aria-controls="recovery-panel" aria-labelledby="recovery-label"><span class="button__icon" aria-hidden="true"></span><span class="button__label"><span class="collapsible__label" id="recovery-label">Recovery keys</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="recovery-panel" role="region" aria-labelledby="recovery-label"><div class="collapsible__content">' +
        COLLAPSIBLE_BODY_HTML +
        "</div></div></div>",
      webComponentHtml: '<n-collapsible label="Recovery keys">' +
        COLLAPSIBLE_BODY_HTML +
        "</n-collapsible>",
    },
    {
      id: "surface-outlined",
      title: "Outlined Button surface",
      group: "Collapsible Trigger",
      props: { label: "Advanced settings", surface: "outlined" },
      html: '<div class="collapsible" data-size="16" data-slots="label end-icon" data-emphasis="base"><button class="collapsible__trigger button button--outlined button--16 button--rectangle button--icon-end" type="button" aria-expanded="false" aria-controls="outlined-panel" aria-labelledby="outlined-label"><span class="button__label"><span class="collapsible__label" id="outlined-label">Advanced settings</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="outlined-panel" role="region" aria-labelledby="outlined-label"><div class="collapsible__content">Configure optional settings.</div></div></div>',
      webComponentHtml: '<n-collapsible label="Advanced settings" surface="outlined">Configure optional settings.</n-collapsible>',
    },
    {
      id: "surface-filled",
      title: "Filled Button surface",
      group: "Collapsible Trigger",
      props: { label: "Review changes", surface: "filled" },
      html: '<div class="collapsible" data-size="16" data-slots="label end-icon" data-emphasis="base"><button class="collapsible__trigger button button--filled button--16 button--rectangle button--icon-end" type="button" aria-expanded="false" aria-controls="filled-panel" aria-labelledby="filled-label"><span class="button__label"><span class="collapsible__label" id="filled-label">Review changes</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="filled-panel" role="region" aria-labelledby="filled-label"><div class="collapsible__content">Review the pending changes.</div></div></div>',
      webComponentHtml: '<n-collapsible label="Review changes" surface="filled">Review the pending changes.</n-collapsible>',
    },
    {
      id: "shape-round",
      title: "Round Button shape",
      group: "Collapsible Trigger",
      props: { label: "More details", shape: "round" },
      html: '<div class="collapsible" data-size="16" data-slots="label end-icon" data-emphasis="base"><button class="collapsible__trigger button button--transparent button--16 button--round button--icon-end" type="button" aria-expanded="false" aria-controls="round-panel" aria-labelledby="round-label"><span class="button__label"><span class="collapsible__label" id="round-label">More details</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="round-panel" role="region" aria-labelledby="round-label"><div class="collapsible__content">Read more details.</div></div></div>',
      webComponentHtml: '<n-collapsible label="More details" shape="round">Read more details.</n-collapsible>',
    },
    {
      id: "open",
      title: "Open",
      group: "Collapsible",
      props: { label: "Recovery keys", open: "true", size: "16" },
      html: '<div class="collapsible" data-open data-size="16" data-slots="label end-icon" data-emphasis="base"><button class="collapsible__trigger button button--transparent button--16 button--rectangle button--icon-end" type="button" id="recovery-open-trigger" aria-expanded="true" aria-controls="recovery-open-panel" aria-labelledby="recovery-open-label" data-panel-open><span class="button__label"><span class="collapsible__label" id="recovery-open-label">Recovery keys</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="recovery-open-panel" role="region" aria-labelledby="recovery-open-label" data-open><div class="collapsible__content">' +
        COLLAPSIBLE_BODY_HTML +
        "</div></div></div>",
      webComponentHtml: '<n-collapsible label="Recovery keys" open size="16">' +
        COLLAPSIBLE_BODY_HTML +
        "</n-collapsible>",
    },
    {
      id: "size-18",
      title: "Large label",
      group: "Collapsible Trigger",
      props: { label: "Long-form settings", size: "18" },
      html: '<div class="collapsible" data-size="18" data-slots="label end-icon" data-emphasis="base"><button class="collapsible__trigger button button--transparent button--18 button--rectangle button--icon-end" type="button" id="size-trigger" aria-expanded="false" aria-controls="size-panel" aria-labelledby="size-label"><span class="button__label"><span class="collapsible__label" id="size-label">Long-form settings</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="size-panel" role="region" aria-labelledby="size-label"><div class="collapsible__content">Use the larger label size when the disclosure is a primary step in the reading flow.</div></div></div>',
      webComponentHtml: '<n-collapsible label="Long-form settings" size="18">Use the larger label size when the disclosure is a primary step in the reading flow.</n-collapsible>',
    },
    {
      id: "emphasis-dim1",
      title: "Dim emphasis",
      group: "Emphasis",
      props: { label: "Secondary settings", emphasis: "dim1" },
      html: '<div class="collapsible" data-emphasis="dim1" data-size="16" data-slots="label end-icon"><button class="collapsible__trigger button button--transparent button--16 button--rectangle button--icon-end" type="button" id="emphasis-trigger" aria-expanded="false" aria-controls="emphasis-panel" aria-labelledby="emphasis-label"><span class="button__label"><span class="collapsible__label" id="emphasis-label">Secondary settings</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="emphasis-panel" role="region" aria-labelledby="emphasis-label"><div class="collapsible__content">Use dim emphasis for supporting disclosures that should recede behind the main content.</div></div></div>',
      webComponentHtml: '<n-collapsible label="Secondary settings" emphasis="dim1">Use dim emphasis for supporting disclosures that should recede behind the main content.</n-collapsible>',
    },
    {
      id: "slots-start-icon",
      title: "Leading icon slot",
      group: "Collapsible Trigger",
      props: { label: "Advanced options", slots: "label start-icon" },
      html: '<div class="collapsible" data-size="16" data-slots="label start-icon" data-emphasis="base"><button class="collapsible__trigger button button--transparent button--16 button--rectangle button--icon-start" type="button" aria-expanded="false" aria-controls="leading-panel" aria-labelledby="leading-label"><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span><span class="button__label"><span class="collapsible__label" id="leading-label">Advanced options</span></span></button><div class="collapsible__panel" id="leading-panel" role="region" aria-labelledby="leading-label"><div class="collapsible__content">Optional configuration appears here.</div></div></div>',
      webComponentHtml: '<n-collapsible label="Advanced options" slots="label start-icon">Optional configuration appears here.</n-collapsible>',
    },
    {
      id: "slots-icon-only",
      title: "Icon-only trigger",
      group: "Collapsible Trigger",
      props: { label: "Release notes", slots: "icon-only" },
      html: '<div class="collapsible" data-size="16" data-slots="icon-only" data-emphasis="base"><button class="collapsible__trigger button button--transparent button--16 button--rectangle button--icon-only" type="button" id="release-trigger" aria-expanded="false" aria-controls="release-panel" aria-labelledby="release-label"><span class="button__label button__label--visually-hidden"><span class="collapsible__label" id="release-label">Release notes</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="release-panel" role="region" aria-labelledby="release-label"><div class="collapsible__content">The chevron is the only visible trigger content; the Collapsible label remains available to assistive technology.</div></div></div>',
      webComponentHtml: '<n-collapsible label="Release notes" slots="icon-only">The chevron is the only visible trigger content; the Collapsible label remains available to assistive technology.</n-collapsible>',
    },
    {
      id: "slots-accessories",
      title: "Start and end content",
      group: "Slots",
      props: { slots: "label start-icon end-icon", label: "Security notice", surface: "filled" },
      html: '<div class="collapsible" data-size="16" data-slots="label start-icon end-icon" data-emphasis="base"><button class="collapsible__trigger button button--filled button--16 button--rectangle button--icon-both" type="button" id="security-trigger" aria-expanded="false" aria-controls="security-panel" aria-labelledby="security-label"><span class="button__icon" aria-hidden="true"><span class="collapsible__accessory collapsible__accessory--start"><span class="icon">info</span></span></span><span class="button__label"><span class="collapsible__label" id="security-label">Security notice</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="security-panel" role="region" aria-labelledby="security-label"><div class="collapsible__content">Review recovery and verification requirements.</div></div></div>',
      webComponentHtml: '<n-collapsible slots="label start-icon end-icon" label="Security notice" surface="filled"><span slot="start" class="icon" aria-hidden="true">info</span>Review recovery and verification requirements.</n-collapsible>',
    },
    {
      id: "disabled",
      title: "Disabled",
      group: "States",
      props: { label: "Locked section", disabled: "true" },
      html: '<div class="collapsible" data-disabled data-size="16" data-slots="label end-icon" data-emphasis="base"><button class="collapsible__trigger button button--transparent button--16 button--rectangle button--icon-end" type="button" id="locked-trigger" aria-expanded="false" aria-controls="locked-panel" aria-labelledby="locked-label" aria-disabled="true" disabled><span class="button__label"><span class="collapsible__label" id="locked-label">Locked section</span></span><span class="button__icon" aria-hidden="true"><span class="icon collapsible__indicator">chevron_right</span></span></button><div class="collapsible__panel" id="locked-panel" role="region" aria-labelledby="locked-label"><div class="collapsible__content">This panel is unavailable.</div></div></div>',
      webComponentHtml: '<n-collapsible label="Locked section" disabled>This panel is unavailable.</n-collapsible>',
    },
  ],
});

export type CollapsibleChangeDetail = {
  open: boolean;
};

let collapsibleIdCounter = 0;

export class NCollapsible extends NanaosElement {
  static readonly tag = "n-collapsible";

  @property({ reflect: true }) slots = "label end-icon";

  @property() label = "Recovery keys";
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: CollapsibleSize;
  @property({ reflect: true }) surface: CollapsibleButtonSurface = "transparent";
  @property({ reflect: true }) shape: CollapsibleButtonShape = "rectangle";
  @property({ reflect: true }) emphasis: CollapsibleEmphasis = "base";

  private instanceId = `n-collapsible-${++collapsibleIdCounter}`;
  private keyboardResetFrame: number | null = null;
  private customTrigger: HTMLElement | null = null;
  private panelContentObserver: ResizeObserver | null = null;
  private observedPanelContent: HTMLElement | null = null;
  private authoredContent: Node[] = [];
  private loaded = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.authoredContent = snapshotAuthoredChildNodes(this.host);
    if (this.hasUpdated && changed.has("open")) this.onOpenChange();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.loaded = true;
    this.captureCustomTrigger();
    this.observePanelContent();
    this.syncPanel();
  }

  // An ancestor can move a loaded Collapsible without re-rendering it (slot
  // relocation in n-sidebar, for example), so reconnecting re-wires what
  // disconnectedCallback released.
  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.loaded) return;
    this.captureCustomTrigger();
    this.observePanelContent();
  }

  protected override updated(changed: PropertyValues<this>): void {
    const rerender = this.rendered;
    super.updated(changed);
    if (!rerender) return;
    this.captureCustomTrigger();
    this.observePanelContent();
    this.syncPanel();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.customTrigger?.removeEventListener("click", this.handleCustomTriggerClick);
    this.customTrigger = null;
    this.panelContentObserver?.disconnect();
    this.panelContentObserver = null;
    this.observedPanelContent = null;
    if (this.keyboardResetFrame !== null) cancelAnimationFrame(this.keyboardResetFrame);
  }

  onOpenChange(): void {
    this.syncCustomTrigger();
    this.syncPanel();
  }

  // The Collapsible's own trigger: authored as a child of the host, and a child
  // of the root once it renders. A slot="trigger" deeper in the content belongs
  // to a component the panel holds (a Tooltip, a Popover), never to this one.
  private ownTrigger(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(':scope > [slot="trigger"], :scope > .collapsible > [slot="trigger"]');
  }

  private captureCustomTrigger(): void {
    const trigger = this.ownTrigger();
    if (!trigger) {
      this.customTrigger?.removeEventListener("click", this.handleCustomTriggerClick);
      this.customTrigger = null;
      return;
    }
    if (this.customTrigger !== trigger) {
      this.customTrigger?.removeEventListener("click", this.handleCustomTriggerClick);
      this.customTrigger = trigger;
      trigger.addEventListener("click", this.handleCustomTriggerClick);
    }
    this.syncCustomTrigger();
  }

  private customTriggerTargets(): HTMLElement[] {
    const trigger = this.customTrigger;
    if (!trigger) return [];
    const button = trigger.matches("button, n-button")
      ? trigger
      : trigger.querySelector<HTMLElement>("button, n-button");
    return button && button !== trigger ? [trigger, button] : [trigger];
  }

  private syncCustomTrigger(): void {
    const panelId = `${this.instanceId}-panel`;
    for (const trigger of this.customTriggerTargets()) {
      trigger.setAttribute("aria-expanded", String(this.open));
      trigger.setAttribute("aria-controls", panelId);
    }
  }

  private handleCustomTriggerClick = (): void => {
    const trigger = this.customTrigger;
    const button = trigger?.matches("button, n-button")
      ? trigger
      : trigger?.querySelector<HTMLElement>("button, n-button");
    if (trigger?.matches(":disabled, [aria-disabled='true']") || button?.matches(":disabled, [aria-disabled='true']")) return;
    this.toggleOpen();
  };

  /** A blank or omitted selection, or one with neither label nor icon-only, shows the defaults. */
  private normalizedButtonSlots(): string[] {
    const slots = resolveContentSlots(this.slots, COLLAPSIBLE_CONTENT_SLOTS);
    if (!slots || !(slots.includes("label") || slots.includes("icon-only"))) return [...COLLAPSIBLE_CONTENT_SLOTS.defaults];
    return slots;
  }

  private normalizedSize(): CollapsibleSize | undefined {
    if (this.size == null) return undefined;
    return COLLAPSIBLE_SIZES.includes(this.size) ? this.size : "16";
  }

  private normalizedSurface(): CollapsibleButtonSurface {
    return COLLAPSIBLE_BUTTON_SURFACES.includes(this.surface) ? this.surface : "transparent";
  }

  private normalizedShape(): CollapsibleButtonShape {
    return COLLAPSIBLE_BUTTON_SHAPES.includes(this.shape) ? this.shape : "rectangle";
  }

  private normalizedEmphasis(): CollapsibleEmphasis {
    return COLLAPSIBLE_EMPHASES.includes(this.emphasis) ? this.emphasis : "base";
  }

  private hasSlottedAccessory(position: "start" | "end"): boolean {
    const children = new Set([...this.authoredContent, ...Array.from(this.host.childNodes)]);
    return Array.from(children).some((element) =>
      element.nodeType === 1
      && this.host.contains(element)
      && (element as Element).getAttribute("slot") === position
      && !(element as HTMLElement).hidden,
    );
  }

  private renderAccessory(position: "start" | "end"): TemplateResult | null {
    if (!this.hasSlottedAccessory(position)) return null;
    return html`<span class="collapsible__accessory collapsible__accessory--${position}" slot=${position} aria-hidden="true">${this.slotted(position)}</span>`;
  }

  private renderIndicator(slot: "start" | "end" | "icon-only"): TemplateResult {
    return html`<span class="icon collapsible__indicator" slot=${slot} aria-hidden="true">chevron_right</span>`;
  }

  // The panel holds a fixed height while it is open, so its own scrollHeight
  // never reads less than that height: measured there, a panel grows with its
  // content and never gets shorter again. The content's own box is the size.
  private syncPanel(): void {
    const panel = this.host.querySelector<HTMLElement>(".collapsible__panel");
    const content = panel?.querySelector<HTMLElement>(":scope > .collapsible__content");
    if (panel) syncPanelDimension(panel, "height", content ?? undefined);
  }

  private observePanelContent(): void {
    const content = this.host.querySelector<HTMLElement>(".collapsible__content");
    if (content === this.observedPanelContent) return;

    this.panelContentObserver?.disconnect();
    this.panelContentObserver = null;
    this.observedPanelContent = content;
    if (!content || typeof ResizeObserver === "undefined") return;

    this.panelContentObserver = new ResizeObserver(() => {
      if (this.open) this.syncPanel();
    });
    this.panelContentObserver.observe(content);
  }

  private markKeyboardActivation = (event: KeyboardEvent): void => {
    if (event.key === "Enter" || event.key === " ") {
      this.host.setAttribute("data-keyboard-activation", "");
    }
  };

  private toggleOpen = (): void => {
    if (this.disabled) return;
    this.open = !this.open;
    this.emit<CollapsibleChangeDetail>("collapsible-change", { open: this.open });

    if (this.host.hasAttribute("data-keyboard-activation")) {
      if (this.keyboardResetFrame !== null) cancelAnimationFrame(this.keyboardResetFrame);
      this.keyboardResetFrame = requestAnimationFrame(() => {
        this.host.removeAttribute("data-keyboard-activation");
        this.keyboardResetFrame = null;
      });
    }
  };

  render() {
    const slots = this.normalizedButtonSlots();
    const size = this.normalizedSize();
    const surface = this.normalizedSurface();
    const shape = this.normalizedShape();
    const emphasis = this.normalizedEmphasis();
    const indicatorSlot = slots.includes("icon-only")
      ? "icon-only"
      : slots.includes("end-icon")
        ? "end"
        : "start";
    const labelId = `${this.instanceId}-label`;
    const panelId = `${this.instanceId}-panel`;
    const hasCustomTrigger = Boolean(this.ownTrigger());
    const open = ifDefined(this.open ? "" : undefined);
    const disabled = ifDefined(this.disabled ? "" : undefined);

    const indicator = this.renderIndicator(indicatorSlot);
    const start = this.renderAccessory("start");
    const end = this.renderAccessory("end");
    const label = html`<span class="collapsible__label" id=${labelId}>${this.label}</span>`;
    const panel = html`<div class="collapsible__panel" id=${panelId} role="region" aria-label=${ifDefined(hasCustomTrigger ? this.label : undefined)} aria-labelledby=${ifDefined(hasCustomTrigger ? undefined : labelId)} data-open=${open}><div class="collapsible__content">${this.slotted()}</div></div>`;

    const triggerContent: TemplateResult[] = [];
    if (start) triggerContent.push(start);
    if (indicatorSlot === "start") triggerContent.push(indicator);
    triggerContent.push(label);
    if (end) triggerContent.push(end);
    if (indicatorSlot !== "start") triggerContent.push(indicator);
    const trigger = hasCustomTrigger
      ? this.slotted("trigger")
      : html`<n-button class="collapsible__trigger" surface=${surface} shape=${shape} slots=${slots.join(" ")} type="button" aria-expanded=${String(this.open)} aria-controls=${panelId} aria-labelledby=${labelId} aria-disabled=${ifDefined(this.disabled ? "true" : undefined)} ?disabled=${this.disabled} @click=${this.toggleOpen} @keydown=${this.markKeyboardActivation} data-panel-open=${open} data-disabled=${disabled}>${triggerContent}</n-button>`;
    return html`<div class="collapsible" data-size=${ifDefined(size)} data-emphasis=${emphasis} data-slots=${slots.join(" ")} data-custom-trigger=${ifDefined(hasCustomTrigger ? "" : undefined)} data-open=${open} data-disabled=${disabled}>${trigger}${panel}</div>`;
  }
}
