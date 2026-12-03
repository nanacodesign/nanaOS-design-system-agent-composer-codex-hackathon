import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { FieldControlAssociation } from "./field-control";

const FIELD_SIZES = ["14", "16", "18"] as const;
const FIELD_DEFAULT_SIZE: FieldSize = "16";
const FIELD_DESCRIPTION_PLACEMENTS = ["inline", "tooltip"] as const;

export type FieldDescriptionPlacement = (typeof FIELD_DESCRIPTION_PLACEMENTS)[number];

export type FieldSize = (typeof FIELD_SIZES)[number];

const fieldRecipe = defineRecipe({
  name: "Field",
  slug: "field",
  reconciliation: {
    signals: ["form-field", "formfield", "field-wrapper", "labeled-input"],
  },
  tag: "n-field",
  description: "Compose individual inputs with Field and meaningful input groups with Fieldset.",
  version: "1.0.0",
  source: "src/components/field/field.recipe.ts",
  summary: "Field is the component for one input unit: its control, label, optional help, errors, and accessibility associations. Fieldset is a separate component that names and groups related Fields. The Form pattern combines Fields and optional Fieldsets into one user action, such as checkout or sign in. Labels keep a steady color while the control boundary shows hover and focus.",
  externalSource: { visual: "https://ui.shadcn.com/docs/components/base/field", headless: "https://base-ui.com/react/components/field" },
  catalog: { page: "family", members: ["field", "field-set"] },
  props: [
    { name: "size", type: [...FIELD_SIZES], default: FIELD_DEFAULT_SIZE, description: "Base text size for this Field's label, supporting text, and internal spacing. An omitted size follows the nearest size context, else 16. An explicit size is also the size context of the slotted control, so a control with no size of its own matches the Field. Fieldset owns the spacing between Fields and its separate heading composition." },
    { name: "label", type: "string", default: "", description: "Label for the existing control. The label slot replaces this text." },
    { name: "description", type: "string", default: "", description: "Help text connected to the control with aria-describedby. The description slot replaces this text." },
    { name: "descriptionPlacement", attribute: "description-placement", type: [...FIELD_DESCRIPTION_PLACEMENTS], default: "inline", systemIndex: true, description: "Where the description shows. inline draws it under the label. tooltip moves it into a Tooltip on an info Button beside the label, shown on hover and keyboard focus (WCAG 1.4.13); the description stays in the DOM, visually hidden, so the control is still described by it. Use tooltip only for help a person can do without while filling the field; keep instructions they need, such as a format, inline. A label is needed: without one the description stays inline." },
    { name: "error", type: "string", default: "", description: "Validation feedback connected to the control; nonempty error text also marks the field invalid. The error slot replaces this text." },
    { name: "orientation", type: ["vertical", "horizontal", "responsive"], default: "vertical", description: "vertical stacks the label, control, and help. horizontal places the label and help beside the control. responsive switches at the existing 600 breakpoint of the Field container." },
    { name: "invalid", type: "boolean", default: false, description: "Marks the control invalid even when no error message is provided." },
    { name: "required", type: "boolean", default: false, description: "Adds the required marker and forwards the existing control's required semantics. The control remains responsible for validation behavior." },
    { name: "disabled", type: "boolean", default: false, description: "Disables the existing control through its public API and native control when available." },
  ],
  sizeRelations: {
    axis: "size",
    anchor: "textTypography",
    relations: {
      textTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: {
          "14": "body-14-style",
          "16": "body-16-style",
          "18": "body-18-style",
        },
      },
      supportingTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: {
          "14": "body-12-style",
          "16": "body-14-style",
          "18": "body-16-style",
        },
        note: "Error feedback after the control.",
      },
      supportingInset: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20",
        },
        note: "Text after a text frame starts at the frame's --border-width-1 plus this control-size text inset, the frame's own inline padding. After an option row it starts after --spacing-4 row padding, the mark and the mark gap.",
      },
      descriptionTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: {
          "14": "body-14-style",
          "16": "body-16-style",
          "18": "body-18-style",
        },
        note: "Field description: the label size in --foreground-dim3, 10/12/14 below its label and a fixed 14 above the control in stacked Fields.",
      },
      contentGap: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-6",
          "16": "--spacing-8",
          "18": "--spacing-10",
        },
        note: "Error feedback, and help that follows the control when the child owns its question. The label block uses the fixed labelControlGap invariant.",
      },
    },
    invariants: {
      activationTarget: "--target-size-32",
      horizontalColumnGap: "--spacing-24",
      labelControlGap: "--spacing-14",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the field: label, description, error and their spacing, and the slotted control as its size context",
      markers: ['.field[data-size="{size}"]'],
    },
  },
  variants: { size: [...FIELD_SIZES], orientation: ["vertical", "horizontal", "responsive"], descriptionPlacement: [...FIELD_DESCRIPTION_PLACEMENTS] },
  defaults: { size: FIELD_DEFAULT_SIZE, label: "", description: "", descriptionPlacement: "inline", error: "", orientation: "vertical", invalid: "false", required: "false", disabled: "false" },
  playgroundDefaults: {
    content: "input",
    showDescription: "false",
    showOptionDescription: "false",
  },
  previewGroupOrder: ["Basics", "Interaction", "Orientation", "Controls", "Status", "State", "Composition"],
  slots: [
    { name: "default", description: "An existing control such as n-input, n-select, n-checkbox, n-switch, n-toggle-group, or a native input. Field never recreates its value or interaction behavior.", className: "field__control", element: "div" },
    { name: "label", description: "Rich label content instead of the label prop. The generated native label names and activates the control.", className: "field__label", element: "label" },
    { name: "description", description: "Rich help content instead of the description prop, referenced by the control.", className: "field__description", element: "div" },
    { name: "error", description: "Rich validation feedback instead of the error prop, announced as an alert and referenced by the control.", className: "field__error", element: "div" },
  ],
  tokens: {},
  states: ["disabled", "required"],
  capabilities: {
    interaction: {
      nativeControl: "slotted control",
      stateSync: ["data-disabled", "data-required", "data-invalid", "aria-disabled", "aria-required", "aria-invalid", "aria-labelledby", "aria-describedby"],
    },
  },
  accessibility: {
    requiresFocusVisible: true,
    ariaRequirements: [
      "Field connects its native label to the actual light-DOM input, textarea, select, or supported control trigger using for and aria-labelledby. A non-labelable group control such as a radiogroup or a Toggle Group (role=group) is named through aria-labelledby only; the label never points its for attribute at it.",
      "Descriptions and errors are added to aria-describedby without replacing consumer-owned ID references.",
      "descriptionPlacement=tooltip keeps the description in the DOM, visually hidden, and still in the control's aria-describedby. The info Button beside the label is a keyboard stop named by the label; its Tooltip shows the description on hover and keyboard focus and closes on Escape (WCAG 1.4.13, 2.1.1). It stands outside the label element, so a press on it never moves focus to the control.",
      "The required marker is decorative; the actual control receives required or aria-required semantics.",
      "An error message implies invalid status and uses role='alert'. Field does not validate values or submit data.",
      "Control rerenders and replacement are observed; Field removes only its own associations and state when detached or disabled props are cleared.",
      "Visible error feedback uses status-error and owns the control's error message; composed controls retain native validity while suppressing duplicate local error text.",
      "Nested Fields retain independent associations. Related choices with a common question should use Fieldset and a native legend.",
      "The existing control retains its own keyboard focus-visible ring; Field does not add a second focus indicator.",
    ],
    keyboard: { "control.Tab": "Uses the existing control's focus behavior.", "control.activation": "Keyboard and pointer interaction remain owned by the existing control." },
  },
  semantics: {
    root: { element: "div", class: "field", requiredAttributes: ["data-orientation"] },
    label: { element: "label", class: "field__label", requiredAttributes: ["for"] },
    description: { element: "div", class: "field__description", requiredAttributes: ["id"] },
    error: { element: "div", class: "field__error", requiredAttributes: ["id", "role='alert'"] },
  },
  constraints: [
    "Field and Fieldset are separate components. Fieldset contains related Fields; Field does not contain a Fieldset. Form composes Fields and optional Fieldsets at the pattern layer.",
    "Each text role has exactly one owner. A text-entry control (Input, Date Input, Time Input, Textarea, Select, Combobox) uses the Field label and Field description and suppresses its own label. One Checkbox or Switch is named and described by its own label and description; Field adds no question above it. A radio question uses the Radio Group legend and description, and each Radio keeps its own label and optional option description. Field error, required, and disabled apply to every control type. Never combine a Field label or description with a child that already owns its question.",
    "Field description renders directly below the Field label and before the control. The label block ends spacing-14 above the control at every size, with or without a description; above options (a Checkbox, a Switch, or a base Radio Group) it ends one --spacing-24 choice option gap above the first option, as a group legend does. When a child owns its label, the child also owns its description; Field help without a Field label follows the complete control.",
    "Text after the control (the error, and help a child-owned question leaves there) starts where the control's own text starts, as Material's supporting text does under a text field. Under a text frame (Input, Date Input, Time Input, Textarea, Select, Combobox) it takes the frame's --border-width-1 and its text inset (control-size text-inset, 12/16/20), on both sides. Under an option row with a visible label (a Checkbox, a base Radio Group) it starts in the option text column: row padding, mark and mark gap (14/16/18 marks, 8/10/12 gaps). A Switch label already starts at the edge, and a horizontal Field keeps that text under its label.",
    "The Playground content control shows those owners and nothing else: description toggles the one Field-level description of the selected control, and option description adds per-option descriptions to Radio and Radio card only. Radio is never rendered outside Radio Group.",
    "Field composes one Component input unit. Picker Patterns remain at the Pattern layer and are never Playground content entries; a Pattern that owns a Field composes Field inside itself.",
    "The default slot has one Component input unit. Field associates the first supported accessible control outside nested Fields; for related choices use n-field-set and n-radio-group. Patterns such as Date Picker and Date Time Editor compose Field at the Pattern layer and never appear as Field control types.",
    "A control inside text being written (a role=textbox element or an editable region) is the text's content, such as a to-do item an editing engine writes, and a control inside a popup the Field holds (a dialog, a menu or a listbox) is the popup's own; Field takes neither as its control. The Rich Text Editor's Field therefore labels nothing itself: the editor names its text.",
    "Field adds accessibility tokens while preserving existing aria-labelledby and aria-describedby references. Rich label slots must not contain interactive controls.",
    "Native constraint validation and form value submission remain owned by the control. An ARIA-required custom trigger does not gain browser constraint validation from Field.",
    "No new tokens, local control copies, validation engines, business rules, or submit handlers are introduced.",
    "Components reference semantic tokens only; Field does not restyle imported control internals.",
    "Field labels and question labels use --foreground-default in every usable state. Focus is shown by the associated control boundary and the keyboard ring, not by changing label color. Disabled and validation states keep their existing state colors.",
    "Field size controls Field-owned label, supporting/error typography, and spacing, and is the size context of the slotted control: a size-capable child with no size of its own matches the Field, and an explicit child size still wins.",
    "Field-owned labels use body-14/16/18 typography at their selected size and foreground-default. The same Field label style applies when Fields are composed in a Field Set or Form.",
    "A consumer or Form composition sets one size at a region (data-size-context) or on the Fieldset and omits it on each Field and size-capable control, which read it as their size context. Fieldset size scales its legend and shared description and selects default gaps 24/32/40 for sizes 14/16/18; an explicit gap overrides that relation. Native controls without a size API retain their existing dimensions.",
    "A Form may contain zero, one, or multiple Fieldsets. Use a Fieldset when related inputs benefit from a shared legend, not to force every form into three nesting levels.",
  ],
  markup: {
    compositionTrees: [
      {
        name: "Field, Fieldset, and Form",
        description: "Form → Fieldset → Field describes the relationship between a user task, a meaningful group, and one input unit. Fieldset is an optional grouping layer. It contains Fields; placing a Fieldset inside a Field reverses their responsibilities.",
        lines: [
          "Form — one user action",
          "└── Fieldset — optional semantic grouping",
          "    ├── Field — one input unit",
          "    ├── Field — one input unit",
          "    └── Field — one input unit",
        ],
        items: [
          { name: "Field", description: "A component that wraps one control with its label, optional help, errors, state, and accessibility associations." },
          { name: "Fieldset", description: "A separate component that groups related Fields under a native legend, with an optional shared description." },
          { name: "Form", description: "A pattern that combines Fields and optional Fieldsets into one complete user action." },
        ],
      },
      {
        name: "Two Fieldsets, one checkout",
        description: "Personal information and Card payment are distinct semantic groups. A checkout Form joins both Fieldsets into one submission task; neither Fieldset owns a submit button.",
        includeInAnatomy: false,
        lines: [
          "Form — Checkout",
          "├── Fieldset — Personal information",
          "│   ├── Field — First name",
          "│   ├── Field — Last name",
          "│   └── Field — Email",
          "└── Fieldset — Card payment",
          "    ├── Field — Card number",
          "    ├── Field — Expiry date",
          "    └── Field — CVV",
        ],
      },
      {
        name: "A Form without a Fieldset",
        description: "A simple sign-in task can place Fields directly in its Form. Add a Fieldset only when a shared legend helps explain the relationship between inputs; a Form does not require one.",
        includeInAnatomy: false,
        lines: [
          "Form — Sign in",
          "├── Field — Email",
          "├── Field — Password",
          "└── Button — Sign in",
        ],
      },
      {
        name: "Several meaningful sections",
        description: "A Form can contain zero, one, or multiple Fieldsets. Checkout may use Contact details, Shipping address, and Payment details as separate groups while keeping one overall user task. The Form pattern owns the completed flow; this page focuses on Field and Fieldset components.",
        includeInAnatomy: false,
        lines: [
          "Form — Checkout",
          "├── Fieldset — Contact details",
          "├── Fieldset — Shipping address",
          "└── Fieldset — Payment details",
        ],
      },
    ],
  },
  playgroundStage: {
    web: `{{#contentInput}}<n-field size="{{size}}" label="Name"{{#showDescription}} description="The name people use to find you."{{/showDescription}}><n-input size="{{size}}" label="" show-label="false" name="name" placeholder="nanaOS"></n-input></n-field>{{/contentInput}}{{#contentDateInput}}<n-field size="{{size}}" label="Date"{{#showDescription}} description="Type or paste a calendar date."{{/showDescription}}><n-date-input size="{{size}}" label="" name="date" value="2026-07-20"></n-date-input></n-field>{{/contentDateInput}}{{#contentTimeInput}}<n-field size="{{size}}" label="Time"{{#showDescription}} description="Type an exact time, for example 9:17 AM."{{/showDescription}}><n-time-input size="{{size}}" label="" name="time" value="09:00"></n-time-input></n-field>{{/contentTimeInput}}{{#contentPassword}}<n-field size="{{size}}" label="Password"{{#showDescription}} description="Use at least 12 characters."{{/showDescription}}><n-input size="{{size}}" label="" show-label="false" name="password" type="password" autocomplete="new-password" placeholder="Enter a password"></n-input></n-field>{{/contentPassword}}{{#contentTextarea}}<n-field size="{{size}}" label="Message"{{#showDescription}} description="Share a short introduction."{{/showDescription}}><n-textarea size="{{size}}" label="" show-label="false" name="message" placeholder="Type your message here."></n-textarea></n-field>{{/contentTextarea}}{{#contentSelect}}<n-field size="{{size}}" label="Team"{{#showDescription}} description="Choose the team you work with."{{/showDescription}}><n-select size="{{size}}" label="" name="team" items="Design:design|Engineering:engineering|Product:product" value="design"></n-select></n-field>{{/contentSelect}}{{#contentCheckbox}}<n-field size="{{size}}"><n-checkbox size="{{size}}" label="Email updates" name="email-updates"{{#showDescription}} description="Receive important account updates by email."{{/showDescription}}></n-checkbox></n-field>{{/contentCheckbox}}{{#contentRadio}}<n-field size="{{size}}"><n-radio-group legend="How often should we send updates?"{{#showDescription}} description="You can change your preference at any time."{{/showDescription}} name="frequency" value="weekly"><n-radio size="{{size}}" value="daily" label="Daily"{{#showOptionDescription}} description="Receive a short update each day."{{/showOptionDescription}}></n-radio><n-radio size="{{size}}" value="weekly" label="Weekly"{{#showOptionDescription}} description="Receive one summary each week."{{/showOptionDescription}}></n-radio><n-radio size="{{size}}" value="never" label="Never"{{#showOptionDescription}} description="Do not send a digest."{{/showOptionDescription}}></n-radio></n-radio-group></n-field>{{/contentRadio}}{{#contentSwitch}}<n-field size="{{size}}"><n-switch size="{{size}}" label="Email notifications" name="email-notifications"{{#showDescription}} description="Receive important account updates."{{/showDescription}}></n-switch></n-field>{{/contentSwitch}}{{#contentRadioCard}}<n-field size="{{size}}"><n-radio-group legend="Compute environment"{{#showDescription}} description="Choose the option that best matches your work."{{/showDescription}} name="compute-environment" value="kubernetes" kind="card"><n-radio size="{{size}}" value="kubernetes" label="Kubernetes"{{#showOptionDescription}} description="Run GPU workloads on a K8s cluster."{{/showOptionDescription}}></n-radio><n-radio size="{{size}}" value="vm" label="Virtual machine"{{#showOptionDescription}} description="Access a dedicated virtual machine."{{/showOptionDescription}}></n-radio></n-radio-group></n-field>{{/contentRadioCard}}{{#contentToggleGroup}}<n-field size="{{size}}" label="Text alignment"{{#showDescription}} description="Applies to the selected paragraph."{{/showDescription}}><n-toggle-group size="{{size}}" label="" items="Left:left|Center:center|Right:right" value="left" layout="grouped" surface="filled"></n-toggle-group></n-field>{{/contentToggleGroup}}`,
  },
  examples: [
    {
      id: "focus-label-owners", title: "Label ownership and control focus", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-field><n-input label="Control-owned label" name="focus-own" placeholder="Click or Tab here"></n-input></n-field><n-field label="Field-owned label"><n-input label="" show-label="false" name="focus-external" placeholder="Label stays steady"></n-input></n-field><n-input label="Standalone control" name="focus-standalone" placeholder="Control boundary shows focus"></n-input></div>',
      webComponentHtml: '<div class="field-group"><n-field><n-input label="Control-owned label" name="focus-own" placeholder="Click or Tab here"></n-input></n-field><n-field label="Field-owned label"><n-input label="" show-label="false" name="focus-external" placeholder="Label stays steady"></n-input></n-field><n-input label="Standalone control" name="focus-standalone" placeholder="Control boundary shows focus"></n-input></div>',
    },
    {
      id: "focus-related-fields", title: "Fixed labels, focused control", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<n-field-set legend="Personal information" description="Use Tab and Shift+Tab. Control boundaries show focus; labels stay unchanged."><n-field><n-input label="First name" name="focus-first-name" autocomplete="given-name" size="14"></n-input></n-field><n-field label="Last name"><n-input label="" show-label="false" name="focus-last-name" autocomplete="family-name"></n-input></n-field><n-field label="Email" size="18"><n-input label="" show-label="false" name="focus-email" type="email" autocomplete="email" size="18"></n-input></n-field></n-field-set>',
      webComponentHtml: '<n-field-set legend="Personal information" description="Use Tab and Shift+Tab. Control boundaries show focus; labels stay unchanged."><n-field><n-input label="First name" name="focus-first-name" autocomplete="given-name" size="14"></n-input></n-field><n-field label="Last name"><n-input label="" show-label="false" name="focus-last-name" autocomplete="family-name"></n-input></n-field><n-field label="Email" size="18"><n-input label="" show-label="false" name="focus-email" type="email" autocomplete="email" size="18"></n-input></n-field></n-field-set>',
    },
    {
      id: "focus-control-family", title: "Text entry and selection", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-field><n-textarea label="About you" name="focus-about" placeholder="Write a short introduction"></n-textarea></n-field><n-field label="Team"><n-select label="" name="focus-team" items="Design:design|Engineering:engineering|Product:product"></n-select></n-field><n-field><n-combobox label="Location" name="focus-location" items="Sydney,Melbourne,Brisbane" placeholder="Search locations"></n-combobox></n-field></div>',
      webComponentHtml: '<div class="field-group"><n-field><n-textarea label="About you" name="focus-about" placeholder="Write a short introduction"></n-textarea></n-field><n-field label="Team"><n-select label="" name="focus-team" items="Design:design|Engineering:engineering|Product:product"></n-select></n-field><n-field><n-combobox label="Location" name="focus-location" items="Sydney,Melbourne,Brisbane" placeholder="Search locations"></n-combobox></n-field></div>',
    },
    {
      id: "content-contract", title: "Label and description across controls", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-input label="Email" name="content-email" type="email" description="We only use this address for account updates."></n-input><n-textarea label="About you" name="content-about" description="Shown on your public profile."></n-textarea><n-select label="Team" name="content-team" items="Design:design|Engineering:engineering|Product:product" description="Used to route requests."></n-select><n-combobox label="Location" items="Sydney,Melbourne,Brisbane" placeholder="Search locations" description="Choose the office closest to you."></n-combobox><n-checkbox label="Email updates" name="content-updates" description="Occasional product news, at most monthly."></n-checkbox><n-switch label="Product notifications" name="content-notifications" description="Alerts for mentions and assignments."></n-switch><n-radio-group legend="Plan" name="content-plan" value="team"><n-radio value="personal" label="Personal" description="One member and private projects."></n-radio><n-radio value="team" label="Team" description="Shared projects and roles."></n-radio></n-radio-group><n-radio-group legend="Compute environment" name="content-compute" value="kubernetes" kind="card"><n-radio value="kubernetes" label="Kubernetes" description="Run GPU workloads on a K8s cluster."></n-radio><n-radio value="vm" label="Virtual Machine" description="Access a cluster to run GPU workloads."></n-radio></n-radio-group></div>',
      webComponentHtml: '<div class="field-group"><n-input label="Email" name="content-email" type="email" description="We only use this address for account updates."></n-input><n-textarea label="About you" name="content-about" description="Shown on your public profile."></n-textarea><n-select label="Team" name="content-team" items="Design:design|Engineering:engineering|Product:product" description="Used to route requests."></n-select><n-combobox label="Location" items="Sydney,Melbourne,Brisbane" placeholder="Search locations" description="Choose the office closest to you."></n-combobox><n-checkbox label="Email updates" name="content-updates" description="Occasional product news, at most monthly."></n-checkbox><n-switch label="Product notifications" name="content-notifications" description="Alerts for mentions and assignments."></n-switch><n-radio-group legend="Plan" name="content-plan" value="team"><n-radio value="personal" label="Personal" description="One member and private projects."></n-radio><n-radio value="team" label="Team" description="Shared projects and roles."></n-radio></n-radio-group><n-radio-group legend="Compute environment" name="content-compute" value="kubernetes" kind="card"><n-radio value="kubernetes" label="Kubernetes" description="Run GPU workloads on a K8s cluster."></n-radio><n-radio value="vm" label="Virtual Machine" description="Access a cluster to run GPU workloads."></n-radio></n-radio-group></div>',
    },
    {
      id: "choice-label-owners", title: "Choice labels · click or Tab", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-checkbox label="Standalone checkbox" name="choice-standalone"></n-checkbox><n-field><n-switch label="Control-owned switch label" name="choice-owned"></n-switch></n-field><n-field label="Field-owned checkbox label" description="Field help stays independent of the control."><n-checkbox label="" show-label="false" name="choice-external"></n-checkbox></n-field><n-field orientation="horizontal" label="Field-owned switch label"><n-switch label="" name="choice-external-switch"></n-switch></n-field></div>',
      webComponentHtml: '<div class="field-group"><n-checkbox label="Standalone checkbox" name="choice-standalone"></n-checkbox><n-field><n-switch label="Control-owned switch label" name="choice-owned"></n-switch></n-field><n-field label="Field-owned checkbox label" description="Field help stays independent of the control."><n-checkbox label="" show-label="false" name="choice-external"></n-checkbox></n-field><n-field orientation="horizontal" label="Field-owned switch label"><n-switch label="" name="choice-external-switch"></n-switch></n-field></div>',
    },
    {
      id: "focus-status", title: "Focus with control states", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-field label="Workspace" disabled description="Managed by your administrator."><n-input label="" show-label="false" value="nanaOS"></n-input></n-field><n-field label="Account ID" description="Readonly values can still receive focus and be copied."><n-input label="" show-label="false" read-only value="account-1042"></n-input></n-field><n-field label="Email" error="Enter a valid email address."><n-input label="" show-label="false" type="email" value="invalid-email"></n-input></n-field><n-field><n-input label="Username" value="nana" success supporting="This username is available."></n-input></n-field></div>',
      webComponentHtml: '<div class="field-group"><n-field label="Workspace" disabled description="Managed by your administrator."><n-input label="" show-label="false" value="nanaOS"></n-input></n-field><n-field label="Account ID" description="Readonly values can still receive focus and be copied."><n-input label="" show-label="false" read-only value="account-1042"></n-input></n-field><n-field label="Email" error="Enter a valid email address."><n-input label="" show-label="false" type="email" value="invalid-email"></n-input></n-field><n-field><n-input label="Username" value="nana" success supporting="This username is available."></n-input></n-field></div>',
    },
    {
      id: "default", title: "Control-owned label", group: "Basics", props: { orientation: "vertical" }, previewCustomElement: true,
      html: '<n-field><n-input label="Name" name="name" placeholder="nanaOS"></n-input></n-field>',
      webComponentHtml: '<n-field><n-input label="Name" name="name" placeholder="nanaOS"></n-input></n-field>',
    },
    {
      id: "size-14", title: "Compact field", previewLabel: "size=14", group: "Basics", props: { size: "14", orientation: "vertical", label: "Email address", description: "We will send account updates here." },
      html: '<div class="field" data-size="14" data-orientation="vertical"><div class="field__content"><label class="field__label" id="field-compact-label" for="field-compact-input">Email address</label><div class="field__description" id="field-compact-description">We will send account updates here.</div></div><div class="field__control"><input class="input" data-size="14" id="field-compact-input" name="email" type="email" placeholder="name@example.com" aria-labelledby="field-compact-label" aria-describedby="field-compact-description"></div></div>',
      webComponentHtml: '<n-field size="14" label="Email address" description="We will send account updates here."><n-input size="14" label="" show-label="false" name="email" type="email" placeholder="name@example.com"></n-input></n-field>',
    },
    {
      id: "size-18", title: "Large field", previewLabel: "size=18", group: "Basics", props: { size: "18", orientation: "vertical", label: "Email address", description: "We will send account updates here." },
      html: '<div class="field" data-size="18" data-orientation="vertical"><div class="field__content"><label class="field__label" id="field-large-label" for="field-large-input">Email address</label><div class="field__description" id="field-large-description">We will send account updates here.</div></div><div class="field__control"><input class="input" data-size="18" id="field-large-input" name="email" type="email" placeholder="name@example.com" aria-labelledby="field-large-label" aria-describedby="field-large-description"></div></div>',
      webComponentHtml: '<n-field size="18" label="Email address" description="We will send account updates here."><n-input size="18" label="" show-label="false" name="email" type="email" placeholder="name@example.com"></n-input></n-field>',
    },
    {
      id: "horizontal", title: "Notification preference", group: "Orientation", props: { orientation: "horizontal", label: "Product updates", description: "Receive occasional news about new features." },
      html: '<div class="field" data-size="16" data-orientation="horizontal"><div class="field__content"><label class="field__label" id="field-updates-label" for="field-updates-control">Product updates</label><div class="field__description" id="field-updates-description">Receive occasional news about new features.</div></div><div class="field__control"><label class="switch-field" data-unchecked><button class="switch" id="field-updates-control" type="button" role="switch" aria-checked="false" aria-labelledby="field-updates-label" aria-describedby="field-updates-description" data-unchecked data-size="16"><span class="switch__track" aria-hidden="true" data-unchecked><span class="switch__thumb" data-unchecked></span></span></button></label></div></div>',
      webComponentHtml: '<n-field orientation="horizontal" label="Product updates" description="Receive occasional news about new features."><n-switch label="" name="updates"></n-switch></n-field>',
    },
    {
      id: "responsive", title: "Responsive field", group: "Orientation", props: { orientation: "responsive", label: "Display name", description: "Stacks in a narrow container." },
      html: '<div class="field-container"><div class="field" data-size="16" data-orientation="responsive"><div class="field__content"><label class="field__label" for="field-display-control">Display name</label><div class="field__description" id="field-display-description">Stacks in a narrow container.</div></div><div class="field__control"><input class="input" data-size="16" id="field-display-control" name="display-name" placeholder="Nana" aria-describedby="field-display-description"></div></div></div>',
      webComponentHtml: '<n-field orientation="responsive" label="Display name" description="Stacks in a narrow container."><n-input label="" show-label="false" name="display-name" placeholder="Nana"></n-input></n-field>',
    },
    {
      id: "select", title: "Existing Select", group: "Controls", props: { label: "Account type", description: "Choose the account that fits your work." },
      html: '<div class="field" data-size="16" data-orientation="vertical"><div class="field__content"><label class="field__label" for="field-account-control">Account type</label><div class="field__description" id="field-account-description">Choose the account that fits your work.</div></div><div class="field__control"><select class="input" id="field-account-control" name="account-type" aria-describedby="field-account-description"><option>Personal</option><option>Team</option><option>Business</option></select></div></div>',
      webComponentHtml: '<n-field label="Account type" description="Choose the account that fits your work."><n-select label="" name="account-type" items="Personal|Team|Business" placeholder="Select account type"></n-select></n-field>',
    },
    {
      id: "checkbox", title: "Existing Checkbox", group: "Controls", props: { orientation: "horizontal", label: "Accept terms", description: "Review the terms before continuing." },
      html: '<div class="field" data-size="16" data-orientation="horizontal"><div class="field__content"><label class="field__label" for="field-terms-control">Accept terms</label><div class="field__description" id="field-terms-description">Review the terms before continuing.</div></div><div class="field__control"><label class="checkbox-field"><span class="checkbox" data-size="16" data-unchecked><input class="checkbox__native" id="field-terms-control" type="checkbox" aria-checked="false" aria-describedby="field-terms-description"><span class="checkbox__box" aria-hidden="true"><span class="checkbox__indicator" data-unchecked><span class="icon" aria-hidden="true">check</span></span></span></span></label></div></div>',
      webComponentHtml: '<n-field orientation="horizontal" label="Accept terms" description="Review the terms before continuing."><n-checkbox label="" show-label="false" name="terms"></n-checkbox></n-field>',
    },
    {
      id: "invalid", title: "Validation feedback", group: "Status", previewLabel: "status=invalid", props: { label: "Email address", invalid: "true", error: "Enter a valid email address." },
      html: '<div class="field" data-size="16" data-orientation="vertical" data-invalid><div class="field__content"><label class="field__label" for="field-invalid-control">Email address</label></div><div class="field__control"><input class="input" data-size="16" id="field-invalid-control" type="email" value="invalid-email" data-invalid aria-invalid="true" aria-describedby="field-invalid-error"></div><div class="field__error" id="field-invalid-error" role="alert">Enter a valid email address.</div></div>',
      webComponentHtml: '<n-field label="Email address" invalid error="Enter a valid email address."><n-input label="" show-label="false" type="email" value="invalid-email"></n-input></n-field>',
    },
    {
      id: "required", title: "Required input", group: "State", previewLabel: "state=required", props: { label: "Email address", required: "true" },
      html: '<div class="field" data-size="16" data-orientation="vertical" data-required><div class="field__content"><label class="field__label" for="field-required-control">Email address<span class="field__required" aria-hidden="true">*</span></label></div><div class="field__control"><input class="input" data-size="16" id="field-required-control" type="email" required aria-required="true" placeholder="name@example.com"></div></div>',
      webComponentHtml: '<n-field label="Email address" required><n-input label="" show-label="false" name="email" type="email" placeholder="name@example.com"></n-input></n-field>',
    },
    {
      id: "disabled", title: "Disabled input", group: "State", previewLabel: "state=disabled", props: { label: "Workspace name", disabled: "true", description: "Your administrator manages this setting." },
      html: '<div class="field" data-size="16" data-orientation="vertical" data-disabled><div class="field__content"><label class="field__label" for="field-disabled-control">Workspace name</label><div class="field__description" id="field-disabled-description">Your administrator manages this setting.</div></div><div class="field__control"><input class="input" data-size="16" id="field-disabled-control" value="nanaOS" disabled data-disabled aria-describedby="field-disabled-description"></div></div>',
      webComponentHtml: '<n-field label="Workspace name" disabled description="Your administrator manages this setting."><n-input label="" show-label="false" value="nanaOS"></n-input></n-field>',
    },
    {
      id: "rich-content", title: "Rich label and description", group: "Composition", props: { label: "Website" },
      html: '<div class="field" data-size="16" data-orientation="vertical"><div class="field__content"><label class="field__label" for="field-website-control">Website (optional)</label><div class="field__description" id="field-website-description">Use the full address, including <strong>https://</strong>.</div></div><div class="field__control"><input class="input" data-size="16" id="field-website-control" type="url" placeholder="https://example.com" aria-describedby="field-website-description"></div></div>',
      webComponentHtml: '<n-field><span slot="label">Website (optional)</span><span slot="description">Use the full address, including <strong>https://</strong>.</span><n-input label="" show-label="false" name="website" type="url" placeholder="https://example.com"></n-input></n-field>',
    },
    {
      id: "description-tooltip", title: "Description in a tooltip", group: "Composition", previewCustomElement: true, props: { label: "Alternative text", descriptionPlacement: "tooltip" },
      html: '<n-field label="Alternative text" description="What the picture shows, for people who cannot see it." description-placement="tooltip"><n-input label="" show-label="false" name="alt" value="A purple toy whale on a lilac background."></n-input></n-field>',
      webComponentHtml: '<n-field label="Alternative text" description="What the picture shows, for people who cannot see it." description-placement="tooltip"><n-input label="" show-label="false" name="alt" value="A purple toy whale on a lilac background."></n-input></n-field>',
    },
  ],
});

