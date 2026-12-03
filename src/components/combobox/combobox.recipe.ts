import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";
import { OwnedAriaReferences, contentText, type AriaReferenceMap } from "../../capabilities/interaction/owned-aria-references";
import { splitCharacters } from "../../capabilities/interaction/character-count";
import { installScrollEdge, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";

const COMBOBOX_CONTENT_SLOTS = {
  values: ["label", "start-icon", "clear-action"],
  defaults: ["label"],
  allowEmpty: true,
} as const;
import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_DEFAULT, CONTAINER_STYLE_TRANSPARENT_PROP, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";
import { installDismiss, type DismissHandle } from "../../capabilities/overlay/dismiss";
import {
  anchorPositionStyle,
  observeAnchorLayout,
  isEmptyPositionStyle,
  samePositionStyle,
  type OverlayPositionStyle,
} from "../../capabilities/overlay/positioning";

const COMBOBOX_FILTERS = ["contains", "none"] as const;
export type ComboboxFilter = (typeof COMBOBOX_FILTERS)[number];
const COMBOBOX_LOADING_TEXT = "Loading…";
const COMBOBOX_CREATE_QUERY_LABEL = "Create “{query}”…";

// "Options loaded while typing": the catalog page plays the server for the
// hosts marked data-combobox-demo. Both fields start with values the first
// results do not offer; selected-options supplies their labels.
const serverSearchWebComponentMarkup =
  '<div class="field-group">' +
  '<n-combobox label="Author" placeholder="Search people" slots="label clear-action" filter="none" options="[]" value="p-204" selected-options=\'[{"label":"Ada Lovelace","value":"p-204"}]\' empty-text="No people found." data-combobox-demo></n-combobox>' +
  '<n-combobox label="Reviewers" multi-select filter="none" options="[]" value="p-311,p-127" selected-options=\'[{"label":"Katherine Johnson","value":"p-311"},{"label":"Alan Turing","value":"p-127"}]\' empty-text="No people found." data-combobox-demo></n-combobox>' +
  "</div>";

const serverSearchStaticMarkup =
  '<div class="field-group">' +
  '<div class="combobox"><label class="combobox-label" id="author-search-label" for="author-search">Author</label><div class="combobox__control"><input class="combobox__input" id="author-search" role="combobox" autocomplete="off" data-1p-ignore data-op-ignore aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="author-search-label" value="Ada Lovelace" placeholder="Search people"><span class="combobox__actions"><button class="combobox__button combobox__clear" type="button" tabindex="-1" aria-label="Clear selection"><span class="icon" aria-hidden="true">close</span></button></span></div></div>' +
  '<div class="combobox" data-open data-multi-select><label class="combobox-label" id="reviewers-search-label" for="reviewers-search">Reviewers</label><div class="combobox__control" data-chips><span class="combobox__value"><span class="combobox__chip">Katherine Johnson<button class="combobox__chip-remove" type="button" tabindex="-1" aria-label="Remove Katherine Johnson"><span class="icon" aria-hidden="true">close</span></button></span><span class="combobox__chip">Alan Turing<button class="combobox__chip-remove" type="button" tabindex="-1" aria-label="Remove Alan Turing"><span class="icon" aria-hidden="true">close</span></button></span></span><input class="combobox__input combobox__chips-input" id="reviewers-search" role="combobox" autocomplete="off" data-1p-ignore data-op-ignore aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="true" aria-controls="reviewers-search-list" aria-labelledby="reviewers-search-label" value="gr"></div><div class="combobox__positioner" data-open><div class="combobox__popup" data-open data-loading data-side="bottom" data-align="start"><div class="combobox__listbox" role="listbox" id="reviewers-search-list" aria-labelledby="reviewers-search-label" aria-multiselectable="true" aria-busy="true"><div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Grace Hopper</span></div></div><div class="combobox__loading" aria-hidden="true"><span class="spinner" role="status" data-size="16" data-label-hidden><span class="spinner__icon" aria-hidden="true"></span><span class="spinner__label">Loading</span></span><span class="combobox__loading-text">Loading…</span></div></div></div></div>' +
  "</div>";

const comboboxRecipe = defineRecipe({
  name: "Combobox",
  slug: "combobox",
  reconciliation: {
    signals: ["combobox", "autocomplete", "typeahead", "autosuggest"],
  },
  tag: "n-combobox",
  description: "Input combined with a filterable listbox of predefined items, or of options a server search returns while the person types.",
  version: "2.0.0",
  source: "src/components/combobox/combobox.recipe.ts",
  summary:
    "Searchable input with selectable options, grouped lists, and keyboard navigation. Hover and focus emphasize the control boundary. The label keeps a steady color whether the control supplies it or Field supplies it.",
  props: [
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size; padding and internal spacing grow with the selected size. An omitted size follows the nearest size context, else 16." },
    { name: "slots", type: "string", default: "", description: "Visible label, start-icon, and optional clear-action. Omitted or blank shows the label only; none hides the visible label. The input, selected chips, popup trigger, and selection indicators retain their state semantics." },
    CONTAINER_STYLE_TRANSPARENT_PROP,
    { name: "label", type: "string", default: "Choose a fruit", description: "Visible input label." },
    { name: "description", type: "string", default: "", description: "Optional help that describes the choice. Rendered below the label and before the control, and connected as the input's accessible description. Blank or whitespace-only values render nothing." },
    { name: "items", type: "string", default: "Apple,Banana,Orange,Mango", description: "Comma-separated selectable items." },
    {
      name: "options",
      type: "Array<{ label: string; value?: string }>",
      systemIndex: true,
      playgroundControl: false,
      description:
        "Structured options: React passes an array, HTML can pass a JSON string. Once set it replaces items, and an empty array is an empty list (the empty text shows). value is the id the Combobox reports and defaults to a slug of the label; a value never holds a comma. Replace options at any time: an open popup keeps focus, the typed text and the highlight on an option that is still offered.",
    },
    {
      name: "selectedOptions",
      attribute: "selected-options",
      type: "Array<{ label: string; value?: string }>",
      systemIndex: true,
      description:
        "Labels for selected values that are not among the current options, in the shape of options. A field whose options come from a search passes the records it already holds, so the single value and every chip read by name. A choice made in the list keeps its label without it. The HTML attribute is selected-options.",
    },
    {
      name: "filter",
      type: [...COMBOBOX_FILTERS],
      default: "contains",
      systemIndex: true,
      description:
        "How typing narrows the list. contains keeps the options whose label holds the typed text. none shows the options as given, for a consumer that searches itself (a server) and replaces options after combobox-query-change.",
    },
    {
      name: "loading",
      type: "boolean",
      default: false,
      systemIndex: true,
      description:
        "The consumer is loading options. The popup shows a Spinner with loadingText, under results still on screen or in place of the empty text; the listbox carries aria-busy and the status region says loadingText.",
    },
    {
      name: "loadingText",
      attribute: "loading-text",
      type: "string",
      default: COMBOBOX_LOADING_TEXT,
      systemIndex: true,
      playgroundControl: false,
      description: "Text beside the Spinner and in the status while loading. The HTML attribute is loading-text.",
    },
    { name: "placeholder", type: "string", default: "e.g. Apple", description: "Input placeholder." },
    { name: "icon", type: "string", default: "", description: "Optional Material Symbols name rendered as a leading control addon when slots includes start-icon." },
    { name: "value", type: "string", default: "", description: "Selected item id. With multiSelect, use comma-separated item ids." },
    { name: "defaultValue", type: "string", default: "", description: "Initial selected item id or label. With multiSelect, use comma-separated values." },
    { name: "emptyText", type: "string", default: "", description: "Empty state text rendered when filtering returns no items. When omitted, Combobox derives 'No [items] found.' from the label." },
    { name: "createLabel", attribute: "create-label", type: "string", default: "", systemIndex: true, playgroundControl: false, description: "A nonempty label adds a final create action to the listbox, including during loading and empty results. Activating it requests creation with the typed query." },
    { name: "createQueryLabel", attribute: "create-query-label", type: "string", default: COMBOBOX_CREATE_QUERY_LABEL, systemIndex: true, playgroundControl: false, description: "Label for the final create action while typing. Each {query} is replaced by the search text. An empty template uses createLabel." },
    { name: "open", type: "boolean", default: false, description: "Whether the listbox is open." },
    { name: "multiSelect", type: "boolean", default: false, description: "Select more than one value: render the selected values as removable chips and keep the popup open while selecting. The HTML attribute is multi-select." },
    { name: "autoHighlight", type: "boolean", default: false, description: "Highlight the first filtered option automatically while searching." },
    { name: "allowCustomValue", type: "boolean", default: false, description: "In single-selection mode, allow an unlisted typed value to be committed on Enter or blur. Listed options retain their existing identifiers." },
    { name: "invalid", type: "boolean", default: false, description: "Mark the control invalid using aria-invalid and data-invalid." },
    { name: "disabled", type: "boolean", default: false, description: "Disable the input and buttons." },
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
      "note": "Outer grid row gap for metadata; the label block uses additional semantic margins to keep its control boundary fixed."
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
      "note": "The visible label block, including an optional description, sits 14px above the control at every public size."
    }
  },
  "invariants": {
    "activationTarget": "--target-size-32"
  },
  context: {
    participates: true,
    fallback: "16",
    governs: "the combobox: label, description, control frame and text, popup and option rectangles",
    markers: ['.combobox[data-size="{size}"]'],
  },
},
  variants: { size: ["14", "16", "18"],
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    state: ["closed", "open"],
    filter: [...COMBOBOX_FILTERS],
  },
  playgroundDefaults: { surface: CONTAINER_STYLE_DEFAULT },
  defaults: { size: "16",
    surface: CONTAINER_STYLE_DEFAULT,
    label: "Choose a fruit",
    items: "Apple,Banana,Orange,Mango",
    placeholder: "e.g. Apple",
    icon: "",
    value: "",
    defaultValue: "",
    emptyText: "",
    createLabel: "",
    createQueryLabel: COMBOBOX_CREATE_QUERY_LABEL,
    description: "",
    open: "false",
    autoHighlight: "false",
    filter: "contains",
    loading: "false",
    loadingText: COMBOBOX_LOADING_TEXT,
  },
  previewGroupOrder: ["Interaction", "Selection", "Server search", "Popup", "Control", "Behavior", "State"],
  contentSlots: COMBOBOX_CONTENT_SLOTS,
  slots: [
    {
      name: "control",
      description: "Control shell containing the input, optional chips, clear action, and trigger action.",
      className: "combobox__control",
      element: "div",
    },
    {
      name: "control-addon",
      description: "Inline icon addon inside the control, aligned before the combobox input.",
      className: "combobox__control-addon",
      element: "span",
    },
    {
      name: "clear",
      description: "Clear selection action rendered in place of the trigger when slots includes clear-action and a selected value exists.",
      className: "combobox__clear",
      element: "button",
    },
    {
      name: "trigger",
      description: "Popup trigger action with a chevron_right icon rotated by CSS.",
      className: "combobox__trigger",
      element: "button",
    },
    {
      name: "chips",
      description: "Multi-select value area containing removable chips and the combobox input.",
      className: "combobox__value",
      element: "span",
    },
    {
      name: "popup",
      description: "Overlay surface containing the empty state or listbox.",
      className: "combobox__popup",
      element: "div",
    },
    {
      name: "listbox",
      description: "ARIA listbox container for selectable options.",
      className: "combobox__listbox",
      element: "div",
    },
    {
      name: "option",
      description: "ARIA option row inside the listbox.",
      className: "combobox__option",
      element: "div",
    },
    {
      name: "option-text",
      description: "Text label inside an option, with overflow handling.",
      className: "combobox__option-text",
      element: "span",
    },
    {
      name: "option-indicator",
      description: "Selected-state marker inside an option. The Web Component renders this automatically for selected options.",
      className: "combobox__option-indicator",
      element: "span",
    },
    {
      name: "option-group",
      description: "ARIA group wrapper for related options.",
      className: "combobox__option-group",
      element: "div",
    },
    {
      name: "option-group-label",
      description: "Section heading inside grouped option lists.",
      className: "combobox__option-group-label",
      element: "div",
    },
    {
      name: "option-group-body",
      description: "Presentation-only body used to apply grouped option spacing without adding extra ARIA semantics.",
      className: "combobox__option-group-body",
      element: "div",
    },
    {
      name: "separator",
      description: "Visual divider between option groups using .combobox__separator. Static markup only.",
      className: "combobox__separator",
      element: "div",
    },
    {
      name: "empty",
      description: "Optional empty state content when filtering produces no results.",
      className: "combobox__empty",
      element: "div",
    },
    {
      name: "loading",
      description: "Presentation row shown while loading: one Spinner and the loading text. It is aria-hidden; the listbox carries aria-busy and the status region speaks.",
      className: "combobox__loading",
      element: "div",
    },
  ],
  markup: {
    compositionTrees: [
      {
        name: "Combobox",
        description: "Input-as-search combobox anatomy.",
        lines: [
          "Combobox",
          "├─ label",
          "├─ control",
          "│  ├─ control-addon (optional)",
          "│  ├─ chips / value (multi-select)",
          "│  │  └─ chip-remove",
          "│  ├─ input",
          "│  └─ actions",
          "│     ├─ clear (optional)",
          "│     └─ trigger",
          "├─ status (aria-live)",
          "└─ positioner",
          "   └─ popup",
          "      ├─ listbox",
          "      │  ├─ option",
          "      │  │  ├─ option-text",
          "      │  │  └─ option-indicator (selected)",
          "      │  ├─ option-group",
          "      │  │  ├─ option-group-label",
          "      │  │  └─ option-group-body",
          "      │  │     └─ option",
          "      │  └─ separator",
          "      ├─ empty",
          "      └─ loading (Spinner + text, while loading)",
        ],
      },
    ],
  },
  tokens: {},
  states: ["closed", "open", "selected", "highlighted", "focus-visible", "disabled", "invalid", "empty", "loading"],
  capabilities: {
    surface: {
      containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY,
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        selector: ".combobox__option",
        states: ["selected", "hover", "pressing", "disabled"],
        selection: "data-selected is committed selection; keyboard data-highlighted adds an independent inset ring.",
        validation: "The control error border survives hover and focus while its standard keyboard ring remains independent.",
      },
    },
    interaction: {
      nativeControl: "input",
      roles: ["combobox", "listbox", "option", "group"],
      keyboard: ["ArrowDown", "ArrowUp", "Home", "End", "Enter", "Escape", "Tab", "Backspace", "Delete"],
      event: "combobox-change",
      queryEvent: "combobox-query-change",
      scrollEdge: { runtime: "interaction/scroll-edge", enabledBy: "scrollable options in an open popup" },
      stateSync: [
        "data-open",
        "data-selected",
        "data-highlighted",
        "data-disabled",
        "data-invalid",
        "aria-expanded",
        "aria-controls",
        "aria-activedescendant",
        "aria-selected",
        "aria-invalid",
        "aria-busy",
        "data-loading",
      ],
    },
    overlay: {
      positioning: {
        strategy: "fixed",
        anchor: "control",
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
      "Actual focus emphasizes the control boundary independently of focus-visible. Label color stays --foreground-default in every usable state; disabled label colors and explicit validation boundaries keep their existing priority. External Field labels retain their Field association.",
      "Input uses role='combobox', aria-autocomplete='list', aria-haspopup='listbox', aria-expanded, and aria-controls.",
      "aria-controls points at a stable listbox id whenever the popup is open, so the empty state remains a controllable region. aria-activedescendant is only emitted while an option is highlighted.",
      "Listbox container is named through aria-labelledby pointing at the visible combobox label.",
      "An optional description is connected to the input with aria-describedby. The control adds and removes only its own reference and preserves Field or consumer references.",
      "Listbox renders even when filtering produces zero options, so the empty announcement keeps a target for assistive tech.",
      "Options use role='option' and aria-selected.",
      "Highlighted option is mirrored through aria-activedescendant on the input.",
      "Filtered result count is announced through a visually-hidden role='status' aria-live='polite' region, debounced ~300ms during typing to avoid spamming assistive tech.",
      "Selection commit announces '{label} selected' (single) or '{label} added' / '{label} removed' (multi-select) through the same status region.",
      "Chip removal with multi-select announces '{label} removed' through the same status region for screen-reader feedback.",
      "The popup does not open from input focus alone; it opens on click, ArrowDown/ArrowUp, or typing — so tabbing through the field does not trigger status announcements.",
      "Internal trigger, clear, and chip-remove buttons use tabindex='-1' so the combobox stays a single tab stop.",
      "Clear button has an explicit aria-label when slots includes clear-action and replaces the trigger while a single-select value exists.",
      "Invalid status mirrors data-invalid with aria-invalid='true' on the input. Its error border survives hover and pointer or keyboard focus; keyboard focus keeps the independent standard ring.",
      "Multiple selection chips expose remove buttons with item-specific aria-label values.",
      "While loading, the listbox carries aria-busy='true' and the status region says loadingText; when loading ends it says the option count or the empty text. The Spinner row is aria-hidden so the state is said once.",
      "With filter='none' the status does not count the options on screen while the person types: they answer the previous text. It speaks when loading starts or when the options are replaced.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "input.ArrowDown": "Open the list and move to the next option.",
      "input.ArrowUp": "Open the list and move to the previous option.",
      "input.Home": "Move to the first filtered option.",
      "input.End": "Move to the last filtered option.",
      "input.Enter": "Select the highlighted option.",
      "input.Escape": "Close the list.",
      "input.Backspace": "When the chips input is empty, remove the last selected chip.",
      "input.Delete": "When the chips input is empty, remove the last selected chip.",
    },
  },
  packageTypes: ["ComboboxChangeDetail", "ComboboxQueryChangeDetail", "ComboboxCreateDetail", "ComboboxOption"],
  previewCss: `
.data-table__preview-items:has(.combobox[data-open]),
.data-table__preview-items:has(.combobox[data-open]) {
  align-items: flex-start;
  min-block-size: var(--container-400);
}
  `,
  constraints: [
    "The enabled control shell paints the Surface field candidate at rest, hover, focus, readonly, and validation states, and its query input stays transparent. Chips paint the chip candidate, one rung over the field in Dark. Disabled keeps its semantic fill; the floating listbox retains its surface paint.",
    "Combobox is restricted to predefined selectable items. Use Input for free-form search.",
    "Options loaded while typing: set options (an empty array until something loads), filter='none' and listen to combobox-query-change { query }. The Combobox never fetches: the consumer searches, sets loading while it waits, then replaces options. The input keeps focus and the typed text, and the highlight stays on an option that is still offered.",
    "Set create-label to offer creation at the end of the list. The results scroll above this action. A click or keyboard activation emits combobox-create with the current query. The product handles saving.",
    "Scroll Edge fades only the overflowing edges of the results viewport. The fixed creation option stays clear. Keyboard navigation reveals the active record within the readable area.",
    "Each option uses one line. When space is limited a middle ellipsis preserves the name and trailing word or quantity. The pointer tooltip and accessible name carry the complete label.",
    "combobox-query-change fires once per change of the typed text: after typing, after the person clears the field, and with an empty query after a choice or Escape empties it. Debouncing the search is the consumer's.",
    "A selected value reads by name even when the current options do not offer it: the label comes from the options, then from selectedOptions, then from the choice made in the list. Without any of them the value itself shows.",
    "With options set, values are the consumer's ids and are never rewritten; items keep deriving each id from its label. A value never holds a comma, since value joins multiple ids with commas.",
    "loading shows one Spinner row in the popup: under results that are still on screen, or in place of the empty text. The empty text shows only when loading is off and no option is offered.",
    "Content contract: label names the input; optional description is help rendered below the label and before the control. Blank description renders no node, spacing, or reference. Validation stays on invalid and the owning Field error.",
    "Combobox uses input-as-search anatomy: the visible input is the query source, listbox controller, and focus target. A readonly trigger with an internal popup search belongs to a future lookup, picker, or command-menu contract.",
    "Expose boolean state through presence attributes, not is-* classes.",
    "Trigger indicator uses the Material Symbols 'chevron_right' ligature through .icon and rotates with CSS.",
    "Leading icon addons use the `icon` prop and render through .icon as decorative Material Symbols.",
    "Clear button uses the Material Symbols 'close' ligature through .icon and replaces the trigger only for selected single-select comboboxes.",
    "Selected item indicator uses the Material Symbols 'check' ligature through .icon.",
    "Single and multiple options share the Surface State selected fill, hover, and pressing paint while retaining borderless row geometry and their selected check marker. Keyboard highlight adds an inset focus ring without clearing the committed selection fill.",
    "Combobox inputs opt out of credential autofill overlays with autocomplete='off', data-1p-ignore, and data-op-ignore because the query field is not a username, password, or one-time-code field.",
    "The visible input owns role='combobox' and DOM focus, but focus chrome belongs to .combobox__control. Suppress duplicate .combobox__input:focus-visible outline and input hover/active background while preserving keyboard-visible focus on the control shell.",
    "defaultValue accepts the same comma-separated id or label shape as value and initializes uncontrolled examples.",
    "Multiple-selection chips are visually scoped to Combobox and do not depend on Chip Group coordination semantics.",
    "The fixed popup measures its control and commits top/left/width before exposing [data-open], so the first visible frame is anchored to the control.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  events: [
    { name: "combobox-change", detail: "{ value: string; label: string; values: string[]; labels: string[] }", description: "Fires when the combobox value or selection changes." },
    { name: "combobox-create", detail: "{ query: string }", description: "Requests creation when the final action is activated. The consumer owns the new record. Accepting closes the popup and clears the query. Preventing the event keeps the search open. The selected value is preserved." },
    {
      name: "combobox-query-change",
      detail: "{ query: string }",
      description:
        "Fires when the typed text changes: after typing, after the person clears the field, and with an empty query after a choice or Escape empties it. query is the text as typed. A consumer that searches itself sets filter='none', loads on this event (debounced as it sees fit), sets loading while it waits and replaces options.",
    },
  ],
  examples: [
    {
      id: "default",
      title: "default",
      group: "Default",
      previewGroup: false,
      props: { label: "Choose a fruit", items: "Apple,Banana,Orange,Mango,Pear,Grape" },
      html: "<div class=\"combobox\"><label class=\"combobox-label\" id=\"fruit-combobox-label\" for=\"fruit-combobox\">Choose a fruit</label><div class=\"combobox__control\"><input class=\"combobox__input\" id=\"fruit-combobox\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"false\" placeholder=\"e.g. Apple\"><span class=\"combobox__actions\"><button class=\"combobox__button combobox__trigger\" type=\"button\" tabindex=\"-1\" aria-label=\"Open options\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></span></div></div>",
      webComponentHtml: "<n-combobox label=\"Choose a fruit\" items=\"Apple,Banana,Orange,Mango,Pear,Grape\" placeholder=\"e.g. Apple\"></n-combobox>",
    },
    {
      id: "multi-select",
      title: "multi-select",
      group: "Selection",
      props: { label: "Add fruits", multiSelect: "true", open: "true", autoHighlight: "true" },
      html: "<div class=\"combobox\" data-open data-multi-select><label class=\"combobox-label\" id=\"fruits-multiple-label\" for=\"fruits-multiple\">Add fruits</label><div class=\"combobox__control\" data-chips><span class=\"combobox__value\"></span><input class=\"combobox__input combobox__chips-input\" id=\"fruits-multiple\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"true\" aria-controls=\"fruits-list\"></div><div class=\"combobox__positioner\" data-open><div class=\"combobox__popup\" data-open data-side=\"bottom\" data-align=\"start\"><div class=\"combobox__listbox\" role=\"listbox\" id=\"fruits-list\" aria-labelledby=\"fruits-multiple-label\" aria-multiselectable=\"true\"><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\" data-highlighted><span class=\"combobox__option-text\">Apple</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Banana</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Orange</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Mango</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Pear</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Grape</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Peach</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Plum</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Kiwi</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Cherry</span></div></div></div></div></div>",
      webComponentHtml: "<n-combobox label=\"Add fruits\" items=\"Apple,Banana,Orange,Mango,Pear,Grape,Peach,Plum,Kiwi,Cherry\" multi-select open auto-highlight></n-combobox>",
    },
    {
      id: "server-search",
      title: "Options loaded while typing",
      group: "Server search",
      previewCustomElement: true,
      props: { filter: "none", options: "[]", selectedOptions: '[{"label":"Ada Lovelace","value":"p-204"}]', value: "p-204" },
      html: serverSearchStaticMarkup,
      webComponentHtml: serverSearchWebComponentMarkup,
    },
    {
      id: "list-group",
      title: "list-group",
      group: "Popup",
      props: { label: "Choose a fruit" },
      html: `<div class="combobox">
        <label class="combobox-label" id="fruit-grouped-label" for="fruit-grouped">Choose a fruit</label>
        <div class="combobox__control">
          <input class="combobox__input" id="fruit-grouped" role="combobox" autocomplete="off" data-1p-ignore data-op-ignore aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="fruit-grouped-list" placeholder="Select a fruit">
          <span class="combobox__actions"><button class="combobox__button combobox__trigger" type="button" tabindex="-1" aria-label="Open options"><span class="icon" aria-hidden="true">chevron_right</span></button></span>
        </div>
        <div class="combobox__positioner">
          <div class="combobox__popup" data-surface data-side="bottom" data-align="start">
            <div class="combobox__listbox" role="listbox" id="fruit-grouped-list" aria-labelledby="fruit-grouped-label">
              <div class="combobox__option-group" role="group" aria-labelledby="fruit-grouped-tropical-label">
                <div class="combobox__option-group-label" id="fruit-grouped-tropical-label">Tropical</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Mango</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Papaya</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pineapple</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Guava</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Banana</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="fruit-grouped-citrus-label">
                <div class="combobox__option-group-label" id="fruit-grouped-citrus-label">Citrus</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Orange</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Lime</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Grapefruit</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Tangerine</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Yuzu</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="fruit-grouped-orchard-label">
                <div class="combobox__option-group-label" id="fruit-grouped-orchard-label">Orchard</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Apple</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pear</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Peach</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Plum</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`,
      webComponentHtml: `<div class="combobox">
        <label class="combobox-label" id="fruit-grouped-label" for="fruit-grouped">Choose a fruit</label>
        <div class="combobox__control">
          <input class="combobox__input" id="fruit-grouped" role="combobox" autocomplete="off" data-1p-ignore data-op-ignore aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="fruit-grouped-list" placeholder="Select a fruit">
          <span class="combobox__actions"><button class="combobox__button combobox__trigger" type="button" tabindex="-1" aria-label="Open options"><span class="icon" aria-hidden="true">chevron_right</span></button></span>
        </div>
        <div class="combobox__positioner">
          <div class="combobox__popup" data-surface data-side="bottom" data-align="start">
            <div class="combobox__listbox" role="listbox" id="fruit-grouped-list" aria-labelledby="fruit-grouped-label">
              <div class="combobox__option-group" role="group" aria-labelledby="fruit-grouped-tropical-label">
                <div class="combobox__option-group-label" id="fruit-grouped-tropical-label">Tropical</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Mango</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Papaya</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pineapple</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Guava</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Banana</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="fruit-grouped-citrus-label">
                <div class="combobox__option-group-label" id="fruit-grouped-citrus-label">Citrus</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Orange</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Lime</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Grapefruit</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Tangerine</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Yuzu</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="fruit-grouped-orchard-label">
                <div class="combobox__option-group-label" id="fruit-grouped-orchard-label">Orchard</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Apple</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pear</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Peach</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Plum</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`,
    },
    {
      id: "start-icon",
      title: "start-icon",
      group: "Control",
      props: { label: "Choose a timezone", icon: "public", open: "true" },
      html: `<div class="combobox" data-open>
        <label class="combobox-label" id="timezone-control-addon-label" for="timezone-control-addon">Choose a timezone</label>
        <div class="combobox__control">
          <span class="combobox__control-addon" aria-hidden="true"><span class="icon">public</span></span>
          <input class="combobox__input" id="timezone-control-addon" role="combobox" autocomplete="off" data-1p-ignore data-op-ignore aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="true" aria-controls="timezone-control-addon-list" placeholder="Select a timezone">
          <span class="combobox__actions"><button class="combobox__button combobox__trigger" type="button" tabindex="-1" aria-label="Close options" data-popup-open><span class="icon" aria-hidden="true">chevron_right</span></button></span>
        </div>
        <div class="combobox__positioner" data-open>
          <div class="combobox__popup" data-surface data-open data-side="bottom" data-align="start">
            <div class="combobox__listbox" role="listbox" id="timezone-control-addon-list" aria-labelledby="timezone-control-addon-label">
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-utc-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-utc-label">UTC</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">UTC</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-africa-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-africa-label">Africa</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Abidjan - Abidjan</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Accra - Accra</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Addis_Ababa - Addis Ababa</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Algiers - Algiers</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Asmera - Asmera</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Bamako - Bamako</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Bangui - Bangui</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Banjul - Banjul</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Bissau - Bissau</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Blantyre - Blantyre</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Brazzaville - Brazzaville</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Bujumbura - Bujumbura</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Cairo - Cairo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Casablanca - Casablanca</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Ceuta - Ceuta</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Conakry - Conakry</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Dakar - Dakar</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Dar_es_Salaam - Dar es Salaam</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Djibouti - Djibouti</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Douala - Douala</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/El_Aaiun - El Aaiun</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Freetown - Freetown</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Gaborone - Gaborone</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Harare - Harare</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Johannesburg - Johannesburg</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Juba - Juba</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Kampala - Kampala</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Khartoum - Khartoum</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Kigali - Kigali</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Kinshasa - Kinshasa</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Lagos - Lagos</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Libreville - Libreville</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Lome - Lome</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Luanda - Luanda</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Lubumbashi - Lubumbashi</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Lusaka - Lusaka</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Malabo - Malabo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Maputo - Maputo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Maseru - Maseru</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Mbabane - Mbabane</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Mogadishu - Mogadishu</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Monrovia - Monrovia</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Nairobi - Nairobi</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Ndjamena - Ndjamena</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Niamey - Niamey</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Nouakchott - Nouakchott</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Ouagadougou - Ouagadougou</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Porto-Novo - Porto-Novo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Sao_Tome - Sao Tome</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Tripoli - Tripoli</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Tunis - Tunis</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Africa/Windhoek - Windhoek</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-america-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-america-label">America</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Adak - Adak</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Anchorage - Anchorage</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Anguilla - Anguilla</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Antigua - Antigua</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Araguaina - Araguaina</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Argentina/La_Rioja - La Rioja</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Argentina/Rio_Gallegos - Rio Gallegos</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Argentina/Salta - Salta</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Argentina/San_Juan - San Juan</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Argentina/San_Luis - San Luis</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Argentina/Tucuman - Tucuman</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Argentina/Ushuaia - Ushuaia</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Aruba - Aruba</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Asuncion - Asuncion</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Bahia - Bahia</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Bahia_Banderas - Bahia Banderas</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Barbados - Barbados</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Belem - Belem</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Belize - Belize</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Blanc-Sablon - Blanc-Sablon</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Boa_Vista - Boa Vista</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Bogota - Bogota</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Boise - Boise</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Buenos_Aires - Buenos Aires</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Cambridge_Bay - Cambridge Bay</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Campo_Grande - Campo Grande</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Cancun - Cancun</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Caracas - Caracas</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Catamarca - Catamarca</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Cayenne - Cayenne</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Cayman - Cayman</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Chicago - Chicago</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Chihuahua - Chihuahua</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Ciudad_Juarez - Ciudad Juarez</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Coral_Harbour - Coral Harbour</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Cordoba - Cordoba</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Costa_Rica - Costa Rica</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Coyhaique - Coyhaique</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Creston - Creston</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Cuiaba - Cuiaba</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Curacao - Curacao</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Danmarkshavn - Danmarkshavn</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Dawson - Dawson</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Dawson_Creek - Dawson Creek</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Denver - Denver</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Detroit - Detroit</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Dominica - Dominica</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Edmonton - Edmonton</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Eirunepe - Eirunepe</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/El_Salvador - El Salvador</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Fort_Nelson - Fort Nelson</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Fortaleza - Fortaleza</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Glace_Bay - Glace Bay</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Godthab - Godthab</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Goose_Bay - Goose Bay</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Grand_Turk - Grand Turk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Grenada - Grenada</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Guadeloupe - Guadeloupe</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Guatemala - Guatemala</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Guayaquil - Guayaquil</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Guyana - Guyana</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Halifax - Halifax</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Havana - Havana</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Hermosillo - Hermosillo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Indiana/Knox - Knox</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Indiana/Marengo - Marengo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Indiana/Petersburg - Petersburg</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Indiana/Tell_City - Tell City</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Indiana/Vevay - Vevay</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Indiana/Vincennes - Vincennes</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Indiana/Winamac - Winamac</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Indianapolis - Indianapolis</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Inuvik - Inuvik</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Iqaluit - Iqaluit</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Jamaica - Jamaica</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Jujuy - Jujuy</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Juneau - Juneau</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Kentucky/Monticello - Monticello</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Kralendijk - Kralendijk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/La_Paz - La Paz</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Lima - Lima</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Los_Angeles - Los Angeles</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Louisville - Louisville</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Lower_Princes - Lower Princes</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Maceio - Maceio</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Managua - Managua</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Manaus - Manaus</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Marigot - Marigot</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Martinique - Martinique</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Matamoros - Matamoros</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Mazatlan - Mazatlan</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Mendoza - Mendoza</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Menominee - Menominee</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Merida - Merida</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Metlakatla - Metlakatla</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Mexico_City - Mexico City</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Miquelon - Miquelon</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Moncton - Moncton</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Monterrey - Monterrey</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Montevideo - Montevideo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Montserrat - Montserrat</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Nassau - Nassau</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/New_York - New York</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Nome - Nome</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Noronha - Noronha</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/North_Dakota/Beulah - Beulah</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/North_Dakota/Center - Center</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/North_Dakota/New_Salem - New Salem</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Ojinaga - Ojinaga</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Panama - Panama</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Paramaribo - Paramaribo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Phoenix - Phoenix</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Port-au-Prince - Port-au-Prince</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Port_of_Spain - Port of Spain</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Porto_Velho - Porto Velho</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Puerto_Rico - Puerto Rico</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Punta_Arenas - Punta Arenas</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Rankin_Inlet - Rankin Inlet</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Recife - Recife</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Regina - Regina</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Resolute - Resolute</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Rio_Branco - Rio Branco</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Santarem - Santarem</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Santiago - Santiago</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Santo_Domingo - Santo Domingo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Sao_Paulo - Sao Paulo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Scoresbysund - Scoresbysund</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Sitka - Sitka</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/St_Barthelemy - St Barthelemy</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/St_Johns - St Johns</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/St_Kitts - St Kitts</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/St_Lucia - St Lucia</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/St_Thomas - St Thomas</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/St_Vincent - St Vincent</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Swift_Current - Swift Current</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Tegucigalpa - Tegucigalpa</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Thule - Thule</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Tijuana - Tijuana</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Toronto - Toronto</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Tortola - Tortola</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Vancouver - Vancouver</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Whitehorse - Whitehorse</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Winnipeg - Winnipeg</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">America/Yakutat - Yakutat</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-antarctica-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-antarctica-label">Antarctica</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Casey - Casey</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Davis - Davis</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/DumontDUrville - DumontDUrville</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Macquarie - Macquarie</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Mawson - Mawson</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/McMurdo - McMurdo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Palmer - Palmer</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Rothera - Rothera</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Syowa - Syowa</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Troll - Troll</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Antarctica/Vostok - Vostok</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-arctic-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-arctic-label">Arctic</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Arctic/Longyearbyen - Longyearbyen</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-asia-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-asia-label">Asia</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Aden - Aden</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Almaty - Almaty</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Amman - Amman</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Anadyr - Anadyr</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Aqtau - Aqtau</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Aqtobe - Aqtobe</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Ashgabat - Ashgabat</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Atyrau - Atyrau</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Baghdad - Baghdad</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Bahrain - Bahrain</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Baku - Baku</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Bangkok - Bangkok</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Barnaul - Barnaul</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Beirut - Beirut</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Bishkek - Bishkek</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Brunei - Brunei</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Calcutta - Calcutta</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Chita - Chita</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Colombo - Colombo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Damascus - Damascus</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Dhaka - Dhaka</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Dili - Dili</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Dubai - Dubai</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Dushanbe - Dushanbe</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Famagusta - Famagusta</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Gaza - Gaza</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Hebron - Hebron</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Hong_Kong - Hong Kong</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Hovd - Hovd</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Irkutsk - Irkutsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Jakarta - Jakarta</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Jayapura - Jayapura</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Jerusalem - Jerusalem</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Kabul - Kabul</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Kamchatka - Kamchatka</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Karachi - Karachi</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Katmandu - Katmandu</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Khandyga - Khandyga</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Krasnoyarsk - Krasnoyarsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Kuala_Lumpur - Kuala Lumpur</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Kuching - Kuching</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Kuwait - Kuwait</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Macau - Macau</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Magadan - Magadan</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Makassar - Makassar</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Manila - Manila</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Muscat - Muscat</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Nicosia - Nicosia</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Novokuznetsk - Novokuznetsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Novosibirsk - Novosibirsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Omsk - Omsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Oral - Oral</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Phnom_Penh - Phnom Penh</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Pontianak - Pontianak</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Pyongyang - Pyongyang</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Qatar - Qatar</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Qostanay - Qostanay</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Qyzylorda - Qyzylorda</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Rangoon - Rangoon</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Riyadh - Riyadh</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Saigon - Saigon</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Sakhalin - Sakhalin</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Samarkand - Samarkand</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Seoul - Seoul</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Shanghai - Shanghai</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Singapore - Singapore</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Srednekolymsk - Srednekolymsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Taipei - Taipei</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Tashkent - Tashkent</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Tbilisi - Tbilisi</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Tehran - Tehran</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Thimphu - Thimphu</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Tokyo - Tokyo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Tomsk - Tomsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Ulaanbaatar - Ulaanbaatar</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Urumqi - Urumqi</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Ust-Nera - Ust-Nera</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Vientiane - Vientiane</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Vladivostok - Vladivostok</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Yakutsk - Yakutsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Yekaterinburg - Yekaterinburg</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Asia/Yerevan - Yerevan</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-atlantic-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-atlantic-label">Atlantic</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/Azores - Azores</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/Bermuda - Bermuda</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/Canary - Canary</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/Cape_Verde - Cape Verde</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/Faeroe - Faeroe</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/Madeira - Madeira</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/Reykjavik - Reykjavik</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/South_Georgia - South Georgia</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/St_Helena - St Helena</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Atlantic/Stanley - Stanley</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-australia-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-australia-label">Australia</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Adelaide - Adelaide</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Brisbane - Brisbane</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Broken_Hill - Broken Hill</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Darwin - Darwin</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Eucla - Eucla</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Hobart - Hobart</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Lindeman - Lindeman</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Lord_Howe - Lord Howe</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Melbourne - Melbourne</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Perth - Perth</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Australia/Sydney - Sydney</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-europe-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-europe-label">Europe</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Amsterdam - Amsterdam</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Andorra - Andorra</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Astrakhan - Astrakhan</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Athens - Athens</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Belgrade - Belgrade</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Berlin - Berlin</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Bratislava - Bratislava</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Brussels - Brussels</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Bucharest - Bucharest</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Budapest - Budapest</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Busingen - Busingen</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Chisinau - Chisinau</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Copenhagen - Copenhagen</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Dublin - Dublin</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Gibraltar - Gibraltar</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Guernsey - Guernsey</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Helsinki - Helsinki</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Isle_of_Man - Isle of Man</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Istanbul - Istanbul</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Jersey - Jersey</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Kaliningrad - Kaliningrad</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Kiev - Kiev</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Kirov - Kirov</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Lisbon - Lisbon</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Ljubljana - Ljubljana</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/London - London</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Luxembourg - Luxembourg</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Madrid - Madrid</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Malta - Malta</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Mariehamn - Mariehamn</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Minsk - Minsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Monaco - Monaco</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Moscow - Moscow</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Oslo - Oslo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Paris - Paris</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Podgorica - Podgorica</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Prague - Prague</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Riga - Riga</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Rome - Rome</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Samara - Samara</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/San_Marino - San Marino</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Sarajevo - Sarajevo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Saratov - Saratov</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Simferopol - Simferopol</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Skopje - Skopje</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Sofia - Sofia</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Stockholm - Stockholm</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Tallinn - Tallinn</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Tirane - Tirane</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Ulyanovsk - Ulyanovsk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Vaduz - Vaduz</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Vatican - Vatican</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Vienna - Vienna</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Vilnius - Vilnius</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Volgograd - Volgograd</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Warsaw - Warsaw</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Zagreb - Zagreb</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Europe/Zurich - Zurich</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-indian-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-indian-label">Indian</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Antananarivo - Antananarivo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Chagos - Chagos</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Christmas - Christmas</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Cocos - Cocos</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Comoro - Comoro</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Kerguelen - Kerguelen</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Mahe - Mahe</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Maldives - Maldives</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Mauritius - Mauritius</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Mayotte - Mayotte</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Indian/Reunion - Reunion</span></div>
                </div>
              </div>
              <div class="combobox__separator" role="separator"></div>
              <div class="combobox__option-group" role="group" aria-labelledby="timezone-control-addon-pacific-label">
                <div class="combobox__option-group-label" id="timezone-control-addon-pacific-label">Pacific</div>
                <div class="combobox__option-group-body" role="presentation">
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Apia - Apia</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Auckland - Auckland</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Bougainville - Bougainville</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Chatham - Chatham</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Easter - Easter</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Efate - Efate</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Enderbury - Enderbury</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Fakaofo - Fakaofo</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Fiji - Fiji</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Funafuti - Funafuti</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Galapagos - Galapagos</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Gambier - Gambier</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Guadalcanal - Guadalcanal</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Guam - Guam</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Honolulu - Honolulu</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Kiritimati - Kiritimati</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Kosrae - Kosrae</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Kwajalein - Kwajalein</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Majuro - Majuro</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Marquesas - Marquesas</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Midway - Midway</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Nauru - Nauru</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Niue - Niue</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Norfolk - Norfolk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Noumea - Noumea</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Pago_Pago - Pago Pago</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Palau - Palau</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Pitcairn - Pitcairn</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Ponape - Ponape</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Port_Moresby - Port Moresby</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Rarotonga - Rarotonga</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Saipan - Saipan</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Tahiti - Tahiti</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Tarawa - Tarawa</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Tongatapu - Tongatapu</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Truk - Truk</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Wake - Wake</span></div>
                  <div class="combobox__option" role="option" aria-selected="false"><span class="combobox__option-text">Pacific/Wallis - Wallis</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`,
      webComponentHtml: "<div class=\"combobox\" data-open><label class=\"combobox-label\" id=\"timezone-control-addon-label\" for=\"timezone-control-addon\">Choose a timezone</label><div class=\"combobox__control\"><span class=\"combobox__control-addon\" aria-hidden=\"true\"><span class=\"icon\">public</span></span><input class=\"combobox__input\" id=\"timezone-control-addon\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"true\" aria-controls=\"timezone-control-addon-list\" placeholder=\"Select a timezone\"><span class=\"combobox__actions\"><button class=\"combobox__button combobox__trigger\" type=\"button\" tabindex=\"-1\" aria-label=\"Close options\" data-popup-open><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></span></div><div class=\"combobox__positioner\" data-open><div class=\"combobox__popup\" data-open data-side=\"bottom\" data-align=\"start\"><div class=\"combobox__listbox\" role=\"listbox\" id=\"timezone-control-addon-list\" aria-labelledby=\"timezone-control-addon-label\"><div class=\"combobox__option-group\" role=\"group\" aria-labelledby=\"timezone-control-addon-americas-label\"><div class=\"combobox__option-group-label\" id=\"timezone-control-addon-americas-label\">Americas</div><div class=\"combobox__option-group-body\" role=\"presentation\"><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">(GMT-5) New York</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">(GMT-8) Los Angeles</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">(GMT-6) Chicago</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">(GMT-5) Toronto</span></div></div></div><div class=\"combobox__separator\" role=\"separator\"></div><div class=\"combobox__option-group\" role=\"group\" aria-labelledby=\"timezone-control-addon-europe-label\"><div class=\"combobox__option-group-label\" id=\"timezone-control-addon-europe-label\">Europe</div><div class=\"combobox__option-group-body\" role=\"presentation\"><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">(GMT+0) London</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">(GMT+1) Berlin</span></div></div></div></div></div></div></div>",
    },
    {
      id: "open",
      title: "open",
      group: "State",
      props: { label: "Choose a fruit", items: "Apple,Banana,Orange,Mango,Pear,Grape", value: "banana", open: "true" },
      html: "<div class=\"combobox\" data-open><label class=\"combobox-label\" id=\"fruit-open-label\" for=\"fruit-open\">Choose a fruit</label><div class=\"combobox__control\"><input class=\"combobox__input\" id=\"fruit-open\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"true\" aria-controls=\"fruit-open-list\" aria-activedescendant=\"fruit-open-banana\" value=\"Banana\"><span class=\"combobox__actions\"><button class=\"combobox__button combobox__trigger\" type=\"button\" tabindex=\"-1\" aria-label=\"Close options\" data-popup-open><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></span></div><div class=\"combobox__positioner\" data-open><div class=\"combobox__popup\" data-open data-side=\"bottom\" data-align=\"start\"><div class=\"combobox__listbox\" role=\"listbox\" id=\"fruit-open-list\" aria-labelledby=\"fruit-open-label\"><div class=\"combobox__option\" role=\"option\" id=\"fruit-open-apple\" aria-selected=\"false\"><span class=\"combobox__option-text\">Apple</span></div><div class=\"combobox__option\" role=\"option\" id=\"fruit-open-banana\" aria-selected=\"true\" data-selected data-highlighted><span class=\"combobox__option-text\">Banana</span><span class=\"icon combobox__option-indicator\" aria-hidden=\"true\">check</span></div><div class=\"combobox__option\" role=\"option\" id=\"fruit-open-orange\" aria-selected=\"false\"><span class=\"combobox__option-text\">Orange</span></div><div class=\"combobox__option\" role=\"option\" id=\"fruit-open-mango\" aria-selected=\"false\"><span class=\"combobox__option-text\">Mango</span></div><div class=\"combobox__option\" role=\"option\" id=\"fruit-open-pear\" aria-selected=\"false\"><span class=\"combobox__option-text\">Pear</span></div><div class=\"combobox__option\" role=\"option\" id=\"fruit-open-grape\" aria-selected=\"false\"><span class=\"combobox__option-text\">Grape</span></div></div></div></div></div>",
      webComponentHtml: "<n-combobox label=\"Choose a fruit\" items=\"Apple,Banana,Orange,Mango,Pear,Grape\" value=\"banana\" open></n-combobox>",
    },
    {
      id: "default-value",
      title: "default-value",
      group: "State",
      props: { label: "Choose a fruit", items: "Apple,Banana,Orange,Mango,Pear,Grape", defaultValue: "mango" },
      html: "<div class=\"combobox\"><label class=\"combobox-label\" id=\"fruit-default-value-label\" for=\"fruit-default-value\">Choose a fruit</label><div class=\"combobox__control\"><input class=\"combobox__input\" id=\"fruit-default-value\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"false\" value=\"Mango\" placeholder=\"e.g. Apple\"><span class=\"combobox__actions\"><button class=\"combobox__button combobox__trigger\" type=\"button\" tabindex=\"-1\" aria-label=\"Open options\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></span></div></div>",
      webComponentHtml: "<n-combobox label=\"Choose a fruit\" items=\"Apple,Banana,Orange,Mango,Pear,Grape\" default-value=\"mango\"></n-combobox>",
    },
    {
      id: "empty",
      title: "empty",
      group: "State",
      props: { label: "Choose a country", items: "Argentina,Australia,Brazil,Canada,China", open: "true" },
      html: "<div class=\"combobox\" data-open><label class=\"combobox-label\" id=\"country-empty-label\" for=\"country-empty\">Choose a country</label><div class=\"combobox__control\"><input class=\"combobox__input\" id=\"country-empty\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"true\" aria-controls=\"country-empty-list\" value=\"zzz\" placeholder=\"Select a country\"><span class=\"combobox__actions\"><button class=\"combobox__button combobox__trigger\" type=\"button\" tabindex=\"-1\" aria-label=\"Close options\" data-popup-open><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></span></div><div class=\"combobox__positioner\" data-open><div class=\"combobox__popup\" data-open data-empty data-side=\"bottom\" data-align=\"start\"><div class=\"combobox__listbox\" role=\"listbox\" id=\"country-empty-list\" aria-labelledby=\"country-empty-label\"></div><div class=\"combobox__empty\">No countries found.</div></div></div></div>",
      webComponentHtml: "<n-combobox label=\"Choose a country\" items=\"\" placeholder=\"Select a country\" open></n-combobox>",
    },
    {
      id: "auto-highlight",
      title: "auto-highlight",
      group: "Behavior",
      props: { label: "Choose a framework", items: "Next.js,SvelteKit,Nuxt.js,Remix,Astro,SolidStart,Qwik,Angular,Vue,React", open: "true", autoHighlight: "true" },
      html: "<div class=\"combobox\" data-open><label class=\"combobox-label\" id=\"framework-auto-highlight-label\" for=\"framework-auto-highlight\">Choose a framework</label><div class=\"combobox__control\"><input class=\"combobox__input\" id=\"framework-auto-highlight\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"true\" aria-controls=\"framework-auto-highlight-list\" aria-activedescendant=\"framework-auto-highlight-next\" placeholder=\"Select a framework\"><span class=\"combobox__actions\"><button class=\"combobox__button combobox__trigger\" type=\"button\" tabindex=\"-1\" aria-label=\"Close options\" data-popup-open><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></span></div><div class=\"combobox__positioner\" data-open><div class=\"combobox__popup\" data-open data-side=\"bottom\" data-align=\"start\"><div class=\"combobox__listbox\" role=\"listbox\" id=\"framework-auto-highlight-list\" aria-labelledby=\"framework-auto-highlight-label\"><div class=\"combobox__option\" role=\"option\" id=\"framework-auto-highlight-next\" aria-selected=\"false\" data-highlighted><span class=\"combobox__option-text\">Next.js</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">SvelteKit</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Nuxt.js</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Remix</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Astro</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">SolidStart</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Qwik</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Angular</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">Vue</span></div><div class=\"combobox__option\" role=\"option\" aria-selected=\"false\"><span class=\"combobox__option-text\">React</span></div></div></div></div></div>",
      webComponentHtml: "<n-combobox label=\"Choose a framework\" items=\"Next.js,SvelteKit,Nuxt.js,Remix,Astro,SolidStart,Qwik,Angular,Vue,React\" placeholder=\"Select a framework\" open auto-highlight></n-combobox>",
    },
    {
      id: "clear",
      title: "clear",
      group: "Behavior",
      props: { slots: "label clear-action", label: "Choose a fruit", items: "Apple,Banana,Orange,Mango,Pear,Grape", value: "banana" },
      html: "<div class=\"combobox\" data-slots=\"label clear-action\"><label class=\"combobox-label\" id=\"fruit-clear-label\" for=\"fruit-clear\">Choose a fruit</label><div class=\"combobox__control\"><input class=\"combobox__input\" id=\"fruit-clear\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"false\" value=\"Banana\" placeholder=\"e.g. Apple\"><span class=\"combobox__actions\"><button class=\"combobox__button combobox__clear\" type=\"button\" tabindex=\"-1\" aria-label=\"Clear selection\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></span></div></div>",
      webComponentHtml: "<n-combobox slots=\"label clear-action\" label=\"Choose a fruit\" items=\"Apple,Banana,Orange,Mango,Pear,Grape\" value=\"banana\"></n-combobox>",
    },
    {
      id: "invalid",
      title: "invalid",
      group: "State",
      props: { label: "Choose a framework", invalid: "true" },
      html: "<div class=\"combobox\" data-invalid><label class=\"combobox-label\" id=\"framework-invalid-label\" for=\"framework-invalid\">Choose a framework</label><div class=\"combobox__control\" data-invalid><input class=\"combobox__input\" id=\"framework-invalid\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"false\" aria-invalid=\"true\" placeholder=\"Select a framework\"><span class=\"combobox__actions\"><button class=\"combobox__button combobox__trigger\" type=\"button\" tabindex=\"-1\" aria-label=\"Open options\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></span></div></div>",
      webComponentHtml: "<n-combobox label=\"Choose a framework\" items=\"Next.js,SvelteKit,Nuxt.js,Remix,Astro,SolidStart,Qwik,Angular,Vue,React\" placeholder=\"Select a framework\" invalid></n-combobox>",
    },
    {
      id: "disabled",
      title: "disabled",
      group: "State",
      props: { label: "Choose a framework", items: "Next.js,SvelteKit,Nuxt.js,Remix,Astro,SolidStart,Qwik,Angular,Vue,React", placeholder: "Select a framework", disabled: "true" },
      html: "<div class=\"combobox\" data-disabled><label class=\"combobox-label\" id=\"framework-disabled-label\" for=\"framework-disabled\">Choose a framework</label><div class=\"combobox__control\" data-disabled><input class=\"combobox__input\" id=\"framework-disabled\" role=\"combobox\" autocomplete=\"off\" data-1p-ignore data-op-ignore aria-autocomplete=\"list\" aria-haspopup=\"listbox\" aria-expanded=\"false\" placeholder=\"Select a framework\" disabled><span class=\"combobox__actions\"><button class=\"combobox__button combobox__trigger\" type=\"button\" tabindex=\"-1\" aria-label=\"Open options\" disabled><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></span></div></div>",
      webComponentHtml: "<n-combobox label=\"Choose a framework\" items=\"Next.js,SvelteKit,Nuxt.js,Remix,Astro,SolidStart,Qwik,Angular,Vue,React\" placeholder=\"Select a framework\" disabled></n-combobox>",
    },
    {
      id: "description", title: "Label and description", group: "Control", props: { label: "Location", description: "Choose the office closest to you." }, previewCustomElement: true,
      html: '<n-combobox label="Location" items="Sydney,Melbourne,Brisbane" placeholder="Search locations" description="Choose the office closest to you."></n-combobox>',
      webComponentHtml: '<n-combobox label="Location" items="Sydney,Melbourne,Brisbane" placeholder="Search locations" description="Choose the office closest to you."></n-combobox>',
    },
    {
      id: "slots-clear",
      title: "Content slots",
      group: "Slots",
      previewCustomElement: true,
      props: {"slots":"label start-icon clear-action","icon":"search","value":"banana"},
      html: "<n-combobox slots=\"label start-icon clear-action\" label=\"Choose a fruit\" icon=\"search\" value=\"banana\"></n-combobox>",
      webComponentHtml: "<n-combobox slots=\"label start-icon clear-action\" label=\"Choose a fruit\" icon=\"search\" value=\"banana\"></n-combobox>",
    },
    {
      id: "focus-label-owners", title: "Focus follows the input · click or Tab", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-combobox label="Location" items="Sydney,Melbourne,Brisbane" placeholder="Search locations"></n-combobox><n-field label="Another location"><n-combobox label="" slots="none" items="Sydney,Melbourne,Brisbane" placeholder="Search locations"></n-combobox></n-field></div>',
      webComponentHtml: '<div class="field-group"><n-combobox label="Location" items="Sydney,Melbourne,Brisbane" placeholder="Search locations"></n-combobox><n-field label="Another location"><n-combobox label="" slots="none" items="Sydney,Melbourne,Brisbane" placeholder="Search locations"></n-combobox></n-field></div>',
    },
  ],
});

