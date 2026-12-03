import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { OwnedAriaReferences, contentText, type AriaReferenceMap } from "../../capabilities/interaction/owned-aria-references";
import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";
import { installDismiss, type DismissHandle } from "../../capabilities/overlay/dismiss";
import { validationLanguage, validationMessage } from "../../capabilities/interaction/validation-messages.mjs";
import { takesFocusAfterSubmission, watchSubmissions } from "../../capabilities/interaction/form-submission.mjs";
import {
  anchorPositionStyle,
  observeAnchorLayout,
  isEmptyPositionStyle,
  samePositionStyle,
  type OverlayPositionStyle,
} from "../../capabilities/overlay/positioning";

type SelectItem = {
  label: string;
  value: string;
};

// Structured option input for framework consumers (React passes an array; HTML
// can pass a JSON string). Preferred over the `items` string, which is the
// simple HTML fallback and breaks on labels/values containing ":" or "|".
export type SelectOption = {
  label: string;
  value?: string;
  disabled?: boolean;
};

export type SelectChangeDetail = {
  value: string;
  label: string;
};

const SELECT_DEFAULT_ITEMS = "Apple:apple|Banana:banana|Orange:orange|Mango:mango";
const SELECT_DEFAULT_SURFACE: ContainerStyle = "outlined";

let selectIdCounter = 0;

// A filter form that works as a native form. The first Select holds an authored
// native select and waits to hydrate (defer-hydration), so it shows what the
// page looks like before the script runs; the catalog page's Run the script
// button releases it (page-scripts.mjs). The second Select has no native
// markup: the component renders its form control. Filter and Reset each hold
// an authored native button and wait the same way, so the form submits and
// resets before the script. The build reads these top-level const string
// literals statically.
const SELECT_NATIVE_FORM = `<form class="select-demo-form" method="get" action="#filtered" data-select-demo="native-form"><n-select label="Status" defer-hydration><select name="status" aria-label="Status"><option value="">Any status</option><option value="draft" selected>Draft</option><option value="published">Published</option><option value="archived" disabled>Archived</option></select></n-select><n-select label="Section" name="section" required placeholder="Choose a section" items="Guides:guides|Notes:notes|News:news"></n-select><n-button-group gap="8" label="Form actions"><n-button type="submit" size="14" defer-hydration><button type="submit">Filter</button></n-button><n-button type="reset" size="14" surface="outlined" defer-hydration><button type="reset">Reset</button></n-button><n-button type="button" size="14" surface="outlined" data-demo-upgrade><span class="button__label">Run the script</span></n-button></n-button-group></form>`;

