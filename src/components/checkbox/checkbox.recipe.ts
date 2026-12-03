import { html, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveTextCompositionSize } from "../../capabilities/text-composition-size.mjs";
import { OwnedAriaReferences, contentText, type AriaReferenceMap } from "../../capabilities/interaction/owned-aria-references";

const CHECKBOX_SINGLE_CONTENT_SIZE = {
  address: "g12/body:16/body:16:dim3",
  gap: { "14": "10", "16": "12", "18": "14" },
  baseSize: "16",
  anchor: "body",
} as const;

const CHECKBOX_SINGLE_DESCRIPTION_EXAMPLE = "<label class=\"checkbox-field\" data-description><span class=\"checkbox\" data-size=\"16\" data-checked><input class=\"checkbox__native\" id=\"terms-checkbox-desc\" name=\"terms-checkbox-desc\" type=\"checkbox\" checked aria-checked=\"true\" aria-labelledby=\"terms-checkbox-desc-label\" aria-describedby=\"terms-checkbox-desc-description\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-content typography-composition\" data-gap=\"12\" data-composition-id=\"g12/body:16/body:16:dim3\"><span class=\"typography-composition__line\" data-composition-line=\"0\" data-composition-gap-before=\"0\" data-composition-inline-gap=\"12\" data-composition-wrap-gap=\"12\"><span class=\"checkbox-label typography-body-16\" id=\"terms-checkbox-desc-label\" data-composition-role=\"body\" data-composition-slot=\"composition-item-1\" data-composition-foreground=\"default\">Accept terms and conditions</span></span><span class=\"typography-composition__line\" data-composition-line=\"1\" data-composition-gap-before=\"12\" data-composition-inline-gap=\"12\" data-composition-wrap-gap=\"12\"><span class=\"checkbox-description typography-body-16\" id=\"terms-checkbox-desc-description\" data-composition-role=\"body\" data-composition-slot=\"composition-item-2\" data-composition-foreground=\"dim3\">By clicking this checkbox, you agree to the terms and conditions.</span></span></span></label>";