let fieldId = 0;

export class NField extends NanaosElement {
  static readonly tag = "n-field";

  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: FieldSize;

  @property() label = "";
  @property() description = "";
  @property() error = "";
  @property({ reflect: true }) orientation: "vertical" | "horizontal" | "responsive" = "vertical";
  @property({ attribute: "description-placement", reflect: true }) descriptionPlacement: FieldDescriptionPlacement = "inline";
  @property({ type: Boolean, reflect: true }) invalid = false;
  @property({ type: Boolean, reflect: true }) required = false;
  @property({ type: Boolean, reflect: true }) disabled = false;

  @state() private hasLabelSlot = false;
  @state() private hasDescriptionSlot = false;
  @state() private hasErrorSlot = false;

  private baseId = `n-field-${++fieldId}`;
  private controlContainer: HTMLElement | null = null;
  private labelElement: HTMLLabelElement | null = null;
  private descriptionElement: HTMLElement | null = null;
  private errorElement: HTMLElement | null = null;
  private observer?: MutationObserver;
  private association?: FieldControlAssociation;

  private normalizedSize(): FieldSize | undefined {
    if (this.size == null) return undefined;
    return (FIELD_SIZES as readonly string[]).includes(this.size) ? this.size : FIELD_DEFAULT_SIZE;
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.refreshSlots();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.connect();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.controlContainer) this.connect();
  }

  protected override updated(changed: PropertyValues<this>): void {
    const rerender = this.rendered;
    super.updated(changed);
    if (rerender) this.sync();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer?.disconnect();
    this.observer = undefined;
    this.association?.release();
    this.association = undefined;
  }

  private connect(): void {
    if (this.observer) return;
    this.association = new FieldControlAssociation(this.host);
    this.observer = new MutationObserver(() => {
      this.refreshSlots();
      this.sync();
    });
    this.sync();
  }

  private refreshSlots(): void {
    const hasSlot = (name: string) => Array.from(this.host.querySelectorAll<HTMLElement>(`[slot="${name}"]`))
      .some((element) => element.closest("n-field") === (this.host as HTMLElement)
        && (element.parentElement === this.host || element.parentElement === this.labelElement
          || element.parentElement === this.descriptionElement || element.parentElement === this.errorElement));
    this.hasLabelSlot = hasSlot("label");
    this.hasDescriptionSlot = hasSlot("description");
    this.hasErrorSlot = hasSlot("error");
  }

  private sync(): void {
    if (!this.association) return;
    // Do not observe our own bookkeeping. Child components may render later;
    // their mutations are observed after this synchronous association pass.
    this.observer?.disconnect();
    this.association.sync({
      controlContainer: this.controlContainer,
      label: this.label || this.hasLabelSlot ? this.labelElement : null,
      description: this.description || this.hasDescriptionSlot ? this.descriptionElement : null,
      error: this.error || this.hasErrorSlot ? this.errorElement : null,
      controlId: `${this.baseId}-control`,
      invalid: this.invalid || Boolean(this.error) || this.hasErrorSlot,
      required: this.required,
      disabled: this.disabled,
    });
    this.observer?.observe(this.host, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["id", "slot", "type", "role", "disabled", "data-disabled", "required", "invalid", "aria-controls", "aria-labelledby", "aria-describedby", "aria-invalid", "aria-required", "aria-disabled"],
    });
  }

  render() {
    const labelVisible = Boolean(this.label) || this.hasLabelSlot;
    const descriptionVisible = Boolean(this.description) || this.hasDescriptionSlot;
    const errorVisible = Boolean(this.error) || this.hasErrorSlot;
    const orientation = ["vertical", "horizontal", "responsive"].includes(this.orientation) ? this.orientation : fieldRecipe.defaults.orientation;
    const labelNodes = this.slotted("label");
    const descriptionNodes = this.slotted("description");
    const errorNodes = this.slotted("error");
    // tooltip: the description moves into a Tooltip on an info Button beside
    // the label, and stays in the DOM, visually hidden, as the control's
    // description. Without a visible label it stays inline.
    const tooltip = this.descriptionPlacement === "tooltip" && labelVisible && descriptionVisible;
    const nodesText = (nodes: Node[]) => nodes.map((node) => node.textContent ?? "").join("").replace(/\s+/g, " ").trim();
    const labelText = this.label.trim() || nodesText(labelNodes);
    const descriptionText = this.description.trim() || nodesText(descriptionNodes);
    const tip = tooltip ? html`<n-tooltip class="field-description-tooltip" side="top" content=${descriptionText}><n-button slot="trigger" class="field-description-tooltip__trigger" type="button" surface="transparent" size="14" slots="icon-only" icon="info" label=${labelText}></n-button></n-tooltip>` : nothing;
    return html`<div class="field" data-size=${ifDefined(this.normalizedSize())} data-orientation=${orientation} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-required=${ifDefined(this.required ? "" : undefined)} data-invalid=${ifDefined(this.invalid || errorVisible ? "" : undefined)}><div class="field__content" data-description-placement=${ifDefined(tooltip ? "tooltip" : undefined)} ?hidden=${!labelVisible && !descriptionVisible}><label class="field__label" id=${`${this.baseId}-label`} ?hidden=${!labelVisible} ${ref((element?: Element) => { this.labelElement = (element as HTMLLabelElement | undefined) ?? null; })}>${labelNodes.length ? labelNodes : this.label}${this.required ? html`<span class="field__required" aria-hidden="true">*</span>` : nothing}</label>${tip}<div class="field__description" id=${`${this.baseId}-description`} ?hidden=${!descriptionVisible} ${ref((element?: Element) => { this.descriptionElement = (element as HTMLElement | undefined) ?? null; })}>${descriptionNodes.length ? descriptionNodes : this.description}</div></div><div class="field__control" ${ref((element?: Element) => { this.controlContainer = (element as HTMLElement | undefined) ?? null; })}>${this.slotted()}</div><div class="field__error" id=${`${this.baseId}-error`} ?hidden=${!errorVisible} role=${ifDefined(errorVisible ? "alert" : undefined)} ${ref((element?: Element) => { this.errorElement = (element as HTMLElement | undefined) ?? null; })}>${errorNodes.length ? errorNodes : this.error}</div></div>`;
  }
}