const selectRecipe = defineRecipe({
  name: "Select",
  slug: "select",
  reconciliation: {
    signals: ["select", "picker", "dropdown-select", "listbox"],
  },
  tag: "n-select",
  description: "Button-triggered listbox for selecting one predefined value.",
  version: "3.0.0",
  source: "src/components/select/select.recipe.ts",
  summary:
    "Trigger and listbox for keyboard-accessible single-option selection. Hover and focus emphasize the control boundary. The label keeps a steady color whether the control supplies it or Field supplies it.",
  props: [
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size; padding and internal spacing grow with the selected size. An omitted size follows the nearest size context, else 16." },
    { name: "surface", attribute: "surface", type: [...CONTAINER_STYLE_TRANSPARENT_VALUES], default: SELECT_DEFAULT_SURFACE, description: "Listbox surface. Outlined is the Select default; elevated adds a soft shadow and transparent removes the popup frame." },
    { name: "label", type: "string", default: "Choose a fruit", description: "Visible field label." },
    { name: "ariaLabel", type: "string", default: "", description: "Accessible name for the trigger and listbox when the visible label is blank. Set with aria-label in HTML." },
    { name: "items", type: "string", default: "Apple:apple|Banana:banana|Orange:orange|Mango:mango", description: "Pipe-separated label:value items. Simple HTML fallback; breaks on labels/values containing ':' or '|' — use options for those." },
    { name: "options", type: "Array<{ label: string; value?: string; disabled?: boolean }>", default: [], description: "Structured options for framework consumers — React passes an array, HTML can pass a JSON string. When non-empty it takes precedence over items. Each option's value defaults to a slug of its label; disabled adds it to the disabled set." },
    { name: "placeholder", type: "string", default: "Select an option", description: "Placeholder text when no value is selected." },
    { name: "value", type: "string", default: "", description: "Selected item value." },
    { name: "defaultValue", type: "string", default: "", description: "Initial selected value or label. The matching option carries data-default." },
    { name: "name", type: "string", default: "", description: "Form field name. The value submits under it through the native select inside the host: the one the author wrote there, or the one the component renders. An authored select's own name is used when this is blank." },
    { name: "required", type: "boolean", default: false, systemIndex: true, description: "Require a choice before the form submits. Forwarded to the native select inside, so the form's own validation blocks the submission; the Select then shows the browser's message as its supporting text, marks the trigger invalid and takes focus when it is the first invalid control. An authored select's required attribute turns it on." },
    { name: "description", type: "string", default: "", description: "Optional help that describes the choice. Rendered below the label and before the trigger, and connected as the trigger's accessible description. Blank or whitespace-only values render nothing." },
    { name: "supporting", type: "string", default: "", description: "Optional supporting text. While invalid it is the validation message, rendered after description. Otherwise it is help text used only when description is blank." },
    { name: "disabledItems", type: "string", default: "", description: "Comma-separated disabled item values." },
    { name: "open", type: "boolean", default: false, description: "Whether the listbox popup is open." },
    { name: "invalid", type: "boolean", default: false, description: "Mark the trigger invalid." },
    { name: "disabled", type: "boolean", default: false, description: "Disable the trigger." },
    { name: "readOnly", type: "boolean", default: false, systemIndex: true, description: "Shows and submits the value while the listbox does not open: the trigger stays focusable, is announced as read-only (aria-readonly) and takes no click, key or typeahead change. It paints state-readonly-background and keeps the resting edge, as a read-only Input does, and the chevron hides, since nothing opens. A read-only field is not checked by the form's validation." },
  ],
  sizeRelations: {
  "axis": "size",
  "anchor": "textTypography",
  "relations": {
      rectangleRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Default rectangular corners follow size; explicit radius, round shapes, and joined interior corners retain their own geometry.",
      },
      "frame": {
        "kind": "semantic-token",
        "family": "dimension",
        "progression": "strict",
        "values": { "14": "--dimension-32", "16": "--dimension-40", "18": "--dimension-44" }
      },
    "textTypography": {
      "kind": "typography-style",
      "family": "body",
      "progression": "strict",
      "values": {
        "14": "body-14-style",
        "16": "body-16-style",
        "18": "body-18-style"
      }
    },
    "contentGap": {
      "kind": "semantic-token",
      "family": "spacing",
      "progression": "strict",
      "values": {
        "14": "--spacing-6",
        "16": "--spacing-8",
        "18": "--spacing-10"
      },
      "note": "Outer grid row gap for metadata and supporting text; the label block uses additional semantic margins to keep its control boundary fixed."
    },
    "labelControlGap": {
      "kind": "semantic-token",
      "family": "spacing",
      "progression": "nondecreasing",
      "values": {
        "14": "--spacing-14",
        "16": "--spacing-14",
        "18": "--spacing-14"
      },
      "note": "The visible label block, including an optional description, sits 14px above the trigger at every public size."
    }
  },
  "invariants": {
    "activationTarget": "--target-size-32"
  },
  context: {
    participates: true,
    fallback: "16",
    governs: "the select: label, description, trigger frame and text, popup and option rectangles, and supporting text",
    markers: ['.select[data-size="{size}"]'],
  },
},
  variants: { size: ["14", "16", "18"],
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    state: ["closed", "open"],
  },
  playgroundDefaults: { surface: SELECT_DEFAULT_SURFACE },
  defaults: { size: "16",
    surface: SELECT_DEFAULT_SURFACE,
    label: "Choose a fruit",
    ariaLabel: "",
    items: "Apple:apple|Banana:banana|Orange:orange|Mango:mango",
    placeholder: "Select an option",
    value: "",
    defaultValue: "",
    description: "",
    open: "false",
    invalid: "false",
    disabled: "false",
    readOnly: "false",
  },
  // Open examples overlay what follows them; keep the clickable Interaction
  // example ahead of the always-open State and Composition previews.
  previewGroupOrder: ["Select", "Interaction", "States", "Composition"],
  slots: [
    {
      name: "default",
      description: "Optional authored native select element, with its option elements, as the host's child; give it a name and an aria-label. Before the script runs, and without it, that select is the control: it shows, submits, resets and validates as any native select. Once the host renders it stays the form control, in place and out of sight, and its options, name, selected value, required and disabled state become the Select's.",
      className: "select__native",
      element: "select",
    },
    {
      name: "item",
      description: "Selectable row in static markup using .select__item with role='option'.",
      className: "select__item",
      element: "button",
    },
    {
      name: "label",
      description: "Option-group label in static markup using .select__label-row.",
      className: "select__label-row",
      element: "div",
    },
    {
      name: "separator",
      description: "Visual divider between option groups using .select__separator.",
      className: "select__separator",
      element: "div",
    },
  ],
  tokens: {},
  previewCss: `
.preview-table {
  overflow: visible;
}

.data-table__preview-items:has(.select[data-open]),
.data-table__preview-items:has(.select[data-open]) {
  align-items: flex-start;
  min-block-size: var(--container-320);
}

.select-demo-form {
  display: grid;
  gap: var(--spacing-24);
  inline-size: var(--container-320);
  max-inline-size: var(--container-full);
}
  `,
  states: ["closed", "open", "selected", "highlighted", "focus-visible", "invalid", "disabled", "read-only"],
  capabilities: {
    surface: {
      containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY,
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        selector: ".select__item",
        states: ["selected", "hover", "pressing", "disabled"],
        selection: "data-selected is the committed value; the check marker persists during highlighted navigation.",
        validation: "The trigger error border is independent of its standard keyboard focus ring.",
      },
    },
    interaction: {
      nativeControl: "button",
      roles: ["combobox", "listbox", "option"],
      keyboard: ["Enter", "Space", "ArrowDown", "ArrowUp", "Home", "End", "Escape", "Typeahead"],
      event: "select-change",
      stateSync: [
        "data-open",
        "data-popup-open",
        "data-selected",
        "data-highlighted",
        "data-invalid",
        "data-disabled",
        "data-readonly",
        "aria-expanded",
        "aria-controls",
        "aria-selected",
        "aria-invalid",
        "aria-readonly",
      ],
    },
    overlay: {
      positioning: {
        strategy: "fixed",
        anchor: "trigger",
        placement: "bottom-start",
        matchWidth: true,
        firstFrame: "measure-before-open",
      },
      dismiss: { escapeKey: true, outsidePress: true },
      modal: false,
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Visible trigger is a native button with role='combobox', aria-haspopup='listbox', aria-expanded, and aria-controls; its accessible name comes from the visible field label or, when that label is blank, aria-label.",
      "Popup listbox is labelled by the visible field label or, when that label is blank, by aria-label.",
      "Items use role='option' and aria-selected.",
      "Disabled options use aria-disabled='true' and [data-disabled].",
      "A read-only trigger stays a focusable native button with aria-readonly='true': it keeps its name, value and description, Enter, Space, the arrow keys, typeahead and a click do not open the listbox or change the value, and Tab moves on.",
      "Invalid triggers retain the error border while keyboard focus uses the independent standard focus ring.",
      "Description and the validation message are connected to the trigger with aria-describedby in that order. The control adds and removes only its own references and preserves Field or consumer references.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "trigger.Enter": "Open the listbox.",
      "trigger.Space": "Open the listbox.",
      "trigger.ArrowDown": "Open the listbox and highlight the next option.",
      "listbox.ArrowDown": "Move to the next enabled option.",
      "listbox.ArrowUp": "Move to the previous enabled option.",
      "listbox.Home": "Move to the first enabled option.",
      "listbox.End": "Move to the last enabled option.",
      "listbox.Enter": "Commit the highlighted option.",
      "listbox.Escape": "Close and return focus to the trigger.",
      "trigger.Typeahead": "Type a label or value prefix to select the first matching enabled option.",
      "listbox.Typeahead": "Type a label or value prefix to highlight the first matching enabled option.",
    },
  },
  packageTypes: ["SelectChangeDetail", "SelectOption"],
  constraints: [
    "The enabled trigger paints the Surface field candidate at rest, hover, focus, while open and read-only: background-default in Light, one rung (4 L) over the composing rung in Dark. Disabled keeps its semantic fill. The floating listbox retains its own opaque surface.",
    "Use Select for closed predefined choices. Use Combobox when filtering/searching is required.",
    "Content contract: label names the trigger by default; when label is blank, ariaLabel (aria-label in HTML) names the trigger and listbox. Optional description is help. Blank description renders no node, spacing, or reference. description wins over non-validation supporting; while invalid, supporting remains the validation message after the description.",
    "Select owns a single committed value, form participation through a native select inside the host, disabled item handling, listbox option navigation, and label/value typeahead.",
    "Form participation is a real native select element inside the host, never a hidden input: the trigger and the listbox are the interface, and the native select (visually hidden, out of the tab order, aria-hidden) carries the value. It joins FormData under name, a form reset returns it and the Select to the value the field started with, and required blocks the form's submission through native constraint validation: the Select then shows its own words under the trigger, in the page's language (the nearest lang attribute; English, marked with its lang, where the Select has no words in that language), never the browser's message, which follows the browser's language, and the product's supporting words win over them. The component renders it when name or required is set; with neither the Select holds no form control. An empty first option stands for no choice, so an unset Select still submits an empty value under its name, as a native select does: the server reads an empty value as no choice. A read-only Select submits its value too; its native select drops required while read-only, so the form's validation passes it, as it passes a read-only input.",
    "An authored native select element as the host's child is that control from the first paint: without script, or before it runs, it is a working native select in the trigger's frame at the host's size, with the trigger's chevron, and the host's label attribute shown as text above it where the rendered label will stand, so nothing moves on upgrade. That text is not the control's name: the authored select carries an aria-label with the same words. A validation message before the script is the browser's own, in the browser's language. A host with no native select inside shows nothing until it renders. On upgrade it is kept in place as the form control: its options become the items (items and options are ignored while it is present), its selected option the value unless the host carries value, and its name, required and disabled state the Select's. Options the author changes later are read again.",
    "Select shares the picker visual family with Combobox, Dropdown Menu, and Popover, but keeps combobox/listbox/option semantics for value selection.",
    "The fixed popup measures its trigger and commits top/left/width before exposing [data-open], matching Combobox first-frame positioning without adopting Combobox filtering.",
    "Trigger indicator uses the Material Symbols 'chevron_right' ligature through .icon and rotates with CSS.",
    "Selected item indicator uses the Material Symbols 'check' ligature through .icon.",
    "Options consume the shared Surface State selected fill, hover, and pressing paint while retaining borderless row geometry and their selected check marker. Highlighted navigation does not change the committed value.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  events: [
    { name: "select-change", detail: "{ value: string; label: string }", description: "Fires when the select value changes." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Select",
      props: {},
      html: "<div class=\"select\"><label class=\"select__label\" id=\"fruit-select-label\" for=\"fruit-select-trigger\">Choose a fruit</label><button class=\"select__trigger\" id=\"fruit-select-trigger\" type=\"button\" role=\"combobox\" aria-haspopup=\"listbox\" aria-expanded=\"false\" aria-labelledby=\"fruit-select-label\"><span class=\"select__value\" data-placeholder>Select an option</span><span class=\"icon select__indicator\" aria-hidden=\"true\">chevron_right</span></button></div>",
      webComponentHtml: "<n-select label=\"Choose a fruit\" items=\"Apple:apple|Banana:banana|Orange:orange|Mango:mango\"></n-select>",
    },
    {
      id: "open",
      title: "Open",
      group: "States",
      props: { open: "true", value: "banana" },
      html: "<div class=\"select\" data-open><label class=\"select__label\" id=\"fruit-select-open-label\" for=\"fruit-select-open-trigger\">Choose a fruit</label><button class=\"select__trigger\" id=\"fruit-select-open-trigger\" type=\"button\" role=\"combobox\" aria-haspopup=\"listbox\" aria-expanded=\"true\" aria-controls=\"fruit-select-open-list\" aria-labelledby=\"fruit-select-open-label\" data-popup-open><span class=\"select__value\">Banana</span><span class=\"icon select__indicator\" aria-hidden=\"true\">chevron_right</span></button><div class=\"select__positioner\" data-open><div class=\"select__popup\"><div class=\"select__listbox\" role=\"listbox\" id=\"fruit-select-open-list\" aria-labelledby=\"fruit-select-open-label\"><button class=\"select__item\" type=\"button\" role=\"option\" aria-selected=\"false\">Apple</button><button class=\"select__item\" type=\"button\" role=\"option\" aria-selected=\"true\" data-selected data-highlighted>Banana<span class=\"icon select__item-indicator\" aria-hidden=\"true\">check</span></button><button class=\"select__item\" type=\"button\" role=\"option\" aria-selected=\"false\">Orange</button></div></div></div></div>",
      webComponentHtml: "<n-select open label=\"Choose a fruit\" value=\"banana\" items=\"Apple:apple|Banana:banana|Orange:orange|Mango:mango\"></n-select>",
    },
    {
      id: "grouped",
      title: "Grouped anatomy",
      group: "Composition",
      props: {},
      html: "<div class=\"select\" data-open><label class=\"select__label\" id=\"timezone-select-label\" for=\"timezone-select-trigger\">Timezone</label><button class=\"select__trigger\" id=\"timezone-select-trigger\" type=\"button\" role=\"combobox\" aria-haspopup=\"listbox\" aria-expanded=\"true\" aria-controls=\"timezone-select-list\" aria-labelledby=\"timezone-select-label\" data-popup-open><span class=\"select__value\" data-placeholder>Select timezone</span><span class=\"icon select__indicator\" aria-hidden=\"true\">chevron_right</span></button><div class=\"select__positioner\" data-open><div class=\"select__popup\"><div class=\"select__listbox\" role=\"listbox\" id=\"timezone-select-list\" aria-labelledby=\"timezone-select-label\"><div class=\"select__label-row\" role=\"presentation\">Americas</div><button class=\"select__item\" type=\"button\" role=\"option\" aria-selected=\"false\">Pacific</button><button class=\"select__item\" type=\"button\" role=\"option\" aria-selected=\"false\">Eastern</button><div class=\"select__separator\" role=\"separator\"></div><div class=\"select__label-row\" role=\"presentation\">Europe</div><button class=\"select__item\" type=\"button\" role=\"option\" aria-selected=\"false\">London</button><button class=\"select__item\" type=\"button\" role=\"option\" aria-selected=\"false\" data-disabled aria-disabled=\"true\">Berlin</button></div></div></div></div>",
      webComponentHtml: "<n-select label=\"Timezone\" placeholder=\"Select timezone\" items=\"Pacific:pacific|Eastern:eastern|London:london|Berlin:berlin\" disabled-items=\"berlin\" open></n-select>",
    },
    {
      id: "readonly",
      title: "Read only",
      group: "States",
      props: { readOnly: "true", value: "banana" },
      html: "<div class=\"select\" data-readonly><label class=\"select__label\" id=\"fruit-select-readonly-label\" for=\"fruit-select-readonly-trigger\">Choose a fruit</label><button class=\"select__trigger\" id=\"fruit-select-readonly-trigger\" type=\"button\" role=\"combobox\" aria-haspopup=\"listbox\" aria-expanded=\"false\" aria-readonly=\"true\" aria-labelledby=\"fruit-select-readonly-label\" data-readonly><span class=\"select__value\">Banana</span><span class=\"icon select__indicator\" aria-hidden=\"true\">chevron_right</span></button></div>",
      webComponentHtml: "<n-select read-only label=\"Choose a fruit\" value=\"banana\" items=\"Apple:apple|Banana:banana|Orange:orange|Mango:mango\"></n-select>",
    },
    {
      id: "native-form",
      title: "In a native form: an authored native select, and required",
      previewLabel: "form method=get",
      group: "Form",
      previewCustomElement: true,
      props: { name: "status" },
      html: SELECT_NATIVE_FORM,
      webComponentHtml: SELECT_NATIVE_FORM,
    },
    {
      id: "invalid",
      title: "Invalid",
      group: "States",
      props: { invalid: "true", supporting: "Choose a value before continuing." },
      html: "<div class=\"select\"><label class=\"select__label\" id=\"required-select-label\" for=\"required-select-trigger\">Project</label><button class=\"select__trigger\" id=\"required-select-trigger\" type=\"button\" role=\"combobox\" aria-haspopup=\"listbox\" aria-expanded=\"false\" aria-labelledby=\"required-select-label\" aria-invalid=\"true\" data-invalid><span class=\"select__value\" data-placeholder>Select a project</span><span class=\"icon select__indicator\" aria-hidden=\"true\">chevron_right</span></button><p class=\"select__supporting\" data-invalid>Choose a value before continuing.</p></div>",
      webComponentHtml: "<n-select label=\"Project\" placeholder=\"Select a project\" invalid supporting=\"Choose a value before continuing.\"></n-select>",
    },
    {
      id: "description", title: "Label and description", group: "Select", props: { label: "Team", description: "Used to route requests to the right people." }, previewCustomElement: true,
      html: '<n-select label="Team" items="Design:design|Engineering:engineering|Product:product" description="Used to route requests to the right people."></n-select>',
      webComponentHtml: '<n-select label="Team" items="Design:design|Engineering:engineering|Product:product" description="Used to route requests to the right people."></n-select>',
    },
    {
      id: "focus-label-owners", title: "Focus follows the input · click or Tab", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-select label="Team" items="Design:design|Engineering:engineering|Product:product"></n-select><n-field label="Department"><n-select label="" items="Design:design|Engineering:engineering|Product:product"></n-select></n-field></div>',
      webComponentHtml: '<div class="field-group"><n-select label="Team" items="Design:design|Engineering:engineering|Product:product"></n-select><n-field label="Department"><n-select label="" items="Design:design|Engineering:engineering|Product:product"></n-select></n-field></div>',
    },
  ],
});