const checkboxRecipe = defineRecipe({
  name: "Checkbox",
  slug: "checkbox",
  reconciliation: {
    signals: ["checkbox", "check-box"],
  },
  tag: "n-checkbox",
  description: "Binary or indeterminate form control with explicit state and validation attributes.",
  version: "1.3.0",
  source: "src/components/checkbox/checkbox.recipe.ts",
  summary:
    "Binary or indeterminate input with native labeling and explicit state attributes.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System selection; brand uses Brand action colors for checked and indeterminate controls. Focus, invalid, and disabled paint remain System-owned." },
    { name: "label", type: "string", default: "Enable notifications", description: "Option label beside the box, visible by default. It names this option and keeps --foreground-default. One checkbox needs no separate question; a question above several checkboxes belongs to the Field Set legend." },
    { name: "showLabel", type: "boolean", default: true, description: "Shows the label visibly. False keeps the label text visually hidden for accessibility." },
    { name: "description", type: "string", default: "", description: "Optional option description below the option label. Connected as the accessible description, never the accessible name. Blank or whitespace-only values render nothing." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Checkbox indicator and option text size in pixels. An omitted size follows the nearest size context, else 16." },
    { name: "clickArea", type: ["control-and-label", "control"], default: "control-and-label", description: "Defines whether the label joins the checkbox click area or only the checkbox control is clickable." },
    { name: "shape", type: ["rectangle", "round"], default: "rectangle", systemIndex: true, description: "rectangle is the box of a form, with its small corner radius. round draws the box as a circle, the check a photo grid shows on a picture it selects; it keeps the checkbox's role, states and keyboard." },
    { name: "floating", type: "boolean", default: false, description: "Draws the box as a small floating surface, for a checkbox that stands over a picture or other content: 32px at every size, the size of its own activation target, so what is seen is what is pressed; filled with the default surface, with a 1px edge that stays round the fill when it is checked." },
    { name: "checked", type: "boolean", default: false, description: "Current checked state." },
    { name: "indeterminate", type: "boolean", default: false, description: "Mixed state when neither checked nor unchecked." },
    { name: "disabled", type: "boolean", default: false, description: "Disable user interaction." },
    { name: "readOnly", type: "boolean", default: false, description: "Prevent user mutation while preserving the current value." },
    { name: "required", type: "boolean", default: false, description: "Mark the control required for forms." },
    { name: "invalid", type: "boolean", default: false, description: "Mark the checkbox invalid; emits [data-invalid] and aria-invalid='true'." },
    { name: "name", type: "string", default: "", description: "Native form field name." },
    { name: "value", type: "string", default: "on", description: "Submitted value when checked." },
  ],
  variants: {
    appearance: ["neutral", "brand"],
    state: ["unchecked", "checked", "indeterminate"],
    size: ["14", "16", "18"],
    clickArea: ["control-and-label", "control"],
    shape: ["rectangle", "round"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "control",
    compositions: {
      singleContent: CHECKBOX_SINGLE_CONTENT_SIZE,
    },
    relations: {
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: {
          "14": "--border-radius-4",
          "16": "--border-radius-4",
          "18": "--border-radius-4",
        },
        note: "Checkbox corners stay fixed at 4px for every size, independently of shared rectangular control radii. The indeterminate glyph retains its own shape.",
      },
      control: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "14": "--dimension-14",
          "16": "--dimension-16",
          "18": "--dimension-18",
        },
      },
      labelTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: {
          "14": "body-14-style",
          "16": "body-16-style",
          "18": "body-18-style",
        },
      },
      checkIndicator: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "14": "--dimension-12",
          "16": "--dimension-14",
          "18": "--dimension-16",
        },
      },
      indeterminateMark: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "14": "--dimension-8",
          "16": "--dimension-10",
          "18": "--dimension-12",
        },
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
      },
      contentGap: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-8",
          "16": "--spacing-10",
          "18": "--spacing-12",
        },
        note: "Inline spacing between the indicator and option text; vertical label-to-description spacing belongs to compositions.singleContent.",
      },
      groupOptionGap: {
        kind: "semantic-token",
        family: "spacing",
        progression: "nondecreasing",
        values: {
          "14": "--spacing-24",
          "16": "--spacing-24",
          "18": "--spacing-24",
        },
        note: "Native fieldset[data-checkbox-group] composition only: the visible gap between options in a column, and from the question or its help to the first option. Option rows are as tall as their marks and their 32px targets reach past them, so one gap at every size keeps the targets 32px apart or more.",
      },
      groupOptionInlineGap: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-6",
          "16": "--spacing-8",
          "18": "--spacing-10",
        },
        note: "Horizontal fieldset[data-checkbox-group] only: spacing between options on one line, added to each row's spacing-4 inline padding. The largest direct option size selects it; an omitted option size is 16.",
      },
    },
    invariants: {
      activationTarget: "--target-size-32",
      fieldInlinePadding: "--spacing-4",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the checkbox: box, glyph, option label and description, and their gaps",
      markers: ['.checkbox[data-size="{size}"]'],
    },
  },
  defaults: {
    appearance: "neutral",
    label: "Enable notifications",
    showLabel: "true",
    description: "",
    size: "16",
    clickArea: "control-and-label",
    shape: "rectangle",
    floating: "false",
    checked: "false",
    indeterminate: "false",
  },
  playgroundModes: [
    { value: "single", label: "Single" },
    { value: "group", label: "Group" },
  ],
  slots: [],
  tokens: {},
  states: ["unchecked", "checked", "indeterminate", "hover", "active", "focus-visible", "invalid", "disabled", "readonly", "required"],
  capabilities: {
    interaction: {
      nativeControl: "input[type=checkbox]",
      keyboard: ["Space"],
      event: "checkbox-change",
      stateSync: [
        "data-checked",
        "data-unchecked",
        "data-indeterminate",
        "data-disabled",
        "data-readonly",
        "data-required",
        "data-invalid",
        "aria-checked",
        "aria-invalid",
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
      "The native checkbox input is named by its option label through aria-labelledby; showLabel=false visually hides that text without removing its accessible name.",
      "A Field question is read before the option label (aria-labelledby: Field label, then option label). The option description is referenced through aria-describedby and never joins the accessible name. The control adds and removes only its own references.",
      "Indeterminate state sets the input's indeterminate DOM property and aria-checked='mixed'.",
      "Disabled controls use native disabled plus [data-disabled].",
      "Readonly controls prevent mutation and expose aria-readonly='true'.",
      "Invalid controls set aria-invalid='true' on the native input and mirror [data-invalid] on the visual root.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "input.Space": "Toggle the checkbox unless disabled or readonly.",
    },
  },
  semantics: {
    root: {
      element: "label",
      requiredAttributes: ["data-checked | data-unchecked", "data-indeterminate when mixed"],
    },
    input: {
      element: "input",
      requiredAttributes: ["type='checkbox'", "aria-checked"],
      activation: ["Space"],
      disabledPattern: "disabled + data-disabled",
    },
  },
  packageTypes: ["CheckboxChangeDetail"],
  constraints: [
    "Unchecked enabled boxes are transparent and show the composing parent surface. Checked, indeterminate, invalid-selected, and disabled boxes retain their semantic state fills; consumers must not patch background in a pattern.",
    "appearance defaults to neutral. neutral uses System selection; brand uses Brand action colors for checked and indeterminate controls. Focus, invalid, and disabled paint remain System-owned.",
    "Boolean interaction state and validation status are exposed through presence attributes, not is-* classes.",
    "The check glyph uses the Material Symbols 'check' ligature through .icon. Static markup puts the glyph in every indicator, checked or not, so the box can draw it whenever the input becomes checked.",
    "The box draws from the native input: :checked fills it and shows the glyph, :indeterminate (or a static aria-checked='mixed' on an unchecked input) draws the mixed line, :disabled the unavailable paint, and :focus-visible the keyboard ring. Static class markup therefore works before and without script, and a form posts the native value; n-checkbox keeps the input in step, so both draw the same. The data-checked, data-unchecked and data-indeterminate attributes stay as state hooks.",
    "Static markup used without script leaves aria-checked off a true/false input, so assistive technology reads the native checked state as it changes; only a static mixed input carries aria-checked='mixed'.",
    "The indeterminate mark is a CSS line inside the indicator; no extra glyph is required.",
    "When enabled, [data-invalid] with [data-checked] or [data-indeterminate] fills the box with --status-error and uses --foreground-inverse for the indicator. Disabled suppresses error paint and retains the checked/mixed indicator in unavailable colors.",
    "Select-all composition wraps n-checkbox controls in [data-checkbox-group] with one n-checkbox marked [data-checkbox-parent]. The parent derives checked / unchecked / indeterminate from its children. Activating an unchecked or mixed parent selects all editable children; activating a checked parent clears them. Disabled and readonly children retain their values. Groups without a parent keep independent checkboxes.",
    "Checkbox group layout direction is expressed as data-orientation='vertical' | 'horizontal' on [data-checkbox-group]; vertical is the default pattern. The direct option sizes select Size Relations for the group: options sit --spacing-24 apart in a column at every size and 6/8/10 apart on one line, with label-to-description metadata gaps 10/12/14. The question, or its help, sits the same --spacing-24 above the first option. Vertical groups can wrap each n-checkbox in n-field to retain individual validation; those Fields keep the same group cadence and their own error ownership.",
    "Select-all hierarchy uses layout, not a different checkbox shape: place [data-checkbox-parent] before its sibling controls. Vertical groups indent child controls by --spacing-24; horizontal groups put the parent on its own row above the choices. The indent carries the hierarchy, so the parent row keeps the same size-aware option rhythm in every selection state. Independent groups remain flat; no Divider is needed for this compact parent-child composition.",
    "Content roles (static label ink recorded, single owners): label and description describe this option. The option label keeps --foreground-default in every usable state; the unchecked box edge is the neutral boundary (border-a20 at rest and border-a60 throughout pointer or keyboard focus, including readonly). Checked, mixed, invalid, and disabled states keep their own boundary treatment. One checkbox is named and described by its own label and description, also inside Field, which adds only error, required, and disabled. A question above several checkboxes is the Field Set legend (or the legend of [data-checkbox-group]) with an optional group description directly below it and above the options; never repeat that group help on each option. Group questions use --foreground-default in every usable state; focus appears on the focused checkbox boundary.",
    "A visible option label and description use sizeRelations.compositions.singleContent, based on g12/body:16/body:16:dim3. The address scales both body slots and uses one body size for label and description, label → description gaps 10/12/14, and dim2 description ink; the Checkbox size branches paint each role's type, so an omitted size follows the nearest size context. A visually hidden or empty label keeps the accessible label and avoids a visible two-line composition gap.",
    "Option description composition: the description prop renders .checkbox-field[data-description] > .checkbox-content > .typography-composition with the label and description in separate visual lines.",
    "Option geometry: the control box is exactly one first option-label line tall (1cap where text-box trimming applies, otherwise 1lh) and centers its glyph in it, so the glyph centers on the first label line whether the label wraps or a description follows; a single line centers on the box. The row is as tall as its visible mark (at least the box), so a parent's gap is the visible gap; the native input is the 32px activation target and reaches past the row without taking layout space (target-size outset). Stack options at least 32px apart (pitch) so targets never overlap.",
    "Table composition keeps the structure native: n-table wraps table.data-table, header cells use scope='col', row headers use scope='row', and checkbox-only cells provide aria-label on the native input.",
    "showLabel is a presentation prop, not a variant axis; hiding the visible label must keep the label text in the DOM and preserve the 32×32px activation area.",
    "clickArea=control-and-label makes the checkbox and visible label one activation target; clickArea=control keeps the label as non-interactive text while the checkbox retains its minimum target size.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  events: [
    { name: "checkbox-change", detail: "{ checked: boolean; indeterminate: boolean }", description: "Fires when the checkbox state changes." },
  ],
  examples: [
    {
      id: "parent-surface",
      title: "Transparent unchecked box",
      group: "Composition",
      props: {},
      previewCustomElement: true,
      html: "<div style=\"display:grid;gap:var(--spacing-12);padding:var(--spacing-16);background:var(--background-dim2)\"><n-checkbox label=\"Worktree\"></n-checkbox><n-checkbox label=\"Selected\" checked></n-checkbox></div>",
      webComponentHtml: "<div style=\"display:grid;gap:var(--spacing-12);padding:var(--spacing-16);background:var(--background-dim2)\"><n-checkbox label=\"Worktree\"></n-checkbox><n-checkbox label=\"Selected\" checked></n-checkbox></div>",
    },
    {
      id: "default",
      title: "Checked",
      group: "Checkbox",
      props: { checked: "true", label: "Enable notifications" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-checked><input class=\"checkbox__native\" type=\"checkbox\" checked aria-checked=\"true\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Enable notifications</span></label>",
      webComponentHtml: "<n-checkbox checked label=\"Enable notifications\"></n-checkbox>",
    },
    {
      id: "indeterminate",
      title: "Indeterminate",
      group: "Checkbox",
      props: { indeterminate: "true", label: "Some files selected" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-indeterminate><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"mixed\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-indeterminate><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Some files selected</span></label>",
      webComponentHtml: "<n-checkbox indeterminate label=\"Some files selected\"></n-checkbox>",
    },
    {
      id: "hidden-label",
      title: "Visually hidden label",
      group: "Checkbox",
      props: { showLabel: "false", label: "Mark Draft the launch email complete" },
      html: "<label class=\"checkbox-field\" data-label-hidden><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"false\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label checkbox-label--visually-hidden\">Mark Draft the launch email complete</span></label>",
      webComponentHtml: "<n-checkbox label=\"Mark Draft the launch email complete\" show-label=\"false\"></n-checkbox>",
    },
    {
      id: "size-14",
      title: "Size 14",
      group: "Sizes",
      props: { size: "14", label: "Compact option" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"14\" data-unchecked><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"false\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Compact option</span></label>",
      webComponentHtml: "<n-checkbox size=\"14\" label=\"Compact option\"></n-checkbox>",
    },
    {
      id: "size-16",
      title: "Size 16",
      group: "Sizes",
      props: { size: "16", label: "Default option" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"false\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Default option</span></label>",
      webComponentHtml: "<n-checkbox size=\"16\" label=\"Default option\"></n-checkbox>",
    },
    {
      id: "size-18",
      title: "Size 18",
      group: "Sizes",
      props: { size: "18", label: "Large option" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"18\" data-unchecked><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"false\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Large option</span></label>",
      webComponentHtml: "<n-checkbox size=\"18\" label=\"Large option\"></n-checkbox>",
    },
    {
      id: "click-area-control",
      title: "Control only",
      group: "Click area",
      props: { clickArea: "control", label: "Label is not clickable" },
      html: "<span class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-click-area=\"control\" data-unchecked><input class=\"checkbox__native\" type=\"checkbox\" aria-label=\"Label is not clickable\" aria-checked=\"false\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Label is not clickable</span></span>",
      webComponentHtml: "<n-checkbox click-area=\"control\" label=\"Label is not clickable\"></n-checkbox>",
    },
    {
      id: "shape-round",
      title: "round",
      group: "Shape",
      props: { shape: "round", checked: "true", label: "Select this photo" },
      html: "<n-checkbox shape=\"round\" checked label=\"Select this photo\"></n-checkbox>",
      webComponentHtml: "<n-checkbox shape=\"round\" checked label=\"Select this photo\"></n-checkbox>",
    },
    {
      id: "floating",
      title: "floating",
      group: "Floating",
      props: { floating: "true", label: "Select blue-orb.webp", showLabel: "false", clickArea: "control" },
      html: "<n-checkbox floating label=\"Select blue-orb.webp\" show-label=\"false\" click-area=\"control\"></n-checkbox>",
      webComponentHtml: "<n-checkbox floating label=\"Select blue-orb.webp\" show-label=\"false\" click-area=\"control\"></n-checkbox>",
    },
    {
      id: "floating-round",
      title: "floating, round, checked",
      group: "Floating",
      props: { floating: "true", shape: "round", checked: "true", label: "Select pink-tulip.webp", showLabel: "false", clickArea: "control" },
      html: "<n-checkbox floating shape=\"round\" checked label=\"Select pink-tulip.webp\" show-label=\"false\" click-area=\"control\"></n-checkbox>",
      webComponentHtml: "<n-checkbox floating shape=\"round\" checked label=\"Select pink-tulip.webp\" show-label=\"false\" click-area=\"control\"></n-checkbox>",
    },
    {
      id: "description",
      title: "Description",
      group: "Checkbox",
      props: { checked: "true", label: "Accept terms and conditions", description: "By clicking this checkbox, you agree to the terms and conditions." },
      html: CHECKBOX_SINGLE_DESCRIPTION_EXAMPLE,
      webComponentHtml: "<n-checkbox name=\"terms-checkbox-desc\" checked label=\"Accept terms and conditions\" description=\"By clicking this checkbox, you agree to the terms and conditions.\"></n-checkbox>",
    },
    {
      id: "field-one-checkbox",
      title: "Field · one checkbox",
      group: "Content roles",
      props: { label: "I accept the terms", description: "Read the terms before continuing." },
      previewCustomElement: true,
      html: "<n-field error=\"Accept the terms to continue.\"><n-checkbox label=\"I accept the terms\" description=\"Read the terms before continuing.\" name=\"terms-field\"></n-checkbox></n-field>",
      webComponentHtml: "<n-field error=\"Accept the terms to continue.\"><n-checkbox label=\"I accept the terms\" description=\"Read the terms before continuing.\" name=\"terms-field\"></n-checkbox></n-field>",
    },
    {
      id: "question-group",
      title: "Question · checkbox group",
      group: "Content roles",
      props: { label: "Email" },
      previewCustomElement: true,
      html: "<fieldset class=\"field-set\" data-checkbox-group data-orientation=\"vertical\" aria-describedby=\"checkbox-question-description\"><legend class=\"field-legend\">Where should we reach you?</legend><p class=\"field-description\" id=\"checkbox-question-description\">Choose at least one channel.</p><n-checkbox checked label=\"Email\" description=\"Receipts and account notices.\"></n-checkbox><n-checkbox label=\"SMS\" description=\"Security codes only.\"></n-checkbox></fieldset>",
      webComponentHtml: "<fieldset class=\"field-set\" data-checkbox-group data-orientation=\"vertical\" aria-describedby=\"checkbox-question-description\"><legend class=\"field-legend\">Where should we reach you?</legend><p class=\"field-description\" id=\"checkbox-question-description\">Choose at least one channel.</p><n-checkbox checked label=\"Email\" description=\"Receipts and account notices.\"></n-checkbox><n-checkbox label=\"SMS\" description=\"Security codes only.\"></n-checkbox></fieldset>",
    },
    {
      id: "table",
      title: "Table",
      group: "Composition",
      props: { checked: "true", label: "Team member selection" },
      previewCustomElement: true,
      html: "<div class=\"data-table-scroll\" data-width=\"content\" data-size=\"14\"><table class=\"data-table data-table--selection\" aria-label=\"Team member selection\"><thead><tr><th class=\"data-table__select\" scope=\"col\"><label class=\"checkbox-field\" for=\"checkbox-table-select-all\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" id=\"checkbox-table-select-all\" name=\"checkbox-table-select-all\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select all rows\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></th><th class=\"data-table__name\" scope=\"col\">Name</th><th class=\"data-table__email\" scope=\"col\">Email</th><th class=\"data-table__role\" scope=\"col\">Role</th></tr></thead><tbody><tr data-selected><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"checkbox-table-row-1\"><span class=\"checkbox\" data-size=\"16\" data-checked><input class=\"checkbox__native\" id=\"checkbox-table-row-1\" name=\"checkbox-table-row-1\" type=\"checkbox\" checked aria-checked=\"true\" aria-label=\"Select Sarah Chen\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Sarah Chen</th><td class=\"data-table__email\">sarah.chen@example.com</td><td class=\"data-table__role\">Admin</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"checkbox-table-row-2\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" id=\"checkbox-table-row-2\" name=\"checkbox-table-row-2\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Marcus Rodriguez\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Marcus Rodriguez</th><td class=\"data-table__email\">marcus.rodriguez@example.com</td><td class=\"data-table__role\">User</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"checkbox-table-row-3\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" id=\"checkbox-table-row-3\" name=\"checkbox-table-row-3\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Priya Patel\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Priya Patel</th><td class=\"data-table__email\">priya.patel@example.com</td><td class=\"data-table__role\">User</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"checkbox-table-row-4\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" id=\"checkbox-table-row-4\" name=\"checkbox-table-row-4\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select David Kim\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">David Kim</th><td class=\"data-table__email\">david.kim@example.com</td><td class=\"data-table__role\">Editor</td></tr></tbody></table></div>",
      webComponentHtml: "<n-table width=\"content\" size=\"14\"><table class=\"data-table data-table--selection\" aria-label=\"Team member selection\"><thead><tr><th class=\"data-table__select\" scope=\"col\"><label class=\"checkbox-field\" for=\"checkbox-table-select-all\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" id=\"checkbox-table-select-all\" name=\"checkbox-table-select-all\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select all rows\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></th><th class=\"data-table__name\" scope=\"col\">Name</th><th class=\"data-table__email\" scope=\"col\">Email</th><th class=\"data-table__role\" scope=\"col\">Role</th></tr></thead><tbody><tr data-selected><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"checkbox-table-row-1\"><span class=\"checkbox\" data-size=\"16\" data-checked><input class=\"checkbox__native\" id=\"checkbox-table-row-1\" name=\"checkbox-table-row-1\" type=\"checkbox\" checked aria-checked=\"true\" aria-label=\"Select Sarah Chen\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Sarah Chen</th><td class=\"data-table__email\">sarah.chen@example.com</td><td class=\"data-table__role\">Admin</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"checkbox-table-row-2\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" id=\"checkbox-table-row-2\" name=\"checkbox-table-row-2\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Marcus Rodriguez\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Marcus Rodriguez</th><td class=\"data-table__email\">marcus.rodriguez@example.com</td><td class=\"data-table__role\">User</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"checkbox-table-row-3\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" id=\"checkbox-table-row-3\" name=\"checkbox-table-row-3\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Priya Patel\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Priya Patel</th><td class=\"data-table__email\">priya.patel@example.com</td><td class=\"data-table__role\">User</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"checkbox-table-row-4\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" id=\"checkbox-table-row-4\" name=\"checkbox-table-row-4\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select David Kim\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">David Kim</th><td class=\"data-table__email\">david.kim@example.com</td><td class=\"data-table__role\">Editor</td></tr></tbody></table></n-table>",
    },
    {
      id: "disabled",
      title: "Disabled",
      group: "States",
      props: { disabled: "true", label: "Unavailable option" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-unchecked data-disabled><input class=\"checkbox__native\" type=\"checkbox\" disabled aria-checked=\"false\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Unavailable option</span></label>",
      webComponentHtml: "<n-checkbox disabled label=\"Unavailable option\"></n-checkbox>",
    },
    {
      id: "invalid",
      title: "Invalid",
      group: "Status",
      props: { invalid: "true", label: "Accept the terms" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-unchecked data-invalid><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"false\" aria-invalid=\"true\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Accept the terms</span></label>",
      webComponentHtml: "<n-checkbox label=\"Accept the terms\" invalid></n-checkbox>",
    },
    {
      id: "invalid-checked",
      title: "Invalid · Checked",
      group: "Status",
      props: { checked: "true", invalid: "true", label: "Required and invalid" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-checked data-invalid><input class=\"checkbox__native\" type=\"checkbox\" checked aria-checked=\"true\" aria-invalid=\"true\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Required and invalid</span></label>",
      webComponentHtml: "<n-checkbox checked invalid label=\"Required and invalid\"></n-checkbox>",
    },
    {
      id: "invalid-indeterminate",
      title: "Invalid · Indeterminate",
      group: "Status",
      props: { indeterminate: "true", invalid: "true", label: "Partial and invalid" },
      html: "<label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-indeterminate data-invalid><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"mixed\" aria-invalid=\"true\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-indeterminate><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Partial and invalid</span></label>",
      webComponentHtml: "<n-checkbox indeterminate invalid label=\"Partial and invalid\"></n-checkbox>",
    },
    {
      id: "tree",
      title: "Vertical",
      group: "Group",
      props: { label: "Notification preferences", orientation: "vertical" },
      html: "<fieldset class=\"field-set\" data-checkbox-group data-orientation=\"vertical\" aria-describedby=\"checkbox-tree-description\"><legend class=\"field-legend\">Notification preferences</legend><p class=\"field-description\" id=\"checkbox-tree-description\">Choose every channel that may reach you.</p><label class=\"checkbox-field\" data-checkbox-parent><span class=\"checkbox\" data-size=\"16\" data-indeterminate><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"mixed\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-indeterminate><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">All notifications</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-checked><input class=\"checkbox__native\" type=\"checkbox\" checked aria-checked=\"true\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Email</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"false\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Push</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-checked><input class=\"checkbox__native\" type=\"checkbox\" checked aria-checked=\"true\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">SMS</span></label></fieldset>",
      webComponentHtml: "<fieldset class=\"field-set\" data-checkbox-group data-orientation=\"vertical\" aria-describedby=\"checkbox-tree-description\"><legend class=\"field-legend\">Notification preferences</legend><p class=\"field-description\" id=\"checkbox-tree-description\">Choose every channel that may reach you.</p><n-checkbox indeterminate label=\"All notifications\" data-checkbox-parent></n-checkbox><n-checkbox checked label=\"Email\"></n-checkbox><n-checkbox label=\"Push\"></n-checkbox><n-checkbox checked label=\"SMS\"></n-checkbox></fieldset>",
    },
    {
      id: "horizontal",
      title: "Horizontal",
      group: "Group",
      props: { label: "Delivery channels", orientation: "horizontal" },
      html: "<fieldset class=\"field-set\" data-checkbox-group data-orientation=\"horizontal\" aria-describedby=\"checkbox-channels-description\"><legend class=\"field-legend\">Delivery channels</legend><p class=\"field-description\" id=\"checkbox-channels-description\">Standard message rates apply to SMS.</p><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-checked><input class=\"checkbox__native\" type=\"checkbox\" checked aria-checked=\"true\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Email</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-unchecked><input class=\"checkbox__native\" type=\"checkbox\" aria-checked=\"false\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Push</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\" data-checked><input class=\"checkbox__native\" type=\"checkbox\" checked aria-checked=\"true\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">SMS</span></label></fieldset>",
      webComponentHtml: "<fieldset class=\"field-set\" data-checkbox-group data-orientation=\"horizontal\" aria-describedby=\"checkbox-channels-description\"><legend class=\"field-legend\">Delivery channels</legend><p class=\"field-description\" id=\"checkbox-channels-description\">Standard message rates apply to SMS.</p><n-checkbox checked label=\"Email\"></n-checkbox><n-checkbox label=\"Push\"></n-checkbox><n-checkbox checked label=\"SMS\"></n-checkbox></fieldset>",
    },
    {
      id: "without-script",
      title: "Without script",
      group: "Static markup",
      previewLabel: "native states",
      props: { checked: "true", label: "Send me the newsletter" },
      html: "<form aria-label=\"Sign up\"><fieldset class=\"field-set\" data-checkbox-group data-orientation=\"vertical\"><legend class=\"field-legend\">Before you sign up</legend><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\"><input class=\"checkbox__native\" type=\"checkbox\" name=\"terms\" value=\"yes\" required><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\"><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">I accept the terms</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\"><input class=\"checkbox__native\" type=\"checkbox\" name=\"newsletter\" value=\"yes\" checked><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\"><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Send me the newsletter</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\"><input class=\"checkbox__native\" type=\"checkbox\" name=\"topics\" value=\"all\" aria-checked=\"mixed\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\"><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">All topics (some chosen)</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\"><input class=\"checkbox__native\" type=\"checkbox\" name=\"early-access\" value=\"yes\" disabled><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\"><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Early access (full)</span></label><label class=\"checkbox-field\"><span class=\"checkbox\" data-size=\"16\"><input class=\"checkbox__native\" type=\"checkbox\" name=\"account-email\" value=\"yes\" checked disabled><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\"><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span><span class=\"checkbox-label\">Account email (always on)</span></label></fieldset></form>",
      webComponentHtml: "<div class=\"no-script-frames\"><iframe class=\"no-script-frame\" data-block-size=\"320\" title=\"Checkbox without script, Light\" srcdoc=\"&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;light&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Checkbox without script, Light&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;form aria-label=&quot;Sign up&quot;&gt;&lt;fieldset class=&quot;field-set&quot; data-checkbox-group data-orientation=&quot;vertical&quot;&gt;&lt;legend class=&quot;field-legend&quot;&gt;Before you sign up&lt;/legend&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;terms&quot; value=&quot;yes&quot; required&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;I accept the terms&lt;/span&gt;&lt;/label&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;newsletter&quot; value=&quot;yes&quot; checked&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;Send me the newsletter&lt;/span&gt;&lt;/label&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;topics&quot; value=&quot;all&quot; aria-checked=&quot;mixed&quot;&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;All topics (some chosen)&lt;/span&gt;&lt;/label&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;early-access&quot; value=&quot;yes&quot; disabled&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;Early access (full)&lt;/span&gt;&lt;/label&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;account-email&quot; value=&quot;yes&quot; checked disabled&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;Account email (always on)&lt;/span&gt;&lt;/label&gt;&lt;/fieldset&gt;&lt;/form&gt;&lt;/body&gt;&lt;/html&gt;\"></iframe><iframe class=\"no-script-frame\" data-block-size=\"320\" title=\"Checkbox without script, Dark\" srcdoc=\"&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;dark&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Checkbox without script, Dark&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;form aria-label=&quot;Sign up&quot;&gt;&lt;fieldset class=&quot;field-set&quot; data-checkbox-group data-orientation=&quot;vertical&quot;&gt;&lt;legend class=&quot;field-legend&quot;&gt;Before you sign up&lt;/legend&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;terms&quot; value=&quot;yes&quot; required&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;I accept the terms&lt;/span&gt;&lt;/label&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;newsletter&quot; value=&quot;yes&quot; checked&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;Send me the newsletter&lt;/span&gt;&lt;/label&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;topics&quot; value=&quot;all&quot; aria-checked=&quot;mixed&quot;&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;All topics (some chosen)&lt;/span&gt;&lt;/label&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;early-access&quot; value=&quot;yes&quot; disabled&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;Early access (full)&lt;/span&gt;&lt;/label&gt;&lt;label class=&quot;checkbox-field&quot;&gt;&lt;span class=&quot;checkbox&quot; data-size=&quot;16&quot;&gt;&lt;input class=&quot;checkbox__native&quot; type=&quot;checkbox&quot; name=&quot;account-email&quot; value=&quot;yes&quot; checked disabled&gt;&lt;span class=&quot;checkbox__box&quot; aria-hidden=&quot;true&quot;&gt;&lt;span class=&quot;checkbox__indicator&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;check&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;/span&gt;&lt;span class=&quot;checkbox-label&quot;&gt;Account email (always on)&lt;/span&gt;&lt;/label&gt;&lt;/fieldset&gt;&lt;/form&gt;&lt;/body&gt;&lt;/html&gt;\"></iframe></div>",
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", checked: "true" },
      html: "<n-checkbox appearance=\"brand\" label=\"Notifications\" checked></n-checkbox>",
      webComponentHtml: "<n-checkbox appearance=\"brand\" label=\"Notifications\" checked></n-checkbox>",
    },
  ],
});

export type CheckboxChangeDetail = {
  checked: boolean;
  indeterminate: boolean;
};

let checkboxIdCounter = 0;

export class NCheckbox extends NanaosElement {
  static readonly tag = "n-checkbox";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property() label = "Enable notifications";
  @property({ type: Boolean, attribute: "show-label" }) showLabel = true;
  @property() description = "";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ attribute: "click-area", reflect: true }) clickArea: "control-and-label" | "control" = "control-and-label";
  @property({ reflect: true }) shape: "rectangle" | "round" = "rectangle";
  /** A small floating surface: larger, filled, with a 1px edge, to stand over a picture. */
  @property({ type: Boolean, reflect: true }) floating = false;
  @property({ type: Boolean, reflect: true }) checked = false;
  @property({ type: Boolean, reflect: true }) indeterminate = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: "read-only", reflect: true }) readOnly = false;
  @property({ type: Boolean, reflect: true }) required = false;
  @property({ type: Boolean, reflect: true }) invalid = false;
  @property() name = "";
  @property() value = "on";

  private inputId = `n-checkbox-${++checkboxIdCounter}`;
  private inputElement: HTMLInputElement | null = null;
  private ariaReferences = new OwnedAriaReferences();
  private renderedReferences: AriaReferenceMap = {};

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (this.hasUpdated && changed.has("indeterminate")) this.syncIndeterminate();
  }

  // Every render (first load and each update) re-syncs the native mixed
  // state and the select-all group after the aria references.
  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.ariaReferences.sync(this.inputElement, this.renderedReferences);
    this.syncIndeterminate();
    this.syncGroup();
  }

  private syncGroup(selectAll?: boolean): void {
    const group = this.host.closest("[data-checkbox-group]");
    if (!group) return;
    const controls = Array.from(group.querySelectorAll<HTMLElement & Pick<NCheckbox, "checked" | "indeterminate" | "disabled" | "readOnly">>("n-checkbox"))
      .filter((control) => control.closest("[data-checkbox-group]") === group);
    const parent = controls.find((control) => control.hasAttribute("data-checkbox-parent"));
    if (!parent) return;
    const children = controls.filter((control) => control !== parent);
    // Wait for every custom element to initialize its public properties.
    if (children.some((control) => typeof control.checked !== "boolean")) return;
    if (parent === this.host && selectAll !== undefined) {
      children.forEach((control) => {
        if (control.disabled || control.readOnly || control.querySelector("input")?.matches(":disabled")) return;
        control.checked = selectAll;
        control.indeterminate = false;
      });
    }
    const allChecked = children.length > 0 && children.every((control) => control.checked && !control.indeterminate);
    const someChecked = children.some((control) => control.checked || control.indeterminate);
    const mixed = someChecked && !allChecked;
    // Only write changed props: each member also synchronizes after rendering.
    if (parent.checked !== allChecked) parent.checked = allChecked;
    if (parent.indeterminate !== mixed) parent.indeterminate = mixed;
  }

  syncIndeterminate(): void {
    const input = this.host.querySelector<HTMLInputElement>(".checkbox__native");
    if (input) {
      // A select-all activation can remain mixed when a child is protected.
      // Restore the native toggle even when the rendered checked prop is unchanged.
      input.checked = this.checked && !this.indeterminate;
      input.indeterminate = this.indeterminate;
    }
  }

  private rootAttrs(): Record<string, string> {
    const attrs: Record<string, string> = {};
    attrs[this.checked ? "data-checked" : "data-unchecked"] = "";
    if (this.indeterminate) attrs["data-indeterminate"] = "";
    if (this.disabled) attrs["data-disabled"] = "";
    if (this.readOnly) attrs["data-readonly"] = "";
    if (this.required) attrs["data-required"] = "";
    if (this.invalid) attrs["data-invalid"] = "";
    if (this.shape === "round") attrs["data-shape"] = "round";
    if (this.floating) attrs["data-floating"] = "";
    return attrs;
  }

  private handleClick = (event: MouseEvent): void => {
    if (!this.readOnly) return;
    event.preventDefault();
  };

  private handleChange = (event: Event): void => {
    if (this.disabled || this.readOnly) {
      event.preventDefault();
      return;
    }
    const input = event.target as HTMLInputElement;
    this.checked = input.checked;
    this.indeterminate = false;
    this.syncGroup(this.checked);
    this.emit<CheckboxChangeDetail>("checkbox-change", { checked: this.checked, indeterminate: this.indeterminate });
  };

  render() {
    const checked = this.checked && !this.indeterminate;
    const ariaChecked = this.indeterminate ? "mixed" : String(checked);
    const attrs = this.rootAttrs();
    const labelClasses = ["checkbox-label"];
    if (!this.showLabel) labelClasses.push("checkbox-label--visually-hidden");
    // An omitted size writes no copy on .checkbox, so CSS reads the context.
    const size = this.size == null ? undefined : ["14", "16", "18"].includes(this.size) ? this.size : "16";
    const normalizedClickArea = this.clickArea === "control" ? "control" : "control-and-label";
    // Content contract: the label names the input; the optional
    // description stays out of the name even inside the wrapping <label>.
    const description = contentText(this.description);
    const hasLabel = Boolean(contentText(this.label));
    const labelId = `${this.inputId}-label`;
    const descriptionId = `${this.inputId}-description`;
    // The option label always names the input, so a Field question can lead it
    // (Field label, then option label) and help never joins the name.
    this.renderedReferences = {
      "aria-labelledby": [hasLabel && labelId],
      "aria-describedby": [description && descriptionId],
    };
    // rootAttrs() lands on both the control span and the indicator.
    const checkbox = html`<span class="checkbox" data-size=${ifDefined(size)} data-click-area=${normalizedClickArea} data-shape=${ifDefined(attrs["data-shape"])} data-floating=${ifDefined(attrs["data-floating"])} data-checked=${ifDefined(attrs["data-checked"])} data-unchecked=${ifDefined(attrs["data-unchecked"])} data-indeterminate=${ifDefined(attrs["data-indeterminate"])} data-disabled=${ifDefined(attrs["data-disabled"])} data-readonly=${ifDefined(attrs["data-readonly"])} data-required=${ifDefined(attrs["data-required"])} data-invalid=${ifDefined(attrs["data-invalid"])}><input class="checkbox__native" id=${this.inputId} type="checkbox" name=${ifDefined(this.name || undefined)} .value=${this.value} .checked=${checked} ?disabled=${this.disabled} ?required=${this.required} aria-label=${ifDefined(normalizedClickArea === "control" ? this.label : undefined)} aria-checked=${ariaChecked} aria-readonly=${ifDefined(this.readOnly ? "true" : undefined)} aria-invalid=${ifDefined(this.invalid ? "true" : undefined)} ${ref((element) => {
      this.inputElement = (element as HTMLInputElement | undefined) ?? null;
    })} @click=${this.handleClick} @change=${this.handleChange}><span class="checkbox__box" aria-hidden="true" data-focus-ring-proxy><span class="checkbox__indicator" data-checked=${ifDefined(attrs["data-checked"])} data-unchecked=${ifDefined(attrs["data-unchecked"])} data-indeterminate=${ifDefined(attrs["data-indeterminate"])} data-disabled=${ifDefined(attrs["data-disabled"])} data-readonly=${ifDefined(attrs["data-readonly"])} data-required=${ifDefined(attrs["data-required"])} data-invalid=${ifDefined(attrs["data-invalid"])}>${!this.indeterminate ? html`<span class="icon" aria-hidden="true">check</span>` : nothing}</span></span></span>`;

    const label = html`<span class=${labelClasses.join(" ")} id=${ifDefined(hasLabel ? labelId : undefined)}>${this.label}</span>`;
    const textContent = (() => {
      if (description && hasLabel && this.showLabel) {
        // The roles stay in the markup and the size branches paint each role's
        // type. An explicit size keeps its resolved address and gaps; an
        // omitted one leaves the gaps to CSS, which reads the context.
        const composition = size === undefined ? undefined : resolveTextCompositionSize(CHECKBOX_SINGLE_CONTENT_SIZE, size);
        // Roles and inks are the same at every size.
        const [labelSlot, descriptionSlot] = (composition ?? resolveTextCompositionSize(CHECKBOX_SINGLE_CONTENT_SIZE, CHECKBOX_SINGLE_CONTENT_SIZE.baseSize)).slots;
        const gap = composition?.gap;
        return html`<span class="checkbox-content typography-composition" data-gap=${ifDefined(gap)} data-composition-id=${ifDefined(composition?.id)}><span class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap=${ifDefined(gap)} data-composition-wrap-gap=${ifDefined(gap)}><span class="checkbox-label" id=${labelId} data-composition-role=${labelSlot.role} data-composition-slot="composition-item-1" data-composition-foreground=${labelSlot.foreground}>${this.label}</span></span><span class="typography-composition__line" data-composition-line="1" data-composition-gap-before=${ifDefined(gap)} data-composition-inline-gap=${ifDefined(gap)} data-composition-wrap-gap=${ifDefined(gap)}><span class="checkbox-description" id=${descriptionId} data-composition-role=${descriptionSlot.role} data-composition-slot="composition-item-2" data-composition-foreground=${descriptionSlot.foreground}>${description}</span></span></span>`;
      }
      if (description) {
        return html`<span class="checkbox-content">${label}<span class="checkbox-description" id=${descriptionId}>${description}</span></span>`;
      }
      return label;
    })();

    // Lit cannot switch a tag in place: the control click area renders a
    // <span>, the default a <label> wired to the input.
    return normalizedClickArea === "control"
      ? html`<span class="checkbox-field" data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} data-label-hidden=${ifDefined(this.showLabel ? undefined : "")} data-description=${ifDefined(description ? "" : undefined)}>${checkbox}${textContent}</span>`
      : html`<label class="checkbox-field" data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} for=${this.inputId} data-label-hidden=${ifDefined(this.showLabel ? undefined : "")} data-description=${ifDefined(description ? "" : undefined)}>${checkbox}${textContent}</label>`;
  }
}
