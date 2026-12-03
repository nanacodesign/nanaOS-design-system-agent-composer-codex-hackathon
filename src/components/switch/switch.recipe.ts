import { html, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { snapshotAuthoredChildNodes } from "../axes/content-slots";
import { resolveTextCompositionSize } from "../../capabilities/text-composition-size.mjs";
import { OwnedAriaReferences, contentText, type AriaReferenceMap } from "../../capabilities/interaction/owned-aria-references";

const SWITCH_SIZES = ["14", "16", "18"] as const;

export type SwitchSize = (typeof SWITCH_SIZES)[number];

const SWITCH_CONTROL_POSITIONS = ["end", "start"] as const;

export type SwitchControlPosition = (typeof SWITCH_CONTROL_POSITIONS)[number];

export type SwitchChangeDetail = {
  checked: boolean;
  previousChecked: boolean;
};

const SWITCH_SINGLE_CONTENT_SIZE = {
  address: "g12/body:16/body:16:dim3",
  gap: { "14": "10", "16": "12", "18": "14" },
  baseSize: "16",
  anchor: "body",
} as const;

const SWITCH_SINGLE_DESCRIPTION_EXAMPLE = `<label class="switch-field" data-checked><button class="switch" type="button" role="switch" aria-checked="true" aria-labelledby="switch-share-label" aria-describedby="switch-share-description" data-checked data-size="16"><span class="switch__track" aria-hidden="true" data-checked><span class="switch__thumb" data-checked></span></span></button><span class="switch-content typography-composition" data-gap="12" data-composition-id="g12/body:16/body:16:dim3"><span class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap="12" data-composition-wrap-gap="12"><span class="switch-label typography-body-16" id="switch-share-label" data-composition-role="body" data-composition-slot="composition-item-1" data-composition-foreground="default">Share across devices</span></span><span class="typography-composition__line" data-composition-line="1" data-composition-gap-before="12" data-composition-inline-gap="12" data-composition-wrap-gap="12"><span class="switch-description typography-body-16" id="switch-share-description" data-composition-role="body" data-composition-slot="composition-item-2" data-composition-foreground="dim3">Focus is shared across devices, and turns off when you leave the app.</span></span></span></label>`;
const SWITCH_GROUP_EXAMPLE_HTML = `<fieldset class="field-set typography-composition" data-size="16" data-field-set-gap="32" data-gap="14" data-composition-id="g14/title:18/body:16:dim3" data-has-description aria-describedby="switch-group-description"><legend class="field-legend typography-title-18" data-composition-role="title" data-composition-slot="title" data-composition-foreground="default">Notification preferences</legend><p class="field-description typography-body-16" id="switch-group-description" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">Choose which notifications you want to receive.</p><div class="field-set__content" data-gap="32"><label class="switch-field" data-checked><button class="switch" type="button" role="switch" aria-checked="true" aria-labelledby="switch-group-product-label" aria-describedby="switch-group-product-description" data-checked data-size="16"><span class="switch__track" aria-hidden="true" data-checked><span class="switch__thumb" data-checked></span></span></button><span class="switch-content typography-composition" data-gap="12" data-composition-id="g12/body:16/body:16:dim3"><span class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap="12" data-composition-wrap-gap="12"><span class="switch-label typography-body-16" id="switch-group-product-label" data-composition-role="body" data-composition-slot="composition-item-1" data-composition-foreground="default">Product updates</span></span><span class="typography-composition__line" data-composition-line="1" data-composition-gap-before="12" data-composition-inline-gap="12" data-composition-wrap-gap="12"><span class="switch-description typography-body-16" id="switch-group-product-description" data-composition-role="body" data-composition-slot="composition-item-2" data-composition-foreground="dim3">News about new features and improvements.</span></span></span></label><label class="switch-field" data-checked><button class="switch" type="button" role="switch" aria-checked="true" aria-labelledby="switch-group-security-label" aria-describedby="switch-group-security-description" data-checked data-size="16"><span class="switch__track" aria-hidden="true" data-checked><span class="switch__thumb" data-checked></span></span></button><span class="switch-content typography-composition" data-gap="12" data-composition-id="g12/body:16/body:16:dim3"><span class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap="12" data-composition-wrap-gap="12"><span class="switch-label typography-body-16" id="switch-group-security-label" data-composition-role="body" data-composition-slot="composition-item-1" data-composition-foreground="default">Security alerts</span></span><span class="typography-composition__line" data-composition-line="1" data-composition-gap-before="12" data-composition-inline-gap="12" data-composition-wrap-gap="12"><span class="switch-description typography-body-16" id="switch-group-security-description" data-composition-role="body" data-composition-slot="composition-item-2" data-composition-foreground="dim3">Sign-in and account security notices.</span></span></span></label><label class="switch-field" data-unchecked><button class="switch" type="button" role="switch" aria-checked="false" aria-labelledby="switch-group-weekly-label" aria-describedby="switch-group-weekly-description" data-unchecked data-size="16"><span class="switch__track" aria-hidden="true" data-unchecked><span class="switch__thumb" data-unchecked></span></span></button><span class="switch-content typography-composition" data-gap="12" data-composition-id="g12/body:16/body:16:dim3"><span class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap="12" data-composition-wrap-gap="12"><span class="switch-label typography-body-16" id="switch-group-weekly-label" data-composition-role="body" data-composition-slot="composition-item-1" data-composition-foreground="default">Weekly digest</span></span><span class="typography-composition__line" data-composition-line="1" data-composition-gap-before="12" data-composition-inline-gap="12" data-composition-wrap-gap="12"><span class="switch-description typography-body-16" id="switch-group-weekly-description" data-composition-role="body" data-composition-slot="composition-item-2" data-composition-foreground="dim3">A summary arrives every Monday.</span></span></span></label></div></fieldset>`;

const switchRecipe = defineRecipe({
  name: "Switch",
  slug: "switch",
  reconciliation: {
    signals: ["switch", "toggle-switch", "on-off"],
  },
  tag: "n-switch",
  description: "A control that indicates whether a setting is on or off.",
  version: "4.0.0",
  source: "src/components/switch/switch.recipe.ts",
  summary:
    "Binary control with a pill track, thumb, and explicit checked state.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System selection; brand uses Brand action colors for the checked track. The thumb, focus, and disabled paint remain System-owned." },
    { name: "label", type: "string", default: "Notifications", description: "Visible option label beside the switch: the name of the setting. It keeps --foreground-default and the same words in both states; checked state is conveyed by aria-checked. One switch needs no separate question; a shared question above related switches belongs to the Field Set legend." },
    { name: "description", type: "string", default: "", description: "Optional option description below the option label. Connected as the accessible description, never the accessible name. Blank or whitespace-only values render nothing." },
    { name: "checked", type: "boolean", default: false, description: "Current checked state." },
    { name: "disabled", type: "boolean", default: false, description: "Disable user interaction." },
    { name: "readOnly", type: "boolean", default: false, description: "Prevent user changes while keeping the current value readable." },
    { name: "required", type: "boolean", default: false, description: "Marks the switch as required for form semantics." },
    { name: "name", type: "string", default: "", description: "Optional form field name for hidden input submission." },
    { name: "value", type: "string", default: "on", description: "Submitted value when checked and name is present." },
    { name: "uncheckedValue", type: "string", default: "", description: "Optional submitted value when unchecked." },
    { name: "form", type: "string", default: "", description: "Optional owner form id for the hidden input." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Visual size of the track and the option text. An omitted size follows the nearest size context, else 16." },
    { name: "controlPosition", type: ["end", "start"], default: "end", description: "Which side of the option text the switch takes. end, the default, is the settings row: the text at inline-start and the switch in the trailing column, with the row width between them. start puts the switch first, the way a Checkbox leads its label, and the text right after it at the same column gap, for a switch that stands beside the thing it changes, where the row is wide and the end would leave the switch far from its label. Both mirror in RTL, and the markup order (switch, then text) never changes." },
  ],
  sizeRelations: { axis: "size", anchor: "labelTypography", compositions: { singleContent: SWITCH_SINGLE_CONTENT_SIZE }, relations: { labelTypography: { kind: "typography-style", family: "body", progression: "strict", values: { "14": "body-14-style", "16": "body-16-style", "18": "body-18-style" } }, descriptionTypography: { kind: "typography-style", family: "body", progression: "strict", values: { "14": "body-14-style", "16": "body-16-style", "18": "body-18-style" } }, contentGap: { kind: "semantic-token", family: "spacing", progression: "strict", values: { "14": "--spacing-10", "16": "--spacing-12", "18": "--spacing-14" }, note: "Inline spacing between the switch track and the option text, in both control positions. It equals the singleContent label-to-description gap, so the text sits as far from the track as the description sits from the label; vertical label-to-description spacing belongs to compositions.singleContent." } }, invariants: { activationTarget: "--target-size-32" }, context: { participates: true, fallback: "16", governs: "the switch: track, thumb, option label and description, and their gaps", markers: ['.switch[data-size="{size}"]'] } },
  previewCss: `
[data-playground-id="switch-playground"] .playground__preview.recipe-playground-preview {
  inline-size: var(--container-400);
  max-inline-size: 100%;
  margin-block: var(--spacing-32);
}
  `,
  variants: {
    appearance: ["neutral", "brand"],
    state: ["unchecked", "checked"],
    size: ["14", "16", "18"],
    controlPosition: ["end", "start"],
  },
  defaults: {
    appearance: "neutral",
    label: "Notifications",
    description: "",
    checked: "false",
    disabled: "false",
    readOnly: "false",
    required: "false",
    name: "",
    value: "on",
    uncheckedValue: "",
    form: "",
    size: "16",
    controlPosition: "end",
  },
  playgroundModes: [
    { value: "single", label: "Single" },
    { value: "group", label: "Group" },
  ],
  playgroundStage: {
    web: `{{#modeSingle}}<n-switch appearance="{{appearance}}" control-position="{{controlPosition}}" label="Notifications"{{#descriptionEnabled}} description="A summary arrives every Monday."{{/descriptionEnabled}} size="{{size}}"></n-switch>{{/modeSingle}}{{#modeGroup}}<n-field-set legend="Notification preferences" size="{{size}}">
  <n-switch appearance="{{appearance}}" control-position="{{controlPosition}}" size="{{size}}" label="Product updates" checked{{#descriptionEnabled}} description="News about new features and improvements."{{/descriptionEnabled}}></n-switch>
  <n-switch appearance="{{appearance}}" control-position="{{controlPosition}}" size="{{size}}" label="Security alerts" checked{{#descriptionEnabled}} description="Sign-in and account security notices."{{/descriptionEnabled}}></n-switch>
  <n-switch appearance="{{appearance}}" control-position="{{controlPosition}}" size="{{size}}" label="Weekly digest"{{#descriptionEnabled}} description="A summary arrives every Monday."{{/descriptionEnabled}}></n-switch>
</n-field-set>{{/modeGroup}}`,
  },
  slots: [
    {
      name: "default",
      description: "Optional replacement label content.",
      className: "switch-label",
      element: "span",
    },
  ],
  tokens: {},
  states: ["unchecked", "checked", "focus-visible", "disabled", "readonly", "required"],
  capabilities: {
    interaction: {
      nativeControl: "button",
      roles: ["switch"],
      keyboard: ["Enter", "Space"],
      event: "switch-change",
      stateSync: [
        "aria-checked",
        "data-checked",
        "data-unchecked",
        "data-disabled",
        "data-readonly",
        "data-required",
        "data-size",
        "data-control-position",
      ],
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Switch is named by its visible option label through aria-labelledby; a Field question is read before it.",
      "The option description is referenced through aria-describedby and never joins the accessible name. The control adds and removes only its own references.",
      "The control uses role='switch' and aria-checked.",
      "Checked state is exposed through data-checked; unchecked state through data-unchecked.",
      "Disabled, readonly, and required statuses use matching data-* presence attributes.",
      "Space and Enter rely on native button activation unless disabled or readonly.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "button.Enter": "Toggle checked state.",
      "button.Space": "Toggle checked state.",
    },
  },
  semantics: {
    root: {
      element: "label",
      class: "switch-field",
    },
    control: {
      element: "button",
      class: "switch",
      requiredAttributes: ["type='button'", "role='switch'", "aria-checked"],
      activation: ["Enter", "Space"],
    },
    track: {
      element: "span",
      class: "switch__track",
      requiredAttributes: ["aria-hidden='true'"],
    },
    thumb: {
      element: "span",
      class: "switch__thumb",
    },
  },
  packageTypes: ["SwitchSize", "SwitchControlPosition", "SwitchChangeDetail"],
  constraints: [
    "appearance defaults to neutral. neutral uses System selection; brand uses Brand action colors for the checked track. The thumb, focus, and disabled paint remain System-owned.",
    "Use Switch for settings that take effect as on/off state; use Toggle for a pressed button.",
    "Expose boolean interaction state through presence attributes, not is-* classes.",
    "The visible label must remain present unless an equivalent surrounding form composition owns the accessible name.",
    "A visible option label and description use sizeRelations.compositions.singleContent, based on g12/body:16/body:16:dim3. The address scales the Body 400 option label and the Body 400 dim2 description together, the same label and description style as every Field-family option, with label → description gaps 10/12/14. The Switch size branches paint each role's type, so an omitted size follows the nearest size context.",
    "Content roles (single owners): label and the one optional description describe this setting and render in .switch-content after the control. The label keeps --foreground-default in every usable state and never changes its words with checked state (Email notifications, never Enable/Disable notifications). One switch is named and described by its own label and description, also inside Field, which adds only error, required, and disabled. A shared question above related switches is the Field Set legend. The track edge is the neutral control boundary: border-a20 at rest, border-a60 with actual focus while unchecked; the checked fill owns its edge and the thumb never moves or resizes for focus.",
    "Option geometry: the full-width row places option content at inline-start and the button at inline-end, with the parent width setting their flexible separation; the label aligns with neighboring Field labels and the track with the row end. The button centers vertically on the whole option text block (label and optional description), like a settings list. The row is as tall as its visible mark (the track or the text block), so a parent's gap is the visible gap; the button's extended hit area reaches past the track and never passes the row end. Pressed thumbs grow 16→18, 20→24, 24→28 and checked travel shrinks by the same amount (12→10, 20→16, 20→16). With controlPosition start the switch takes the first column and the text the second, one column gap after the track, so the row's free width falls after the text; the switch still centers on the whole text block and its hit area keeps to the row start instead. The column gap is 10/12/14, the label → description gap, in both positions.",
    "Components reference semantic tokens only - never primitives.",
  ],
  events: [
    { name: "switch-change", detail: "{ checked: boolean; previousChecked: boolean }", description: "Fires when the switch is toggled." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Switch",
      props: { label: "Notifications" },
      html: "<label class=\"switch-field\" data-unchecked><button class=\"switch\" type=\"button\" role=\"switch\" aria-checked=\"false\" data-unchecked data-size=\"16\"><span class=\"switch__track\" aria-hidden=\"true\" data-unchecked><span class=\"switch__thumb\" data-unchecked></span></span></button><span class=\"switch-label\">Notifications</span></label>",
      webComponentHtml: "<n-switch label=\"Notifications\"></n-switch>",
    },
    {
      id: "checked",
      title: "Checked",
      previewLabel: "state=checked",
      group: "State",
      props: { label: "Notifications", checked: "true" },
      html: "<label class=\"switch-field\" data-checked><button class=\"switch\" type=\"button\" role=\"switch\" aria-checked=\"true\" data-checked data-size=\"16\"><span class=\"switch__track\" aria-hidden=\"true\" data-checked><span class=\"switch__thumb\" data-checked></span></span></button><span class=\"switch-label\">Notifications</span></label>",
      webComponentHtml: "<n-switch label=\"Notifications\" checked></n-switch>",
    },
    {
      id: "description",
      title: "Description",
      group: "Composition",
      props: { label: "Share across devices", checked: "true", description: "Focus is shared across devices, and turns off when you leave the app." },
      html: SWITCH_SINGLE_DESCRIPTION_EXAMPLE,
      webComponentHtml: "<n-switch label=\"Share across devices\" checked description=\"Focus is shared across devices, and turns off when you leave the app.\"></n-switch>",
    },
    {
      id: "field-one-switch",
      title: "Field · one switch",
      group: "Content roles",
      props: { label: "Weekly digest", description: "Managed by your administrator." },
      previewCustomElement: true,
      html: "<n-field disabled><n-switch label=\"Weekly digest\" description=\"Managed by your administrator.\" checked></n-switch></n-field>",
      webComponentHtml: "<n-field disabled><n-switch label=\"Weekly digest\" description=\"Managed by your administrator.\" checked></n-switch></n-field>",
    },
    {
      id: "group",
      title: "Field Set with switches",
      group: "Group",
      props: {},
      html: SWITCH_GROUP_EXAMPLE_HTML,
      webComponentHtml: "<n-field-set legend=\"Notification preferences\" description=\"Choose which notifications you want to receive.\"><n-switch label=\"Product updates\" checked description=\"News about new features and improvements.\"></n-switch><n-switch label=\"Security alerts\" checked description=\"Sign-in and account security notices.\"></n-switch><n-switch label=\"Weekly digest\" description=\"A summary arrives every Monday.\"></n-switch></n-field-set>",
    },
    {
      id: "size-14",
      title: "Small",
      previewLabel: "size=14",
      group: "Sizes",
      props: { label: "Small", size: "14" },
      html: "<label class=\"switch-field\" data-unchecked><button class=\"switch\" type=\"button\" role=\"switch\" aria-checked=\"false\" data-unchecked data-size=\"14\"><span class=\"switch__track\" aria-hidden=\"true\" data-unchecked><span class=\"switch__thumb\" data-unchecked></span></span></button><span class=\"switch-label\">Small</span></label>",
      webComponentHtml: "<n-switch label=\"Small\" size=\"14\"></n-switch>",
    },
    {
      id: "size-16",
      title: "Medium",
      previewLabel: "*size=16",
      group: "Sizes",
      props: { label: "Medium", size: "16", checked: "true" },
      html: "<label class=\"switch-field\" data-checked><button class=\"switch\" type=\"button\" role=\"switch\" aria-checked=\"true\" data-checked data-size=\"16\"><span class=\"switch__track\" aria-hidden=\"true\" data-checked><span class=\"switch__thumb\" data-checked></span></span></button><span class=\"switch-label\">Medium</span></label>",
      webComponentHtml: "<n-switch label=\"Medium\" checked></n-switch>",
    },
    {
      id: "control-position-end",
      title: "End",
      previewLabel: "*control-position=end",
      group: "Control position",
      props: { label: "Allow analytics", description: "Nothing is measured until you turn this on.", checked: "true", controlPosition: "end" },
      html: "<n-switch label=\"Allow analytics\" description=\"Nothing is measured until you turn this on.\" checked></n-switch>",
      webComponentHtml: "<n-switch label=\"Allow analytics\" description=\"Nothing is measured until you turn this on.\" checked></n-switch>",
    },
    {
      id: "control-position-start",
      title: "Start",
      previewLabel: "control-position=start",
      group: "Control position",
      props: { label: "Allow analytics", description: "Nothing is measured until you turn this on.", checked: "true", controlPosition: "start" },
      html: "<n-switch control-position=\"start\" label=\"Allow analytics\" description=\"Nothing is measured until you turn this on.\" checked></n-switch>",
      webComponentHtml: "<n-switch control-position=\"start\" label=\"Allow analytics\" description=\"Nothing is measured until you turn this on.\" checked></n-switch>",
    },
    {
      id: "form",
      title: "Form field",
      group: "Composition",
      props: { label: "Marketing emails", checked: "true", name: "marketing" },
      html: "<label class=\"switch-field\" data-checked><button class=\"switch\" type=\"button\" role=\"switch\" aria-checked=\"true\" data-checked data-size=\"16\"><span class=\"switch__track\" aria-hidden=\"true\" data-checked><span class=\"switch__thumb\" data-checked></span></span></button><span class=\"switch-label\">Marketing emails</span><input type=\"hidden\" name=\"marketing\" value=\"on\"></label>",
      webComponentHtml: "<n-switch label=\"Marketing emails\" name=\"marketing\" checked></n-switch>",
    },
    {
      id: "disabled",
      title: "Disabled",
      previewLabel: "state=disabled",
      group: "State",
      props: { label: "Disabled", disabled: "true" },
      html: "<label class=\"switch-field\" data-unchecked data-disabled><button class=\"switch\" type=\"button\" role=\"switch\" aria-checked=\"false\" data-unchecked data-disabled data-size=\"16\" disabled><span class=\"switch__track\" aria-hidden=\"true\" data-unchecked data-disabled><span class=\"switch__thumb\" data-unchecked data-disabled></span></span></button><span class=\"switch-label\">Disabled</span></label>",
      webComponentHtml: "<n-switch label=\"Disabled\" disabled></n-switch>",
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", checked: "true" },
      html: "<n-switch appearance=\"brand\" label=\"Notifications\" checked></n-switch>",
      webComponentHtml: "<n-switch appearance=\"brand\" label=\"Notifications\" checked></n-switch>",
    },
  ],
});