export class NSelect extends NanaosElement {
  static readonly tag = "n-select";

  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ reflect: true }) surface: ContainerStyle = SELECT_DEFAULT_SURFACE;
  @property() label = "Choose a fruit";
  @property({ attribute: "aria-label" }) ariaLabel: string | null = "";
  @property() items = SELECT_DEFAULT_ITEMS;
  @property() options: SelectOption[] | string = [];
  @property() placeholder = "Select an option";
  @property({ reflect: true }) value = "";
  @property({ attribute: "default-value" }) defaultValue = "";
  @property() name = "";
  @property({ type: Boolean, reflect: true }) required = false;
  @property() description = "";
  @property() supporting = "";
  @property({ attribute: "disabled-items" }) disabledItems = "";
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ type: Boolean, reflect: true }) invalid = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: "read-only", reflect: true }) readOnly = false;

  @state() private highlightedIndex = 0;
  @state() private positionStyle: OverlayPositionStyle = {};
  // The form's own validation found the native select invalid (required with
  // no choice): the Select shows it until a value is chosen or the form resets.
  @state() private nativeInvalid = false;
  @state() private nativeValidationMessage = "";
  private nativeValidationLang = "";

  // The form control: the native select the author wrote inside the host, or
  // the one the component renders. It carries the value in the form.
  private authoredSelect: HTMLSelectElement | null = null;
  private nativeSelect: HTMLSelectElement | null = null;
  private nativeForm: HTMLFormElement | null = null;
  private nativeObserver: MutationObserver | null = null;
  // The value the field started with: a form reset returns to it.
  private initialValue = "";

  private labelId = `n-select-label-${++selectIdCounter}`;
  private listboxId = `n-select-listbox-${selectIdCounter}`;
  private triggerId = `n-select-trigger-${selectIdCounter}`;
  private dismissHandle: DismissHandle | null = null;
  private triggerElement: HTMLButtonElement | null = null;
  private ariaReferences = new OwnedAriaReferences();
  private renderedReferences: AriaReferenceMap = {};
  private renderedPositionStyle: OverlayPositionStyle = {};
  private positionFrame = 0;
  private releaseAnchorLayout?: () => void;
  private typeaheadBuffer = "";
  private typeaheadStartedAt = 0;
  private typeaheadTimer = 0;
  // A key on the trigger set the highlight as it opened the list.
  private keyHighlight = false;

  // A stable ref callback keeps the trigger across renders.
  private setTriggerElement = (element?: Element): void => {
    this.triggerElement = (element as HTMLButtonElement | undefined) ?? null;
  };

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      if (this.structuredOptions().length && this.items && this.items !== SELECT_DEFAULT_ITEMS) {
        console.warn('[n-select] Both "options" and "items" are set; "options" takes precedence and "items" is ignored.');
      }
      // An authored native select is the control from the first paint; on
      // upgrade its state becomes the Select's, unless the host says otherwise.
      this.authoredSelect = this.authoredSlot().find((node): node is HTMLSelectElement => node instanceof HTMLSelectElement) ?? null;
      const authored = this.authoredSelect;
      if (authored) {
        if (!this.name && authored.name) this.name = authored.name;
        if (!this.value && !this.host.hasAttribute("value") && !this.defaultValue) this.value = authored.value;
        if (authored.required) this.required = true;
        if (authored.disabled) this.disabled = true;
      }
      if (!this.value && this.defaultValue) {
        this.value = this.resolveValue(this.defaultValue);
      }
      this.initialValue = this.value;
      this.highlightedIndex = this.selectedIndex();
      return;
    }
    // Read-only closes an open listbox: nothing may be chosen from it.
    if (changed.has("readOnly") && this.readOnly && this.open) this.open = false;
    if (changed.has("open")) this.onOpenChange();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.connectPositioning();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    watchSubmissions(this.ownerDocument);
    if (this.triggerElement) this.connectPositioning();
    if (this.rendered) this.syncNative();
  }

  private connectPositioning(): void {
    if (this.releaseAnchorLayout) return;
    this.syncDismiss();
    this.syncPosition();
    this.window()?.addEventListener("resize", this.requestPositionSync);
    this.window()?.addEventListener("scroll", this.requestPositionSync, true);
    this.releaseAnchorLayout = observeAnchorLayout(this.host, this.requestPositionSync);
  }

  // The native select follows the Select's value, name and state after every
  // render, and its own changes (a form reset, a browser's autofill) come back.
  private syncNative(): void {
    const native = this.authoredSelect ?? this.host.querySelector<HTMLSelectElement>(".select__native > select");
    if (native !== this.nativeSelect) {
      this.nativeSelect?.removeEventListener("change", this.handleNativeChange);
      this.nativeSelect?.removeEventListener("invalid", this.handleNativeInvalid);
      this.nativeObserver?.disconnect();
      this.nativeObserver = null;
      this.nativeSelect = native;
      native?.addEventListener("change", this.handleNativeChange);
      native?.addEventListener("invalid", this.handleNativeInvalid);
      if (native && native === this.authoredSelect && typeof MutationObserver === "function") {
        // Options an author or a framework changes later are read again.
        this.nativeObserver = new MutationObserver(() => this.requestUpdate());
        this.nativeObserver.observe(native, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["value", "label", "disabled"] });
      }
    }
    if (native) {
      if (native === this.authoredSelect) {
        // The trigger and the listbox are the interface now.
        if (native.tabIndex !== -1) native.tabIndex = -1;
        if (native.getAttribute("aria-hidden") !== "true") native.setAttribute("aria-hidden", "true");
        if (this.name && native.name !== this.name) native.name = this.name;
        // A read-only field is not checked by the form's validation, as a
        // read-only input is not; it still submits its value.
        if (native.required !== (this.required && !this.readOnly)) native.required = this.required && !this.readOnly;
        if (native.disabled !== this.disabled) native.disabled = this.disabled;
      }
      if (native.value !== this.value) native.value = this.value;
    }
    const form = native?.form ?? null;
    if (form !== this.nativeForm) {
      this.nativeForm?.removeEventListener("reset", this.handleFormReset);
      this.nativeForm = form;
      this.nativeForm?.addEventListener("reset", this.handleFormReset);
    }
  }

  // The native select changed by itself: the browser filled it in.
  private handleNativeChange = (): void => {
    const native = this.nativeSelect;
    if (!native || native.value === this.value) return;
    // A read-only Select keeps its value: the change is put back.
    if (this.readOnly) {
      native.value = this.value;
      return;
    }
    this.value = native.value;
    this.clearNativeValidation();
    const item = this.selectedItem();
    this.emit<SelectChangeDetail>("select-change", { value: this.value, label: item?.label ?? "" });
  };

  // The form's validation stopped at the native select. It has no box to
  // carry the browser's bubble, so the Select shows the message itself and,
  // after a submission the person made, takes focus when it is the first
  // control of the form that fails (form-submission.mjs). Required
  // is the one constraint the native select carries, and the words are the
  // Select's own, in the page's language: the browser's message follows the
  // browser's language.
  private handleNativeInvalid = (event: Event): void => {
    event.preventDefault();
    const native = this.nativeSelect;
    if (!native) return;
    this.nativeInvalid = true;
    const message = validationMessage("select-required", validationLanguage(this.host));
    this.nativeValidationMessage = message.text;
    this.nativeValidationLang = message.lang;
    if (takesFocusAfterSubmission(native)) this.focusTrigger();
  };

  private clearNativeValidation(): void {
    if (this.nativeInvalid) this.nativeInvalid = false;
    if (this.nativeValidationMessage) this.nativeValidationMessage = "";
  }

  // After the native reset, unless a listener cancelled it: the native select
  // holds its default again, so the Select follows it.
  private handleFormReset = (event: Event): void => {
    setTimeout(() => {
      if (event.defaultPrevented || !this.host.isConnected) return;
      this.clearNativeValidation();
      this.open = false;
      this.value = this.nativeSelect === this.authoredSelect && this.nativeSelect ? this.nativeSelect.value : this.initialValue;
    }, 0);
  };

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.nativeForm?.removeEventListener("reset", this.handleFormReset);
    this.nativeForm = null;
    this.nativeObserver?.disconnect();
    this.nativeObserver = null;
    this.nativeSelect?.removeEventListener("change", this.handleNativeChange);
    this.nativeSelect?.removeEventListener("invalid", this.handleNativeInvalid);
    this.nativeSelect = null;
    this.releaseAnchorLayout?.();
    this.releaseAnchorLayout = undefined;
    this.releaseDismiss();
    const win = this.window();
    win?.removeEventListener("resize", this.requestPositionSync);
    win?.removeEventListener("scroll", this.requestPositionSync, true);
    if (this.positionFrame) win?.cancelAnimationFrame(this.positionFrame);
    this.positionFrame = 0;
    if (this.typeaheadTimer) win?.clearTimeout(this.typeaheadTimer);
    this.typeaheadTimer = 0;
    this.typeaheadBuffer = "";
    this.typeaheadStartedAt = 0;
  }

  onOpenChange(): void {
    this.syncDismiss();
    if (this.open) {
      this.syncPositionFromTrigger();
      this.requestPositionSync();
      if (!this.keyHighlight) this.highlightedIndex = this.selectedIndex();
    } else {
      this.setPositionStyle({});
    }
    this.keyHighlight = false;
  }

  // Structured options (a real array via property, or a JSON string via
  // attribute) take precedence over the items string when present.
  private optionList(): SelectOption[] {
    const source = this.options;
    if (Array.isArray(source)) return source;
    if (typeof source === "string" && source.trim()) {
      try {
        const parsed = JSON.parse(source);
        return Array.isArray(parsed) ? (parsed as SelectOption[]) : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  private structuredOptions(): SelectItem[] {
    return this.optionList()
      .map((option) => {
        const label = String(option?.label ?? "").trim();
        const value = String(option?.value ?? this.normalizeId(label)).trim();
        return { label, value };
      })
      .filter((item) => item.label);
  }

  // An authored native select supplies the items: one per option with a label.
  private authoredItems(): SelectItem[] | null {
    const native = this.authoredSelect;
    if (!native) return null;
    return Array.from(native.options)
      .map((option) => ({ label: (option.label || option.textContent || "").trim(), value: option.value }))
      .filter((item) => item.label);
  }

  private parsedItems(): SelectItem[] {
    const authored = this.authoredItems();
    if (authored) return authored;
    const structured = this.structuredOptions();
    if (structured.length) return structured;
    return this.items
      .split("|")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [rawLabel, rawValue] = item.split(":");
        const label = (rawLabel ?? "").trim();
        const value = (rawValue ?? this.normalizeId(label)).trim();
        return { label, value };
      })
      .filter((item) => item.label);
  }

  private normalizeId(label: string): string {
    return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  }

  private resolveValue(valueOrLabel: string): string {
    const needle = valueOrLabel.trim();
    const matched = this.parsedItems().find((item) => item.value === needle || item.label === needle);
    return matched?.value ?? needle;
  }

  private disabledSet(): Set<string> {
    const set = new Set(this.disabledItems.split(",").map((item) => item.trim()).filter(Boolean));
    if (this.authoredSelect) {
      for (const option of Array.from(this.authoredSelect.options)) if (option.disabled) set.add(option.value);
      return set;
    }
    for (const option of this.optionList()) {
      if (!option?.disabled) continue;
      const label = String(option?.label ?? "").trim();
      const value = String(option?.value ?? this.normalizeId(label)).trim();
      if (value) set.add(value);
    }
    return set;
  }

  private selectedItem(): SelectItem | undefined {
    return this.parsedItems().find((item) => item.value === this.value);
  }

  private selectedIndex(): number {
    const items = this.parsedItems();
    const index = items.findIndex((item) => item.value === this.value);
    if (index >= 0) return index;
    return this.enabledIndexes()[0] ?? 0;
  }

  private enabledIndexes(): number[] {
    const disabled = this.disabledSet();
    return this.parsedItems()
      .map((item, index) => (disabled.has(item.value) ? -1 : index))
      .filter((index) => index >= 0);
  }

  private setOpen(next: boolean): void {
    if (this.disabled) return;
    if (next && this.readOnly) return;
    if (next) this.syncPositionFromTrigger();
    this.open = next;
    if (next) this.requestPositionSync();
  }

  private syncDismiss(): void {
    this.releaseDismiss();
    if (!this.open) return;
    this.dismissHandle = installDismiss(this.host, () => this.setOpen(false));
  }

  private releaseDismiss(): void {
    this.dismissHandle?.release();
    this.dismissHandle = null;
  }

  private window(): Window | null {
    return this.host.ownerDocument.defaultView;
  }

  private requestPositionSync = (): void => {
    const win = this.window();
    if (!win || !this.open) return;
    if (this.positionFrame) win.cancelAnimationFrame(this.positionFrame);
    this.positionFrame = win.requestAnimationFrame(() => {
      this.positionFrame = 0;
      this.syncPosition();
    });
  };

  private syncPosition(): void {
    if (!this.open || !this.triggerElement) {
      if (!isEmptyPositionStyle(this.positionStyle)) this.setPositionStyle({});
      return;
    }

    this.syncPositionFromTrigger();
  }

  private syncPositionFromTrigger(): void {
    const trigger = this.triggerElement ?? this.host.querySelector<HTMLButtonElement>(".select__trigger");
    if (!trigger) return;
    this.triggerElement = trigger;

    const next = anchorPositionStyle(trigger, { placement: "bottom-start", matchWidth: true });

    if (!samePositionStyle(this.positionStyle, next)) this.setPositionStyle(next);
  }

  private setPositionStyle(next: OverlayPositionStyle): void {
    this.renderedPositionStyle = next;
    if (!samePositionStyle(this.positionStyle, next)) this.positionStyle = next;
  }

  private focusOption(index: number): void {
    requestAnimationFrame(() => {
      this.host.querySelectorAll<HTMLButtonElement>(".select__item")[index]?.focus();
    });
  }

  private focusTrigger(): void {
    requestAnimationFrame(() => this.host.querySelector<HTMLButtonElement>(".select__trigger")?.focus());
  }

  private moveHighlight(delta: number): void {
    const enabled = this.enabledIndexes();
    if (!enabled.length) return;
    const currentPosition = Math.max(0, enabled.indexOf(this.highlightedIndex));
    const next = enabled[(currentPosition + delta + enabled.length) % enabled.length];
    this.highlightedIndex = next;
    this.focusOption(next);
  }

  private selectItem(index: number): void {
    const item = this.parsedItems()[index];
    if (!item || this.disabledSet().has(item.value)) return;
    this.value = item.value;
    this.clearNativeValidation();
    // The form control follows at once, so FormData read in a select-change
    // listener already holds the choice.
    if (this.nativeSelect && this.nativeSelect.value !== item.value) this.nativeSelect.value = item.value;
    this.emit<SelectChangeDetail>("select-change", { value: item.value, label: item.label });
    this.setOpen(false);
    this.focusTrigger();
  }

  private findTypeaheadIndex(key: string): number {
    const now = Date.now();
    if (now - this.typeaheadStartedAt > 700) this.typeaheadBuffer = "";
    this.typeaheadStartedAt = now;
    this.typeaheadBuffer += key.toLocaleLowerCase();
    if (this.typeaheadTimer) this.window()?.clearTimeout(this.typeaheadTimer);
    this.typeaheadTimer = this.window()?.setTimeout(() => {
      this.typeaheadBuffer = "";
      this.typeaheadTimer = 0;
    }, 700) ?? 0;

    const items = this.parsedItems();
    const disabled = this.disabledSet();
    const start = Math.max(0, this.selectedIndex());
    const ordered = [...items.slice(start), ...items.slice(0, start)];
    const match = ordered.find((item) => {
      if (disabled.has(item.value)) return false;
      const label = item.label.toLocaleLowerCase();
      const value = item.value.toLocaleLowerCase();
      return label.startsWith(this.typeaheadBuffer) || value.startsWith(this.typeaheadBuffer);
    });
    return match ? items.indexOf(match) : -1;
  }

  private handleTypeahead(event: KeyboardEvent, open: boolean): boolean {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || event.key === " ") return false;
    const index = this.findTypeaheadIndex(event.key);
    if (index < 0) return false;
    event.preventDefault();
    if (open) {
      this.highlightedIndex = index;
      this.focusOption(index);
    } else {
      this.selectItem(index);
    }
    return true;
  }

  private handleTriggerKeyDown = (event: KeyboardEvent): void => {
    // Read-only: no key opens the listbox or chooses by typeahead; Tab moves on.
    if (this.readOnly) return;
    if (this.handleTypeahead(event, false)) return;
    if (!["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    // The highlight this key sets stays as the list opens: ArrowUp's last
    // option takes the highlight with the focus.
    if (!this.open) this.keyHighlight = true;
    this.setOpen(true);
    if (!this.open) this.keyHighlight = false;
    const enabled = this.enabledIndexes();
    const next = event.key === "ArrowUp" ? enabled[enabled.length - 1] ?? this.selectedIndex() : this.selectedIndex();
    this.highlightedIndex = next;
    this.focusOption(next);
  };

  private handleListKeyDown = (event: KeyboardEvent): void => {
    if (this.handleTypeahead(event, true)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.setOpen(false);
      this.focusTrigger();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      this.moveHighlight(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.moveHighlight(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      const first = this.enabledIndexes()[0] ?? 0;
      this.highlightedIndex = first;
      this.focusOption(first);
    } else if (event.key === "End") {
      event.preventDefault();
      const enabled = this.enabledIndexes();
      const last = enabled[enabled.length - 1] ?? 0;
      this.highlightedIndex = last;
      this.focusOption(last);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.selectItem(this.highlightedIndex);
    }
  };

  // Every render syncs the trigger's references; a re-render also re-measures.
  protected override updated(changed: PropertyValues<this>): void {
    const rerender = this.rendered;
    super.updated(changed);
    this.ariaReferences.sync(this.triggerElement, this.renderedReferences);
    this.syncNative();
    if (rerender) this.requestPositionSync();
  }

  render() {
    const items = this.parsedItems();
    const disabled = this.disabledSet();
    const selected = this.selectedItem();
    const defaultValue = this.defaultValue ? this.resolveValue(this.defaultValue) : undefined;
    const valueText = selected?.label ?? this.placeholder;
    // Content contract: description is help; supporting
    // stays the validation message while invalid and otherwise yields to it.
    const description = contentText(this.description);
    // The form's own validation speaks through the supporting text when the
    // product supplied none.
    const invalid = this.invalid || this.nativeInvalid;
    // The product's own supporting words win; the Select's required message
    // is marked with the language it is written in.
    const ownWords = contentText(this.supporting);
    const supporting = ownWords || (this.nativeInvalid ? this.nativeValidationMessage : "");
    const hasSupporting = Boolean(supporting) && (invalid || !description);
    const accessibleLabel = this.label ? undefined : this.ariaLabel?.trim() || undefined;
    const descriptionId = `${this.triggerId}-description`;
    const supportingId = `${this.triggerId}-supporting`;
    this.renderedReferences = { "aria-describedby": [description && descriptionId, hasSupporting && supportingId] };
    const surface = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface, SELECT_DEFAULT_SURFACE) as Record<string, string | undefined>;
    // An empty position style leaves no style attribute on the positioner.
    const positionStyle = isEmptyPositionStyle(this.renderedPositionStyle) ? nothing : styleMap(this.renderedPositionStyle);

    // An omitted size writes no marker: the select reads --size-context, else 16.
    const size = this.size == null ? undefined : this.size === "14" || this.size === "18" ? this.size : "16";
    // The form control. An authored native select is kept in place; otherwise
    // the component renders one while the field has a name or is required. Its
    // options carry the starting value as their default, so a native form
    // reset returns to it, and an empty first option stands for no choice.
    const formControl = this.authoredSelect
      ? html`<span class="select__native">${this.slotted()}</span>`
      : this.name || this.required
        ? html`<span class="select__native"><select tabindex="-1" aria-hidden="true" aria-label=${this.label || this.ariaLabel?.trim() || this.name || "Select"} name=${ifDefined(this.name || undefined)} ?required=${this.required && !this.readOnly} ?disabled=${this.disabled}>${items.some((item) => item.value === "") ? nothing : html`<option value="" ?selected=${this.initialValue === ""}></option>`}${items.map((item) => html`<option value=${item.value} ?selected=${item.value === this.initialValue} ?disabled=${disabled.has(item.value)}>${item.label}</option>`)}</select></span>`
        : nothing;
    return html`<div class="select" data-size=${ifDefined(size)} data-open=${ifDefined(this.open ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-readonly=${ifDefined(this.readOnly ? "" : undefined)} data-invalid=${ifDefined(invalid ? "" : undefined)}>${this.label ? html`<label class="select__label" id=${this.labelId} for=${this.triggerId}>${this.label}</label>` : nothing}${description ? html`<p class="select__description" id=${descriptionId}>${description}</p>` : nothing}<button class="select__trigger" id=${this.triggerId} type="button" role="combobox" ?disabled=${this.disabled} aria-haspopup="listbox" aria-expanded=${String(this.open)} aria-controls=${ifDefined(this.open ? this.listboxId : undefined)} aria-labelledby=${ifDefined(this.label ? this.labelId : undefined)} aria-label=${ifDefined(accessibleLabel)} aria-invalid=${ifDefined(invalid ? "true" : undefined)} aria-required=${ifDefined(this.required ? "true" : undefined)} aria-readonly=${ifDefined(this.readOnly ? "true" : undefined)} data-popup-open=${ifDefined(this.open ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-readonly=${ifDefined(this.readOnly ? "" : undefined)} data-invalid=${ifDefined(invalid ? "" : undefined)} ${ref(this.setTriggerElement)} @click=${() => this.setOpen(!this.open)} @keydown=${this.handleTriggerKeyDown}><span class="select__value" data-placeholder=${ifDefined(selected ? undefined : "")}>${valueText}</span><span class="icon select__indicator" aria-hidden="true">chevron_right</span></button>${formControl}<div class="select__positioner" data-open=${ifDefined(this.open ? "" : undefined)} style=${positionStyle}><div class="select__popup" data-container-surface=${ifDefined(surface["data-container-surface"])} data-surface=${ifDefined(surface["data-surface"])}><div class="select__listbox" id=${this.listboxId} role="listbox" aria-labelledby=${ifDefined(this.label ? this.labelId : undefined)} aria-label=${ifDefined(accessibleLabel)} @keydown=${this.handleListKeyDown}>${items.map((item, index) => {
      const isSelected = item.value === this.value;
      const isDefault = item.value === defaultValue;
      const isDisabled = disabled.has(item.value);
      const isHighlighted = this.highlightedIndex === index;
      return html`<button class="select__item" type="button" role="option" tabindex=${this.open && isHighlighted ? 0 : -1} ?disabled=${isDisabled} aria-selected=${String(isSelected)} aria-disabled=${ifDefined(isDisabled ? "true" : undefined)} data-selected=${ifDefined(isSelected ? "" : undefined)} data-default=${ifDefined(isDefault ? "" : undefined)} data-highlighted=${ifDefined(isHighlighted ? "" : undefined)} data-disabled=${ifDefined(isDisabled ? "" : undefined)} @mouseenter=${() => {
        if (!isDisabled) this.highlightedIndex = index;
      }} @click=${() => this.selectItem(index)}><span class="select__item-text">${item.label}</span>${isSelected ? html`<span class="icon select__item-indicator" aria-hidden="true">check</span>` : nothing}</button>`;
    })}</div></div></div>${hasSupporting ? html`<p class="select__supporting" id=${supportingId} lang=${ifDefined(ownWords ? undefined : this.nativeValidationLang || undefined)} data-invalid=${ifDefined(invalid ? "" : undefined)}>${supporting}</p>` : nothing}</div>`;
  }
}