export type ComboboxChangeDetail = {
  value: string;
  label: string;
  values: string[];
  labels: string[];
};

/** The text in the input after the person typed, cleared it, or a choice reset it. */
export type ComboboxQueryChangeDetail = {
  query: string;
};

export type ComboboxCreateDetail = { query: string };

/** One structured option. value is the id the Combobox reports; it defaults to a slug of the label. */
export type ComboboxOption = {
  label: string;
  value?: string;
};

type ComboboxItem = { label: string; value: string };
const CREATE_OPTION = Symbol("create-option");
type ComboboxPopupItem = ComboboxItem | { label: string; value: typeof CREATE_OPTION };

// The compact label keeps the name and the last word or quantity and unit.
function optionLabelEnds(label: string): [string, string] {
  const tail = /\s+(?:\p{N}[\p{N}.,]*\s+)?\S+$/u.exec(label);
  if (tail && tail.index >= label.length / 3) {
    const prefix = label.slice(0, tail.index);
    const separator = prefix.search(/\s+[–—·]\s+/u);
    const cut = separator >= 0 ? separator : prefix.search(/\s/u);
    return [cut < 0 ? prefix : prefix.slice(0, cut), tail[0]];
  }
  const characters = splitCharacters(label);
  const half = Math.ceil(characters.length / 2);
  return [characters.slice(0, half).join(""), characters.slice(half).join("")];
}