let switchIdCounter = 0;

export class NSwitch extends NanaosElement {
  static readonly tag = "n-switch";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property() label = "Notifications";
  @property() description = "";
  @property({ type: Boolean, reflect: true }) checked = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: "read-only", reflect: true }) readOnly = false;
  @property({ type: Boolean, reflect: true }) required = false;
  @property() name = "";
  @property() value = "on";
  @property({ attribute: "unchecked-value" }) uncheckedValue = "";
  @property() form = "";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: SwitchSize;
  @property({ attribute: "control-position", reflect: true }) controlPosition: SwitchControlPosition = "end";

  private hasLabelSlot = false;
  private switchId = `n-switch-${++switchIdCounter}`;
  private buttonElement: HTMLButtonElement | null = null;
  private ariaReferences = new OwnedAriaReferences();
  private renderedReferences: AriaReferenceMap = {};

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      this.hasLabelSlot = snapshotAuthoredChildNodes(this.host).some((node) => node.nodeType === 3
        ? Boolean(node.textContent?.trim())
        : node.nodeType === 1 && !(node as HTMLElement).hasAttribute("slot"));
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.ariaReferences.sync(this.buttonElement, this.renderedReferences);
  }

  private setButtonElement = (element?: Element): void => {
    this.buttonElement = (element as HTMLButtonElement | undefined) ?? null;
  };

  /** An omitted size stays omitted, so no copy is written and CSS reads the context. */
  private normalizedSize(): SwitchSize | undefined {
    if (this.size == null) return undefined;
    if (SWITCH_SIZES.includes(this.size as SwitchSize)) return this.size as SwitchSize;
    return switchRecipe.defaults.size as SwitchSize;
  }

  private normalizedControlPosition(): SwitchControlPosition {
    if (SWITCH_CONTROL_POSITIONS.includes(this.controlPosition as SwitchControlPosition)) return this.controlPosition as SwitchControlPosition;
    return switchRecipe.defaults.controlPosition as SwitchControlPosition;
  }

  private toggleChecked(): void {
    if (this.disabled || this.readOnly) return;
    const previousChecked = this.checked;
    this.checked = !this.checked;
    this.emit<SwitchChangeDetail>("switch-change", { checked: this.checked, previousChecked });
  }

  private presenceAttrs() {
    return {
      "data-checked": this.checked ? "" : undefined,
      "data-unchecked": this.checked ? undefined : "",
      "data-disabled": this.disabled ? "" : undefined,
      "data-readonly": this.readOnly ? "" : undefined,
      "data-required": this.required ? "" : undefined,
    };
  }

  render() {
    const presence = this.presenceAttrs();
    const hiddenValue = this.checked ? this.value : this.uncheckedValue;
    // Content contract: the label names the switch; the optional
    // description stays out of the name inside the wrapping <label>.
    const hasLabel = Boolean(this.label) || this.hasLabelSlot;
    const description = contentText(this.description);
    const labelId = `${this.switchId}-label`;
    const descriptionId = `${this.switchId}-description`;
    // The option label always names the switch, so a Field question can lead
    // it and help never joins the name.
    this.renderedReferences = {
      "aria-labelledby": [hasLabel && labelId],
      "aria-describedby": [description && descriptionId],
    };
    // Default-slot content replaces the label prop (slot fallback).
    const labelContent = this.hasLabelSlot ? this.slotted() : this.label;
    // The Switch size branches paint the option text and the composition's
    // roles; an explicit composition keeps its resolved address and gaps.
    const size = this.normalizedSize();
    const label = html`<span class="switch-label" id=${labelId}>${labelContent}</span>`;
    const textContent = (() => {
      if (description && hasLabel) {
        const composition = size === undefined ? undefined : resolveTextCompositionSize(SWITCH_SINGLE_CONTENT_SIZE, size);
        // Roles and inks are the same at every size.
        const [labelSlot, descriptionSlot] = (composition ?? resolveTextCompositionSize(SWITCH_SINGLE_CONTENT_SIZE, SWITCH_SINGLE_CONTENT_SIZE.baseSize)).slots;
        const gap = composition?.gap;
        return html`<span class="switch-content typography-composition" data-gap=${ifDefined(gap)} data-composition-id=${ifDefined(composition?.id)}><span class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap=${ifDefined(gap)} data-composition-wrap-gap=${ifDefined(gap)}><span class="switch-label" id=${labelId} data-composition-role=${labelSlot.role} data-composition-slot="composition-item-1" data-composition-foreground=${labelSlot.foreground}>${labelContent}</span></span><span class="typography-composition__line" data-composition-line="1" data-composition-gap-before=${ifDefined(gap)} data-composition-inline-gap=${ifDefined(gap)} data-composition-wrap-gap=${ifDefined(gap)}><span class="switch-description" id=${descriptionId} data-composition-role=${descriptionSlot.role} data-composition-slot="composition-item-2" data-composition-foreground=${descriptionSlot.foreground}>${description}</span></span></span>`;
      }
      if (description) {
        return html`<span class="switch-content">${hasLabel ? label : nothing}<span class="switch-description" id=${descriptionId}>${description}</span></span>`;
      }
      return hasLabel ? label : nothing;
    })();
    // A disabled switch leaves the form data the way a disabled native input does.
    const hiddenInput = this.name && hiddenValue
      ? html`<input type="hidden" name=${this.name} .value=${hiddenValue} form=${ifDefined(this.form || undefined)} ?disabled=${this.disabled}>`
      : nothing;

    return html`<label class="switch-field" data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} data-control-position=${this.normalizedControlPosition()} data-checked=${ifDefined(presence["data-checked"])} data-unchecked=${ifDefined(presence["data-unchecked"])} data-disabled=${ifDefined(presence["data-disabled"])} data-readonly=${ifDefined(presence["data-readonly"])} data-required=${ifDefined(presence["data-required"])}><button class="switch" type="button" role="switch" ?disabled=${this.disabled} aria-checked=${String(this.checked)} aria-readonly=${ifDefined(this.readOnly ? "true" : undefined)} aria-required=${ifDefined(this.required ? "true" : undefined)} data-size=${ifDefined(size)} data-checked=${ifDefined(presence["data-checked"])} data-unchecked=${ifDefined(presence["data-unchecked"])} data-disabled=${ifDefined(presence["data-disabled"])} data-readonly=${ifDefined(presence["data-readonly"])} data-required=${ifDefined(presence["data-required"])} ${ref(this.setButtonElement)} @click=${() => this.toggleChecked()}><span class="switch__track" aria-hidden="true" data-checked=${ifDefined(presence["data-checked"])} data-unchecked=${ifDefined(presence["data-unchecked"])} data-disabled=${ifDefined(presence["data-disabled"])} data-readonly=${ifDefined(presence["data-readonly"])} data-required=${ifDefined(presence["data-required"])}><span class="switch__thumb" data-checked=${ifDefined(presence["data-checked"])} data-unchecked=${ifDefined(presence["data-unchecked"])} data-disabled=${ifDefined(presence["data-disabled"])} data-readonly=${ifDefined(presence["data-readonly"])} data-required=${ifDefined(presence["data-required"])}></span></span></button>${textContent}${hiddenInput}</label>`;
  }
}