type ComboboxFocusModality = "none" | "pointer" | "keyboard";
type ComboboxInputModality = Exclude<ComboboxFocusModality, "none">;
type ComboboxHighlightModality = "none" | "input" | "keyboard" | "pointer";

const comboboxNavigationKeys = new Set(["ArrowDown", "ArrowUp", "Home", "End", "PageDown", "PageUp", "Tab"]);

let comboboxIdCounter = 0;
let lastComboboxFocusModality: ComboboxInputModality = "pointer";

if (typeof window !== "undefined") {
  window.addEventListener(
    "pointerdown",
    () => {
      lastComboboxFocusModality = "pointer";
    },
    { capture: true, passive: true },
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (comboboxNavigationKeys.has(event.key)) lastComboboxFocusModality = "keyboard";
    },
    { capture: true },
  );
}

export class NCombobox extends NanaosElement {
  static readonly tag = "n-combobox";

  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";

  @property({ reflect: true }) surface?: ContainerStyle;
  @property() label = "Choose a fruit";
  @property() description = "";
  @property({ reflect: true }) slots?: string;
  @property() items = "Apple,Banana,Orange,Mango";
  /**
   * Structured options: an array through the property, JSON text through the
   * attribute. Once set, it replaces items, and an empty array is an empty
   * list. Replace it at any time; an open popup keeps focus and typed text.
   */
  @property() options?: ComboboxOption[] | string;
  /**
   * Labels for selected values that are not among the current options, in the
   * same shape as options. A relationship field passes the records it holds.
   */
  @property({ attribute: "selected-options" }) selectedOptions?: ComboboxOption[] | string;
  /** contains narrows the options by the typed text; none shows them as given. */
  @property() filter: ComboboxFilter = "contains";
  /** The consumer is loading options: the popup shows a Spinner and the status says so. */
  @property({ type: Boolean, reflect: true }) loading = false;
  /** Text beside the Spinner and in the status while loading. */
  @property({ attribute: "loading-text" }) loadingText = COMBOBOX_LOADING_TEXT;
  @property() placeholder = "e.g. Apple";
  @property() icon = "";
  @property({ reflect: true }) value = "";
  @property() defaultValue = "";
  @property() emptyText = "";
  @property({ attribute: "create-label" }) createLabel = "";
  @property({ attribute: "create-query-label" }) createQueryLabel = COMBOBOX_CREATE_QUERY_LABEL;
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ type: Boolean, reflect: true, attribute: "multi-select" }) multiSelect = false;
  @property({ type: Boolean, reflect: true }) autoHighlight = false;
  @property({ type: Boolean, reflect: true }) invalid = false;
  @property({ type: Boolean, reflect: true }) disabled = false;

  @state() query = "";
  @property({ type: Boolean, attribute: "allow-custom-value" }) allowCustomValue = false;
  @state() queryActive = false;
  @state() highlightedIndex = -1;
  @state() positionStyle: OverlayPositionStyle = {};
  @state() announcement = "";
  @state() focusModality: ComboboxFocusModality = "none";
  @state() highlightModality: ComboboxHighlightModality = "none";

  private instanceId = `n-combobox-${++comboboxIdCounter}`;
  private dismissHandle: DismissHandle | null = null;
  private controlElement: HTMLDivElement | null = null;
  private inputElement: HTMLInputElement | null = null;
  private renderedPositionStyle: OverlayPositionStyle = {};
  private positionFrame = 0;
  private optionTextObserver?: ResizeObserver;
  private resultsViewport: HTMLElement | null = null;
  private scrollEdge?: ScrollEdgeHandle;
  private releaseAnchorLayout?: () => void;
  private announceTimer = 0;
  private ariaReferences = new OwnedAriaReferences();
  private renderedReferences: AriaReferenceMap = {};
  // The query the last combobox-query-change reported.
  private reportedQuery = "";
  // The value of the highlighted option at the last render, so the highlight
  // follows its option when the options are replaced.
  private highlightedValue: ComboboxPopupItem["value"] | null = null;
  // Labels of the values the person chose here. A value stays readable after
  // the options that offered it are replaced by another search.
  private chosenLabels = new Map<string, string>();
  private parsedOptions?: { source: unknown; items: ComboboxItem[] | null };
  private parsedSelectedOptions?: { source: unknown; items: ComboboxItem[] };

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      if (!this.value && this.defaultValue) this.value = this.normalizedValue(this.defaultValue);
      if (this.value) this.value = this.normalizedValue(this.value);
      this.query = "";
      this.queryActive = false;
      this.highlightedIndex = this.open && this.autoHighlight && this.filteredItems().length ? 0 : -1;
      return;
    }
    if (changed.has("open")) this.onOpenChange();
    if (changed.has("defaultValue")) this.onDefaultValueChange();
    if (changed.has("value")) {
      const previous = this.value;
      this.onValueChange();
      // The watcher runs again after the normalized value is written.
      if (this.value !== previous) this.onValueChange();
    }
    if (changed.has("multiSelect")) this.onMultiSelectChange();
    if (changed.has("options") || changed.has("items") || changed.has("filter") || changed.has("createLabel")) this.onOptionsChange();
    if (changed.has("loading") || ((changed.has("options") || changed.has("items")) && !this.loading)) this.onResultsChange();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.connectPositioning();
  }

  protected override updated(changed: PropertyValues<this>): void {
    const rerender = this.rendered;
    super.updated(changed);
    this.ariaReferences.sync(this.inputElement, this.renderedReferences);
    if (rerender) this.requestPositionSync();
    this.highlightedValue = this.popupItems()[this.highlightedIndex]?.value ?? null;
    if (changed.has("open") || changed.has("createLabel")) this.syncScrollEdge();
    if (this.open && this.highlightModality === "keyboard" && (changed.has("highlightedIndex") || changed.has("open"))) {
      const activeId = this.inputElement?.getAttribute("aria-activedescendant");
      const row = activeId ? this.ownerDocument.getElementById(activeId) : null;
      if (row && this.resultsViewport?.contains(row)) {
        if (this.highlightedIndex === 0) this.resultsViewport.scrollTop = 0;
        else row.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
    if (changed.has("open") || (this.open && (changed.has("options") || changed.has("items") ||
      changed.has("query") || changed.has("filter") || changed.has("createLabel")))) this.observeOptionText();
    this.reportQuery();
  }

  private syncScrollEdge(): void {
    const viewport = this.open && this.isConnected
      ? this.host.querySelector<HTMLElement>(".combobox__results, .combobox__listbox:not([data-creatable])")
      : null;
    if (viewport === this.resultsViewport) return;
    this.scrollEdge?.release();
    this.resultsViewport = viewport;
    this.scrollEdge = viewport ? installScrollEdge(viewport, { content: viewport }) : undefined;
  }

  private observeOptionText(): void {
    this.optionTextObserver?.disconnect();
    if (!this.open || typeof ResizeObserver === "undefined") return;
    this.optionTextObserver ??= new ResizeObserver(entries => {
      const labels = new Set(entries.map(entry => entry.target.closest<HTMLElement>(".combobox__option-text")));
      const measurements = [];
      for (const label of labels) {
        const full = label?.firstElementChild;
        if (label && full) measurements.push({ label, clipped: full.getBoundingClientRect().width > label.getBoundingClientRect().width });
      }
      for (const { label, clipped } of measurements) label.toggleAttribute("data-truncated", clipped);
    });
    for (const full of this.host.querySelectorAll(".combobox__option-full")) {
      // The available line follows the popup. The full label also resizes when a font loads.
      if (full.parentElement) this.optionTextObserver.observe(full.parentElement);
      this.optionTextObserver.observe(full);
    }
  }

  // combobox-query-change says what is typed now: after typing, after the
  // person clears the field, and after a choice empties it. One event per
  // render, and none while the text is what the last event said.
  private reportQuery(): void {
    const query = this.queryActive ? this.query : "";
    if (query === this.reportedQuery) return;
    this.reportedQuery = query;
    this.emit<ComboboxQueryChangeDetail>("combobox-query-change", { query });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.controlElement) this.connectPositioning();
    if (this.open && this.hasUpdated) {
      this.observeOptionText();
      this.syncScrollEdge();
    }
  }

  private connectPositioning(): void {
    if (this.releaseAnchorLayout) return;
    this.syncDismiss();
    this.syncPosition();
    this.window()?.addEventListener("resize", this.requestPositionSync);
    this.window()?.addEventListener("scroll", this.requestPositionSync, true);
    this.releaseAnchorLayout = observeAnchorLayout(this.host, this.requestPositionSync);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.releaseAnchorLayout?.();
    this.releaseAnchorLayout = undefined;
    this.optionTextObserver?.disconnect();
    this.syncScrollEdge();
    this.releaseDismiss();
    this.clearAnnounceTimer();
    const win = this.window();
    win?.removeEventListener("resize", this.requestPositionSync);
    win?.removeEventListener("scroll", this.requestPositionSync, true);
    if (this.positionFrame) win?.cancelAnimationFrame(this.positionFrame);
    this.positionFrame = 0;
  }

  // Stable ref callbacks: Lit calls them again only when the element changes
  // or the host disconnects and reconnects.
  private controlRef = (element?: Element): void => {
    this.controlElement = (element as HTMLDivElement | undefined) ?? null;
  };

  private inputRef = (element?: Element): void => {
    this.inputElement = (element as HTMLInputElement | undefined) ?? null;
  };

  onOpenChange(): void {
    this.syncDismiss();
    if (this.open) {
      this.syncPositionFromControl();
      this.requestPositionSync();
    } else {
      this.setPositionStyle({});
    }
  }

  onValueChange(): void {
    const normalized = this.normalizedValue(this.value);
    if (this.value && this.value !== normalized) {
      this.value = normalized;
      return;
    }
    if (!this.multiSelect) {
      this.query = "";
      this.queryActive = false;
    }
  }

  onDefaultValueChange(): void {
    if (this.value || !this.defaultValue) return;
    this.value = this.normalizedValue(this.defaultValue);
    this.query = "";
    this.queryActive = false;
  }

  onMultiSelectChange(): void {
    this.query = "";
    this.queryActive = false;
  }

  // The options were replaced (a search answered, the consumer set another
  // list). The highlight stays on its option when that option is still
  // offered; otherwise it starts over. Focus and the typed text are not
  // touched: the input is not part of what changed.
  onOptionsChange(): void {
    const items = this.popupItems();
    const kept = this.highlightedValue === null ? -1 : items.findIndex((item) => item.value === this.highlightedValue);
    if (kept >= 0) {
      this.highlightedIndex = kept;
      return;
    }
    this.highlightedIndex = this.open && this.autoHighlight && items[0] && items[0].value !== CREATE_OPTION ? 0 : -1;
    this.highlightModality = this.highlightedIndex >= 0 ? "input" : "none";
  }

  // Loading started or ended, or other options arrived: say so in the status.
  onResultsChange(): void {
    if (this.open) this.announceDebounced(this.filterCountMessage());
  }

  // Structured options once the consumer set them (null until then): an array
  // through the property or JSON text through the attribute.
  private structuredItems(): ComboboxItem[] | null {
    const source = this.options;
    const cached = this.parsedOptions;
    if (cached && cached.source === source) return cached.items;
    const list = this.optionList(source);
    const items = list ? this.itemsFrom(list) : null;
    this.parsedOptions = { source, items };
    return items;
  }

  private selectedItems(): ComboboxItem[] {
    const source = this.selectedOptions;
    const cached = this.parsedSelectedOptions;
    if (cached && cached.source === source) return cached.items;
    const items = this.itemsFrom(this.optionList(source) ?? []);
    this.parsedSelectedOptions = { source, items };
    return items;
  }

  private optionList(source: ComboboxOption[] | string | undefined): ComboboxOption[] | null {
    if (Array.isArray(source)) return source;
    if (typeof source !== "string" || !source.trim()) return null;
    try {
      const parsed = JSON.parse(source);
      return Array.isArray(parsed) ? (parsed as ComboboxOption[]) : null;
    } catch {
      return null;
    }
  }

  private itemsFrom(options: ComboboxOption[]): ComboboxItem[] {
    const items: ComboboxItem[] = [];
    const seen = new Set<string>();
    for (const option of options) {
      const label = String(option?.label ?? "").trim();
      const value = String(option?.value ?? this.normalizeId(label)).trim();
      if (!label || !value || seen.has(value)) continue;
      seen.add(value);
      items.push({ label, value });
    }
    return items;
  }

  // What the list offers: structured options when set, else the items text,
  // where each label names its own id.
  private offered(): ComboboxItem[] {
    return this.structuredItems() ?? this.labels().map((label) => ({ label, value: this.normalizeId(label) }));
  }

  // The label of a value: from the options on offer, else from the labels the
  // consumer supplied, else from a choice made here.
  private labelFor(value: string): string | undefined {
    return this.offered().find((item) => item.value === value)?.label
      ?? this.selectedItems().find((item) => item.value === value)?.label
      ?? this.chosenLabels.get(value);
  }

  private labels(): string[] {
    return this.items.split(",").map((item) => item.trim()).filter(Boolean);
  }

  private normalizeId(label: string): string {
    return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  }

  private selectedLabel(): string {
    const [value] = this.selectedValues();
    return (value ? this.labelFor(value) : undefined) ?? (this.allowCustomValue && !this.multiSelect ? value || "" : "");
  }

  private selectedValues(): string[] {
    return this.valuesFrom(this.value);
  }

  private selectedLabels(): string[] {
    return this.selectedValues().map((value) => this.labelFor(value) ?? value);
  }

  private normalizedValue(source: string): string {
    return this.valuesFrom(source).join(",");
  }

  private valuesFrom(source: string): string[] {
    return source.split(",").map((item) => this.normalizeValueToken(item)).filter(Boolean);
  }

  private normalizeValueToken(token: string): string {
    const trimmed = token.trim();
    if (!trimmed) return "";

    const structured = this.structuredItems();
    if (structured) {
      // Structured values are the consumer's ids (record ids, slugs with
      // capitals): a value on offer or supplied through selectedOptions stays
      // as written, a label on offer becomes its value, and an unknown token
      // is kept, since its option may load later.
      const known = structured.find((item) => item.value === trimmed) ?? this.selectedItems().find((item) => item.value === trimmed);
      if (known) return known.value;
      const named = structured.find((item) => item.label === trimmed || item.label.toLowerCase() === trimmed.toLowerCase());
      return named ? named.value : trimmed;
    }

    const match = this.labels().find((label) => label === trimmed || label.toLowerCase() === trimmed.toLowerCase() || this.normalizeId(label) === trimmed);
    return match ? this.normalizeId(match) : this.allowCustomValue && !this.multiSelect ? trimmed : this.normalizeId(trimmed);
  }

  private isSelected(item: ComboboxItem): boolean {
    return this.multiSelect ? this.selectedValues().includes(item.value) : this.selectedValues()[0] === item.value;
  }

  // filter=none shows the options as given: the consumer (a server search)
  // already narrowed them.
  private filteredItems(): ComboboxItem[] {
    const items = this.offered();
    const query = this.queryActive && this.filter !== "none" ? this.query.trim().toLowerCase() : "";
    if (!query) return items;
    return items.filter((item) => item.label.toLowerCase().includes(query));
  }

  private popupItems(records = this.filteredItems()): ComboboxPopupItem[] {
    const create = String(this.createLabel ?? "").trim();
    if (!create) return records;
    const query = this.queryActive ? this.query.trim() : "";
    const template = String(this.createQueryLabel ?? COMBOBOX_CREATE_QUERY_LABEL).trim();
    const label = query && template ? template.split("{query}").join(query) : create;
    return [...records, { label, value: CREATE_OPTION }];
  }

  private resolvedLoadingText(): string {
    return String(this.loadingText ?? "").trim() || COMBOBOX_LOADING_TEXT;
  }

  // Structured values may hold any characters, so their option ids go by
  // position; items keep the id made from their label.
  private optionId(item: ComboboxPopupItem, index: number): string {
    if (item.value === CREATE_OPTION) return `${this.instanceId}--create`;
    return this.structuredItems() ? `${this.instanceId}-option-${index}` : `${this.instanceId}-${item.value}`;
  }

  private inputValue(): string {
    if (this.multiSelect || this.queryActive) return this.query;
    return this.selectedLabel();
  }

  private resolvedEmptyText(): string {
    const custom = String(this.emptyText ?? "").trim();
    if (custom) return custom;
    return `No ${this.pluralizeEmptySubject(this.emptySubject())} found.`;
  }

  private emptySubject(): string {
    return String(this.label ?? "")
      .trim()
      .replace(/[.:]+$/g, "")
      .replace(/\s+/g, " ")
      .toLowerCase()
      .replace(/^(choose|select|pick|search|add)\s+/i, "")
      .replace(/^(a|an|the)\s+/i, "") || "items";
  }

  private pluralizeEmptySubject(subject: string): string {
    const words = subject.split(" ").filter(Boolean);
    const last = words.pop() ?? "item";
    const plural = last.endsWith("s")
      ? last
      : /[^aeiou]y$/.test(last)
        ? `${last.slice(0, -1)}ies`
        : /(s|x|z|ch|sh)$/.test(last)
          ? `${last}es`
          : `${last}s`;
    return [...words, plural].join(" ");
  }

  private setOpen(next: boolean): void {
    if (this.disabled) return;
    const wasOpen = this.open;
    if (next) this.syncPositionFromControl();
    this.open = next;
    const items = this.popupItems();
    const maxIndex = items.length - 1;
    if (!next || maxIndex < 0) {
      this.highlightedIndex = -1;
      this.highlightModality = "none";
    } else if (this.highlightedIndex > maxIndex) {
      this.highlightedIndex = maxIndex;
    } else if (this.highlightedIndex < 0 && this.autoHighlight && items[0].value !== CREATE_OPTION) {
      this.highlightedIndex = 0;
      this.highlightModality = "none";
    }
    if (next) this.requestPositionSync();
    if (wasOpen !== next) this.announce(next ? this.filterCountMessage() : "");
  }

  private clearAnnounceTimer(): void {
    const win = this.window();
    if (this.announceTimer && win) win.clearTimeout(this.announceTimer);
    this.announceTimer = 0;
  }

  private announce(message: string): void {
    this.clearAnnounceTimer();
    if (this.announcement !== message) this.announcement = message;
  }

  private announceDebounced(message: string, delay = 300): void {
    const win = this.window();
    if (!win) {
      this.announcement = message;
      return;
    }
    this.clearAnnounceTimer();
    this.announceTimer = win.setTimeout(() => {
      this.announceTimer = 0;
      if (this.announcement !== message) this.announcement = message;
    }, delay);
  }

  private filterCountMessage(): string {
    if (!this.open) return "";
    if (this.loading) return this.resolvedLoadingText();
    const labels = this.filteredItems();
    if (!labels.length) return this.resolvedEmptyText();
    return `${labels.length} ${labels.length === 1 ? "option" : "options"} available`;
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
    if (!this.open || !this.controlElement) {
      if (!isEmptyPositionStyle(this.positionStyle)) this.setPositionStyle({});
      return;
    }

    this.syncPositionFromControl();
  }

  private syncPositionFromControl(): void {
    const control = this.controlElement ?? this.host.querySelector<HTMLDivElement>(".combobox__control");
    if (!control) return;
    this.controlElement = control;

    const next = anchorPositionStyle(control, { placement: "bottom-start", matchWidth: true });

    if (!samePositionStyle(this.positionStyle, next)) this.setPositionStyle(next);
  }

  private setPositionStyle(next: OverlayPositionStyle): void {
    this.renderedPositionStyle = next;
    if (!samePositionStyle(this.positionStyle, next)) this.positionStyle = next;
  }

  private selectItem(item: ComboboxPopupItem): void {
    if (this.disabled) return;
    if (item.value === CREATE_OPTION) {
      const query = this.queryActive ? this.query : "";
      if (this.emit<ComboboxCreateDetail>("combobox-create", { query })) {
        this.query = "";
        this.queryActive = false;
        this.setOpen(false);
      }
      return;
    }
    const { label, value } = item;
    this.chosenLabels.set(value, label);
    if (this.multiSelect) {
      const values = this.selectedValues();
      const added = !values.includes(value);
      const nextValues = added ? [...values, value] : values.filter((item) => item !== value);
      this.value = nextValues.join(",");
      this.query = "";
      this.queryActive = false;
      if (this.inputElement) this.inputElement.value = "";
      this.setOpen(true);
      this.emitChange();
      this.focusInput();
      this.announce(`${label} ${added ? "added" : "removed"}`);
      return;
    }

    this.value = value;
    this.query = "";
    this.queryActive = false;
    this.setOpen(false);
    this.emitChange();
    this.focusInput();
    this.announce(`${label} selected`);
  }

  private emitChange(): void {
    const values = this.selectedValues();
    const labels = this.selectedLabels();
    this.emit<ComboboxChangeDetail>("combobox-change", {
      value: this.value,
      label: this.multiSelect ? labels.join(",") : this.selectedLabel(),
      values,
      labels,
    });
  }

  private moveHighlight(delta: number): void {
    const items = this.popupItems();
    if (!items.length) {
      this.highlightModality = "none";
      return;
    }
    if (this.highlightedIndex < 0) {
      this.highlightedIndex = delta < 0 ? items.length - 1 : 0;
      this.highlightModality = "keyboard";
      return;
    }
    this.highlightedIndex = (this.highlightedIndex + delta + items.length) % items.length;
    this.highlightModality = "keyboard";
  }

  private handleInput = (event: Event): void => {
    this.query = (event.target as HTMLInputElement).value;
    this.queryActive = true;
    this.highlightedIndex = this.autoHighlight && this.filteredItems().length ? 0 : -1;
    this.highlightModality = this.highlightedIndex >= 0 ? "input" : "none";
    this.setOpen(true);
    // With filter=none the options on screen answer the previous text; the
    // status waits for loading or for the options that answer this one.
    if (this.filter === "none" && !this.loading) this.clearAnnounceTimer();
    else this.announceDebounced(this.filterCountMessage());
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.isComposing) return;
    if (comboboxNavigationKeys.has(event.key)) this.setFocusModality("keyboard");
    const items = this.popupItems();
    if (event.key === "Escape") {
      // The key is the Combobox's only while it has something to dismiss: its
      // list, then its text. Otherwise it goes on to the layer that holds the
      // Combobox, so a Dialog or Drawer around it still closes on Escape.
      if (this.open) {
        event.preventDefault();
        this.setOpen(false);
      } else if (this.query || this.value) {
        event.preventDefault();
        this.clear();
      }
    } else if (event.key === "Tab") {
      this.setOpen(false);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (this.open) {
        this.moveHighlight(1);
      } else {
        this.highlightedIndex = 0;
        this.highlightModality = "keyboard";
        this.setOpen(true);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (this.open) {
        this.moveHighlight(-1);
      } else {
        this.highlightedIndex = Math.max(0, items.length - 1);
        this.highlightModality = "keyboard";
        this.setOpen(true);
      }
    } else if (event.key === "Home" && this.open) {
      event.preventDefault();
      this.highlightedIndex = items.length ? 0 : -1;
      this.highlightModality = items.length ? "keyboard" : "none";
    } else if (event.key === "End" && this.open) {
      event.preventDefault();
      this.highlightedIndex = items.length ? items.length - 1 : -1;
      this.highlightModality = items.length ? "keyboard" : "none";
    } else if (event.key === "Enter" && this.open && this.highlightedIndex >= 0 && items[this.highlightedIndex]) {
      event.preventDefault();
      this.selectItem(items[this.highlightedIndex]);
    } else if (event.key === "Enter" && this.allowCustomValue && !this.multiSelect && this.queryActive) {
      event.preventDefault();
      this.commitCustomValue();
    } else if ((event.key === "Backspace" || event.key === "Delete") && this.multiSelect && !this.query) {
      event.preventDefault();
      this.removeLastValue();
    }
  };

  private clear = (): void => {
    this.value = "";
    this.query = "";
    this.queryActive = false;
    this.highlightedIndex = -1;
    this.setOpen(false);
    this.emitChange();
    this.focusInput();
  };

  private focusInput(): void {
    const input = this.inputElement;
    if (!input) return;
    input.focus();
    const position = input.value.length;
    input.setSelectionRange(position, position);
  }

  private setFocusModality(modality: ComboboxFocusModality): void {
    if (this.focusModality !== modality) this.focusModality = modality;
    this.controlElement?.toggleAttribute("data-pointer-focus", modality === "pointer");
    this.controlElement?.toggleAttribute("data-keyboard-focus", modality === "keyboard");
  }

  private handlePointerDown = (): void => {
    this.setFocusModality("pointer");
  };

  private handleFocus = (): void => {
    this.setFocusModality(lastComboboxFocusModality);
  };

  private handleBlur = (event: FocusEvent): void => {
    this.setFocusModality("none");
    if (!event.relatedTarget || !this.host.contains(event.relatedTarget as Node)) this.commitCustomValue();
  };

  private commitCustomValue(): void {
    if (!this.allowCustomValue || this.multiSelect || !this.queryActive || this.disabled) return;
    this.value = this.normalizedValue(this.query.trim());
    this.query = "";
    this.queryActive = false;
    this.setOpen(false);
    this.emitChange();
  }

  private handleActionMouseDown = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private handleControlMouseDown = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? (event.target as Element) : null;
    if (target?.closest("input, button")) return;
    event.preventDefault();
  };

  private handleControlClick = (event: MouseEvent): void => {
    if (this.disabled) return;
    const target = event.target instanceof Element ? (event.target as Element) : null;
    if (target?.closest("button")) return;
    this.focusInput();
    this.setOpen(true);
  };

  private handleTriggerClick = (): void => {
    this.setOpen(!this.open);
    this.focusInput();
  };

  private removeLastValue(): void {
    const values = this.selectedValues();
    const value = values[values.length - 1];
    if (!value) return;
    this.removeSelectedValue(value);
  }

  private removeSelectedValue(value: string): void {
    const values = this.selectedValues();
    if (!values.includes(value)) return;
    const label = this.labelFor(value) ?? value;
    this.value = values.filter((item) => item !== value).join(",");
    this.query = "";
    this.queryActive = false;
    this.emitChange();
    this.announce(`${label} removed`);
  }

  private removeValue(value: string, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.disabled) return;
    this.removeSelectedValue(value);
    this.focusInput();
  };

  private renderOption(item: ComboboxPopupItem, index: number) {
    const create = item.value === CREATE_OPTION;
    const selected = item.value !== CREATE_OPTION && this.isSelected(item);
    const [start, end] = optionLabelEnds(item.label);
    return html`<div class="combobox__option" role="option" id=${this.optionId(item, index)}
      aria-label=${item.label} title=${item.label}
      aria-selected=${String(selected)} data-selected=${ifDefined(selected ? "" : undefined)}
      data-highlighted=${ifDefined(this.highlightedIndex === index ? "" : undefined)}
      @mouseenter=${() => { this.highlightedIndex = index; this.highlightModality = "pointer"; }}
      @mousedown=${(event: MouseEvent) => event.preventDefault()} @click=${() => this.selectItem(item)}>
      ${create ? html`<span class="icon" aria-hidden="true">add</span>` : nothing}
      <span class="combobox__option-text" aria-hidden="true"><span class="combobox__option-full">${item.label}</span><span class="combobox__option-short"><span class="combobox__option-start">${start}</span><span>${/^\s/u.test(end) ? " …" : "…"}</span><span class="combobox__option-end"><span>${end}</span></span></span></span>
      ${selected ? html`<span class="icon combobox__option-indicator" aria-hidden="true">check</span>` : nothing}
    </div>`;
  }

  render() {
    // A blank or omitted selection shows the recipe defaults.
    const slots = resolveContentSlots(this.slots, COMBOBOX_CONTENT_SLOTS) ?? [...COMBOBOX_CONTENT_SLOTS.defaults];
    const records = this.filteredItems();
    const items = this.popupItems(records);
    const create = items[records.length];
    const options = records.map((item, index) => this.renderOption(item, index));
    const emptyText = this.resolvedEmptyText();
    const activeItem = items[this.highlightedIndex];
    const activeId = activeItem ? this.optionId(activeItem, this.highlightedIndex) : undefined;
    const selectedValues = this.selectedValues();
    const selectedLabels = this.selectedLabels();
    const hasSelection = this.multiSelect ? selectedValues.length > 0 : Boolean(this.value);
    const showClear = slots.includes("clear-action") && hasSelection && !this.multiSelect;
    const showTrigger = !this.multiSelect && !showClear;
    const icon = slots.includes("start-icon") ? String(this.icon ?? "").trim() : "";
    const description = contentText(this.description);
    const descriptionId = `${this.instanceId}-description`;
    this.renderedReferences = { "aria-describedby": [description && descriptionId] };
    const containerStyle: { "data-container-surface": string; "data-surface"?: string } = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface);

    const addon = icon
      ? html`<span class="combobox__control-addon" aria-hidden="true"><span class="icon">${icon}</span></span>`
      : nothing;
    const chips = this.multiSelect && selectedLabels.length
      ? html`<span class="combobox__value">${selectedLabels.map((label, index) => {
          const value = selectedValues[index];
          return html`<span class="combobox__chip">${label}<button class="combobox__chip-remove" type="button" aria-label=${`Remove ${label}`} tabindex="-1" ?disabled=${this.disabled} @mousedown=${this.handleActionMouseDown} @click=${(event: MouseEvent) => this.removeValue(value, event)}><span class="icon" aria-hidden="true">close</span></button></span>`;
        })}</span>`
      : nothing;
    // `.value` is a property binding, so typing is never clobbered.
    const input = html`<input class=${this.multiSelect ? "combobox__input combobox__chips-input" : "combobox__input"} id=${`${this.instanceId}-input`} role="combobox" autocomplete="off" aria-autocomplete="list" aria-labelledby=${`${this.instanceId}-label`} aria-haspopup="listbox" data-1p-ignore="" data-op-ignore="" aria-expanded=${String(this.open)} aria-controls=${ifDefined(this.open ? `${this.instanceId}-listbox` : undefined)} aria-activedescendant=${ifDefined(this.open && activeId ? activeId : undefined)} aria-invalid=${ifDefined(this.invalid ? "true" : undefined)} ?disabled=${this.disabled} placeholder=${ifDefined(this.multiSelect ? undefined : this.placeholder)} .value=${this.inputValue()} ${ref(this.inputRef)} @input=${this.handleInput} @click=${() => this.setOpen(true)} @keydown=${this.handleKeyDown} @focus=${this.handleFocus} @blur=${this.handleBlur}>`;
    const clearButton = showClear
      ? html`<button class="combobox__button combobox__clear" type="button" aria-label="Clear selection" tabindex="-1" ?disabled=${this.disabled} @mousedown=${this.handleActionMouseDown} @click=${this.clear}><span class="icon" aria-hidden="true">close</span></button>`
      : nothing;
    const triggerButton = showTrigger
      ? html`<button class="combobox__button combobox__trigger" type="button" aria-label=${this.open ? "Close options" : "Open options"} tabindex="-1" ?disabled=${this.disabled} data-popup-open=${ifDefined(this.open ? "" : undefined)} @mousedown=${this.handleActionMouseDown} @click=${this.handleTriggerClick}><span class="icon" aria-hidden="true">chevron_right</span></button>`
      : nothing;
    const actions = showClear || showTrigger
      ? html`<span class="combobox__actions">${clearButton}${triggerButton}</span>`
      : nothing;

    const control = html`<div class="combobox__control" data-chips=${ifDefined(this.multiSelect ? "" : undefined)} data-invalid=${ifDefined(this.invalid ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-pointer-focus=${ifDefined(this.focusModality === "pointer" ? "" : undefined)} data-keyboard-focus=${ifDefined(this.focusModality === "keyboard" ? "" : undefined)} ${ref(this.controlRef)} @mousedown=${this.handleControlMouseDown} @click=${this.handleControlClick}>${addon}${chips}${input}${actions}</div>`;

    // While loading, the Spinner row stands in for the empty text and sits
    // under results that are still on screen. It is presentation: the listbox
    // carries aria-busy and the status region says the loading text.
    const empty = records.length || this.loading ? nothing : html`<div class="combobox__empty">${emptyText}</div>`;
    const loading = this.loading
      ? html`<div class="combobox__loading" aria-hidden="true"><n-spinner size=${this.size === "14" || this.size === "18" ? this.size : "16"}></n-spinner><span class="combobox__loading-text">${this.resolvedLoadingText()}</span></div>`
      : nothing;
    const contents = create
      ? html`<div class="combobox__results" role="presentation">${options}${empty}${loading}</div>${this.renderOption(create, records.length)}`
      : options;
    const positioner = html`<div class="combobox__positioner" data-open=${ifDefined(this.open ? "" : undefined)} style=${isEmptyPositionStyle(this.renderedPositionStyle) ? nothing : styleMap(this.renderedPositionStyle)}><div class="combobox__popup" data-container-surface=${containerStyle["data-container-surface"]} data-surface=${ifDefined(containerStyle["data-surface"])} data-open=${ifDefined(this.open ? "" : undefined)} data-empty=${ifDefined(items.length ? undefined : "")} data-loading=${ifDefined(this.loading ? "" : undefined)} data-side="bottom" data-align="start"><div class="combobox__listbox" role="listbox" id=${`${this.instanceId}-listbox`} aria-labelledby=${`${this.instanceId}-label`} aria-multiselectable=${ifDefined(this.multiSelect ? "true" : undefined)} aria-busy=${ifDefined(this.loading ? "true" : undefined)} ?data-creatable=${Boolean(create)}>${contents}</div>${create ? nothing : empty}${create ? nothing : loading}</div></div>`;

    // Help sits between the label and the control, like every Field-family control.
    const help = description ? html`<p class="combobox__description" id=${descriptionId}>${description}</p>` : nothing;

    // An omitted size writes no marker: the combobox reads --size-context, else 16.
    const size = this.size == null ? undefined : this.size === "14" || this.size === "18" ? this.size : "16";
    return html`<div class="combobox" data-size=${ifDefined(size)} data-slots=${slots.join(" ")} data-open=${ifDefined(this.open ? "" : undefined)} data-keyboard-highlight=${ifDefined(this.highlightModality === "keyboard" ? "" : undefined)} data-multi-select=${ifDefined(this.multiSelect ? "" : undefined)} data-invalid=${ifDefined(this.invalid ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} @pointerdown=${this.handlePointerDown}><label class=${`combobox-label${slots.includes("label") ? "" : " combobox-label--visually-hidden"}`} id=${`${this.instanceId}-label`} for=${`${this.instanceId}-input`}>${this.label}</label>${help}${control}<div class="combobox__status" role="status" aria-live="polite" aria-atomic="true">${this.announcement}</div>${positioner}</div>`;
  }
}
