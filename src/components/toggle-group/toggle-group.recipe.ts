import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { installScrollEdge, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";

import { ToggleSurface, ToggleShape } from "../toggle/toggle.recipe";

const TOGGLE_GROUP_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "start-number", "end-number", "start-tag", "end-tag"],
  defaults: ["label"],
  exclusive: [["start-icon", "start-number", "start-tag"], ["end-icon", "end-number", "end-tag"]],
  singleWhenLabelHidden: true,
} as const;

const TOGGLE_GROUP_MARK_KINDS = ["icon", "number", "tag"] as const;
type ToggleGroupMarkKind = (typeof TOGGLE_GROUP_MARK_KINDS)[number];

const TOGGLE_GROUP_SELECTION_MODES = ["single", "multiple"] as const;
const TOGGLE_GROUP_SIZES = ["14", "16", "18"] as const;
const TOGGLE_GROUP_SHAPES = ["rectangle", "round"] as const;
const TOGGLE_GROUP_LAYOUTS = ["standalone", "grouped"] as const;
const TOGGLE_GROUP_ORIENTATIONS = ["horizontal", "vertical"] as const;
const TOGGLE_GROUP_SELECTION_INDICATORS = ["block", "line"] as const;
const TOGGLE_GROUP_OVERFLOWS = ["separate", "joined", "scroll"] as const;
// The cell attributes a wrapped rail's runtime writes: where each cell sits in
// its rows, so a joined rail draws every line once and rounds only its outer
// corners. A rail on one line carries none.
const TOGGLE_GROUP_ROW_MARKERS = ["data-row-start", "data-row-end", "data-first-row", "data-last-row", "data-notch"] as const;

type ToggleGroupSelectionMode = (typeof TOGGLE_GROUP_SELECTION_MODES)[number];
type ToggleGroupSize = (typeof TOGGLE_GROUP_SIZES)[number];
export type ToggleGroupShape = ToggleShape;
export type ToggleGroupLayout = (typeof TOGGLE_GROUP_LAYOUTS)[number];
export type ToggleGroupOrientation = (typeof TOGGLE_GROUP_ORIENTATIONS)[number];
export type ToggleGroupSelectionIndicator = (typeof TOGGLE_GROUP_SELECTION_INDICATORS)[number];
export type ToggleGroupOverflow = (typeof TOGGLE_GROUP_OVERFLOWS)[number];

type ToggleGroupItem = {
  label: string;
  value: string;
  icon?: string;
  iconFill?: boolean;
  tooltip?: string;
  disabled?: boolean;
};

// Structured item input for framework consumers (React passes an array; HTML
// can pass a JSON string). Preferred over the `items` string, which breaks on
// labels/values containing ":" or "|".
export type ToggleGroupOption = {
  label: string;
  value?: string;
  icon?: string;
  iconFill?: boolean;
  tooltip?: string;
  disabled?: boolean;
};

export type ToggleGroupChangeDetail = {
  value: string;
  values: string[];
};

const TOGGLE_GROUP_DEFAULT_ITEMS = "Bold:bold|Italic:italic|Underline:underline";

// Seven days in a 280px Resize Frame: wider than the line, so each overflow
// mode shows its answer; drag the frame's corner wider and the one line comes back.
const TOGGLE_GROUP_OVERFLOW_ITEMS = "Mon:mon|Tue:tue|Wed:wed|Thu:thu|Fri:fri|Sat:sat|Sun:sun";
const TOGGLE_GROUP_OVERFLOW_SCROLL = '<n-resize-frame width="280" min-width="120" padding="8"><n-toggle-group layout="grouped" selection-mode="multiple" overflow="scroll" value="mon,wed,fri" items="' + TOGGLE_GROUP_OVERFLOW_ITEMS + '" label="Repeat on"></n-toggle-group></n-resize-frame>';
const TOGGLE_GROUP_OVERFLOW_JOINED = '<n-resize-frame width="280" min-width="120" padding="8"><n-toggle-group layout="grouped" selection-mode="multiple" overflow="joined" value="mon,wed,fri" items="' + TOGGLE_GROUP_OVERFLOW_ITEMS + '" label="Repeat on"></n-toggle-group></n-resize-frame>';
const TOGGLE_GROUP_OVERFLOW_SEPARATE = '<n-resize-frame width="280" min-width="120" padding="8"><n-toggle-group layout="grouped" selection-mode="multiple" value="mon,wed,fri" items="' + TOGGLE_GROUP_OVERFLOW_ITEMS + '" label="Repeat on"></n-toggle-group></n-resize-frame>';

const toggleGroupRecipe = defineRecipe({
  name: "Toggle Group",
  slug: "toggle-group",
  reconciliation: {
    signals: ["toggle-group", "segmented-control", "segmented", "button-toggle-group"],
  },
  tag: "n-toggle-group",
  description: "Grouped toggle buttons for single or multiple pressed values.",
  version: "2.0.0",
  source: "src/components/toggle-group/toggle-group.recipe.ts",
  summary:
    "Coordinates single or multiple pressed states across Toggle items.",
  catalog: {
    page: "companion",
    targetSlug: "toggle",
    mode: "group",
    anchor: "toggle-group",
  },
  props: [
    { name: "slots", type: "string", default: "", description: "Space-separated visible content for every Toggle item. Uses Toggle's label, start-icon, end-icon, start-number, end-number, start-tag, and end-tag vocabulary. Omitted or blank shows labels only. The group label remains its accessible name." },
    { name: "selectionMode", type: ["single", "multiple"], default: "single", description: "Selection mode." },
    { name: "selectionIndicator", type: ["block", "line"], default: "block", description: "Persistent selection indicator. block paints the selected surface; line paints a text-width keyline. A single marker moves only when selection changes; hover and focus never move it off the selected item." },
    { name: "value", type: "string", default: "bold", description: "Current value or comma-separated values." },
    { name: "defaultValue", type: "string", default: "", description: "Canonical value or label, or comma-separated values. Matching items carry data-default; a blank value starts here." },
    { name: "items", type: "string", default: "Bold:bold|Italic:italic|Underline:underline", description: "Pipe-separated label:value, label:value:icon, or label:value:icon:fill items. An item icon shows when slots includes start-icon. Simple HTML fallback; breaks on labels/values containing ':' or '|' — use options for those." },
    { name: "options", type: "Array<{ label: string; value?: string; icon?: string; iconFill?: boolean; tooltip?: string; disabled?: boolean }>", default: [], description: "Structured items for framework consumers — React passes an array, HTML can pass a JSON string. When non-empty it takes precedence over items. value defaults to label; icon/iconFill set the per-item leading icon, shown when slots includes start-icon; disabled disables that single button." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Item size. Mirrors the Toggle size axis: an explicit size is copied onto each item, an omitted one leaves the items to read the nearest size context, else 16." },
    { name: "shape", type: ["rectangle", "round"], default: "rectangle", description: "Shape of each grouped Toggle item." },
    { name: "layout", type: ["standalone", "grouped"], default: "standalone", description: "Peer layout. standalone keeps items visually separated; grouped joins them inside one shared rail." },
    { name: "orientation", type: ["horizontal", "vertical"], default: "horizontal", description: "Group orientation." },
    { name: "overflow", type: ["separate", "joined", "scroll"], default: "separate", description: "What a horizontal group does while its one line is wider than the line it stands on. separate wraps it onto equal columns with the standalone gap across and down: a grouped rail's cells each take their own outline and corners. joined wraps it onto equal columns whose rows touch: a grouped rail draws every line once and rounds only the outer corners. scroll keeps the one line and scrolls it sideways, with a fade at the edge that has more. A group that fits keeps its one line in every mode, and a vertical group never overflows. The group never becomes a Select: a Pattern or product that wants one on a narrow line keeps the rail on one line (scroll) and swaps it there, as Filter does." },
    { name: "disabled", type: "boolean", default: false, description: "Disables all items." },
    { name: "label", type: "string", default: "Toggle group", description: "Accessible label, rendered as aria-label. Leave it blank inside a Field: the Field label then names the group through aria-labelledby." },
    { name: "surface", type: ["outlined", "filled"], default: "outlined", description: "Surface treatment for all items." },
    { name: "startIcon", type: "string", default: "", description: "Leading Material Symbols ligature for items without their own icon, shown when slots includes start-icon." },
    { name: "startNumber", type: "string", default: "", description: "Leading compact count for all items, shown when slots includes start-number." },
    { name: "startTag", type: "string", default: "", description: "Leading passive tag text for all items, shown when slots includes start-tag." },
    { name: "endIcon", type: "string", default: "", description: "Trailing Material Symbols ligature for all items, shown when slots includes end-icon." },
    { name: "endNumber", type: "string", default: "", description: "Trailing compact count for all items, shown when slots includes end-number." },
    { name: "endTag", type: "string", default: "", description: "Trailing passive tag text for all items, shown when slots includes end-tag." },
  ],
  contentSlots: TOGGLE_GROUP_CONTENT_SLOTS,
  variants: {
    selectionMode: ["single", "multiple"],
    selectionIndicator: ["block", "line"],
    size: ["14", "16", "18"],
    shape: ["rectangle", "round"],
    layout: ["standalone", "grouped"],
    orientation: ["horizontal", "vertical"],
    overflow: ["separate", "joined", "scroll"],
    surface: ["outlined", "filled"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "toggleForward",
    relations: {
      rectangleRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Default rectangular corners follow size; explicit radius, round shapes, and joined interior corners retain their own geometry.",
      },
      toggleForward: {
        kind: "component-size",
        resolution: "inherit",
        family: "toggle.size",
        progression: "strict",
        values: {
          "14": "14",
          "16": "16",
          "18": "18",
        },
        note: "The items are the group's own .toggle buttons: an explicit group size is copied onto each item, an omitted one writes none and each item reads the group's context.",
      },
    },
    invariants: {
      standaloneGap: "--spacing-4",
      groupedGap: "--spacing-0",
      childOwnership: "Toggle owns item typography, frame, padding, border, and focus geometry.",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the toggle group: rail and marker radius and every item's Toggle size",
      markers: ['.toggle-group[data-size="{size}"]'],
    },
  },
  defaults: {
    slots: "",
    selectionMode: "single",
    selectionIndicator: "block",
    value: "bold",
    defaultValue: "",
    items: "Bold:bold|Italic:italic|Underline:underline",
    size: "16",
    shape: "rectangle",
    layout: "standalone",
    orientation: "horizontal",
    overflow: "separate",
    disabled: "false",
    label: "Toggle group",
    surface: "outlined",
    startIcon: "",
    startNumber: "",
    startTag: "",
    endIcon: "",
    endNumber: "",
    endTag: "",
  },
  slots: [],
  tokens: {},
  states: ["default", "hover", "focus-visible", "active", "pressed", "disabled"],
  capabilities: {
    surface: {
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        states: ["pressed", "hover", "active", "disabled"],
        selection: "aria-pressed=true or data-pressed owns a persistent block or line marker; hover and focus do not move the selection marker.",
      },
    },
    interaction: {
      nativeControl: "button",
      roles: ["group"],
      keyboard: ["Enter", "Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
      event: "toggle-group-change",
      scrollEdge: { runtime: "interaction/scroll-edge", enabledBy: "overflow=scroll while the one line is wider than its line: the rail scrolls and fades the edge that has more" },
      stateSync: ["aria-pressed", "data-pressed", "data-size", "data-shape", "data-layout", "data-selection-mode", "data-selection-indicator", "data-orientation", "data-overflow", "data-overflowing", "data-scroll-edge-left", "data-scroll-edge-right", ...TOGGLE_GROUP_ROW_MARKERS],
    },
  },
  packageTypes: ["ToggleGroupOrientation", "ToggleGroupShape", "ToggleGroupLayout", "ToggleGroupSelectionIndicator", "ToggleGroupOverflow", "ToggleGroupChangeDetail", "ToggleGroupOption"],
  accessibility: {
    ariaRequirements: [
      "Root uses role='group' with an accessible label: its own aria-label, or the Field label through aria-labelledby when label is blank.",
      "Each item is a native button with aria-pressed.",
      "Icon-only items keep their option label as aria-label.",
      "Disabled groups disable every native button.",
      "Arrow keys move focus between items without changing pressed state.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "item.Enter": "Toggle pressed state.",
      "item.Space": "Toggle pressed state.",
      "item.ArrowRight": "Move focus to next item.",
      "item.ArrowLeft": "Move focus to previous item.",
    },
  },
  semantics: {
    root: { element: "div", class: "toggle-group", requiredAttributes: ["role='group'", "data-selection-mode", "data-selection-indicator", "data-size", "data-shape", "data-layout", "data-orientation", "data-overflow"] },
    item: { element: "button", class: "toggle toggle--outlined toggle-group__item", requiredAttributes: ["type='button'", "aria-pressed", "data-size"] },
  },
  constraints: [
    "Options can provide tooltip text for a hint on hover or keyboard focus. Every icon-only Toggle still has an accessible name from its label.",
    "slots selects each item's visible composition while preserving options, values, pressed state, and the group accessible label; blank or omitted slots shows labels only. Per-item icons supply start-icon before the shared startIcon payload. Each edge accepts one mark; hiding label permits one mark and retains the option label as the button's accessible name. A missing selected payload restores that item's visible label.",
    "Use Toggle Group for compact formatting/tool mode choices. Use Checkbox Group when the choices are form data.",
    "Pressed state uses aria-pressed plus data-pressed presence attributes.",
    "Shape applies to every grouped Toggle item.",
    "layout=standalone keeps the existing separated peer treatment; layout=grouped places the same Toggle items inside one shared semantic-token rail without changing their selection behavior. The grouped items draw the rail's outer edge and dividers once, so the rail keeps the standalone Toggle height and each block fill stops at its cell's lines; a disabled pressed block item adds an inner keyline.",
    "Block selection uses Surface State selected fill: background-dim2 in both themes. Standalone single selection moves one borderless marker only when the value changes; grouped and multiple selection retain per-item fills. Tabs shares this presentation while retaining its own navigation semantics.",
    "selectionIndicator=line keeps a text-width keyline on each selected item. Single selection moves the marker only on value changes; browsers without CSS anchors retain a per-item line. Hover, active and keyboard focus stay independent of selection.",
    "Disabled items preserve their pressed value. A block retains a selected keyline and a line retains its muted marker, while disabled Surface State paint suppresses interaction feedback.",
    "overflow answers a horizontal line narrower than the group, and only the element can: it measures the group on its one line after every render and whenever the host, its parent or the rail resizes, then stamps data-overflowing on the rail while the line is too narrow. The host stops at 100% of its line and may be narrower than its choices in a grid track; in a flex row it keeps its width (flex-shrink 0) until the row itself is narrower, so a Pattern that answers its own line (Filter's fold, Toolbar's More) still measures the whole group. separate (the default) and joined fill the line with equal columns as wide as the widest cell: separate puts the standalone gap across and down, joined meets the rows with no gap (a short last row leaves a notch, and the cell above it closes that corner). scroll keeps the one line, scrolls it with Scroll Edge fades, and draws a focused cell's ring inside its edge so the scrollport does not clip it. Class markup without n-toggle-group keeps one line.",
    "A Toggle Group never turns into a Select itself, and Configuration keeps every choice of two to six values a Toggle Group at any width, wrapped onto joined rows (overflow=joined) where its Field is narrow. A Pattern or product that prefers a Select on a narrow line sets overflow=scroll, so the rail keeps one line, measures that line from the rail's scrollWidth and swaps the host there, as Filter does past its line. joined suits a single choice; in a multiple choice, selected cells in touching rows merge into one fill. scroll suits a strip a person browses.",
    "Components reference semantic tokens only — never primitives.",
  ],
  events: [
    { name: "toggle-group-change", detail: "{ value: string; values: string[] }", description: "Fires when the toggle-group selection changes." },
  ],
  examples: [
    {
      id: "single",
      title: "Single",
      group: "Toggle Group",
      props: { selectionMode: "single", value: "bold" },
      html: "<div class=\"toggle-group\" role=\"group\" aria-label=\"Toggle group\" data-selection-mode=\"single\" data-selection-indicator=\"block\" data-size=\"16\" data-layout=\"standalone\" data-orientation=\"horizontal\"><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Bold</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Italic</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Underline</span></button></div>",
      webComponentHtml: "<n-toggle-group selection-mode=\"single\" value=\"bold\"></n-toggle-group>",
    },
    {
      id: "grouped-layout",
      title: "Grouped rail",
      previewLabel: "layout=grouped",
      group: "Layout",
      props: { layout: "grouped", surface: "filled", size: "14", value: "16", items: "14:14|16:16|18:18", label: "Size" },
      html: "<div class=\"toggle-group\" role=\"group\" aria-label=\"Size\" data-selection-mode=\"single\" data-selection-indicator=\"block\" data-size=\"14\" data-layout=\"grouped\" data-orientation=\"horizontal\"><button class=\"toggle toggle--filled toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"14\"><span class=\"toggle__label toggle-group__item-label\">14</span></button><button class=\"toggle toggle--filled toggle-group__item\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"14\"><span class=\"toggle__label toggle-group__item-label\">16</span></button><button class=\"toggle toggle--filled toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"14\"><span class=\"toggle__label toggle-group__item-label\">18</span></button></div>",
      webComponentHtml: "<n-toggle-group layout=\"grouped\" surface=\"filled\" size=\"14\" value=\"16\" items=\"14:14|16:16|18:18\" label=\"Size\"></n-toggle-group>",
    },
    {
      id: "indicator-line",
      title: "Line",
      previewLabel: "selectionIndicator=line",
      group: "Indicator",
      props: { selectionMode: "single", selectionIndicator: "line", value: "bold" },
      html: "<div class=\"toggle-group\" role=\"group\" aria-label=\"Toggle group\" data-selection-mode=\"single\" data-selection-indicator=\"line\" data-size=\"16\" data-layout=\"standalone\" data-orientation=\"horizontal\"><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Bold</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Italic</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Underline</span></button></div>",
      webComponentHtml: "<n-toggle-group selection-indicator=\"line\" value=\"bold\"></n-toggle-group>",
    },
    {
      id: "multiple",
      title: "Multiple",
      previewLabel: "selectionMode=multiple",
      group: "Toggle Group",
      props: { selectionMode: "multiple", value: "bold,underline" },
      html: "<div class=\"toggle-group\" role=\"group\" aria-label=\"Toggle group\" data-selection-mode=\"multiple\" data-selection-indicator=\"block\" data-size=\"16\" data-layout=\"standalone\" data-orientation=\"horizontal\"><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Bold</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Italic</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Underline</span></button></div>",
      webComponentHtml: "<n-toggle-group selection-mode=\"multiple\" value=\"bold,underline\"></n-toggle-group>",
    },
    {
      id: "size-14",
      title: "Size 14",
      previewLabel: "size=14",
      group: "Size",
      props: { size: "14", value: "center", items: "Left:left|Center:center|Right:right" },
      html: "<div class=\"toggle-group\" role=\"group\" aria-label=\"Text alignment\" data-selection-mode=\"single\" data-selection-indicator=\"block\" data-size=\"14\" data-layout=\"standalone\" data-orientation=\"horizontal\"><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"14\"><span class=\"toggle__label toggle-group__item-label\">Left</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"14\"><span class=\"toggle__label toggle-group__item-label\">Center</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"14\"><span class=\"toggle__label toggle-group__item-label\">Right</span></button></div>",
      webComponentHtml: "<n-toggle-group size=\"14\" value=\"center\" items=\"Left:left|Center:center|Right:right\" label=\"Text alignment\"></n-toggle-group>",
    },
    {
      id: "horizontal",
      title: "Horizontal",
      previewLabel: "*orientation=horizontal",
      group: "Orientation",
      props: { orientation: "horizontal", value: "preview", items: "Preview:preview|Code:code|Docs:docs" },
      html: "<div class=\"toggle-group\" role=\"group\" aria-label=\"View mode\" data-selection-mode=\"single\" data-selection-indicator=\"block\" data-size=\"16\" data-layout=\"standalone\" data-orientation=\"horizontal\"><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Preview</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Code</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Docs</span></button></div>",
      webComponentHtml: "<n-toggle-group orientation=\"horizontal\" value=\"preview\" items=\"Preview:preview|Code:code|Docs:docs\" label=\"View mode\"></n-toggle-group>",
    },
    {
      id: "vertical",
      title: "Vertical",
      previewLabel: "orientation=vertical",
      group: "Orientation",
      props: { orientation: "vertical", value: "preview", items: "Preview:preview|Code:code|Docs:docs" },
      html: "<div class=\"toggle-group\" role=\"group\" aria-label=\"View mode\" data-selection-mode=\"single\" data-selection-indicator=\"block\" data-size=\"16\" data-layout=\"standalone\" data-orientation=\"vertical\"><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Preview</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Code</span></button><button class=\"toggle toggle--outlined toggle-group__item\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label toggle-group__item-label\">Docs</span></button></div>",
      webComponentHtml: "<n-toggle-group orientation=\"vertical\" value=\"preview\" items=\"Preview:preview|Code:code|Docs:docs\" label=\"View mode\"></n-toggle-group>",
    },
    {
      id: "round-icon-only",
      title: "Round / Icon only",
      previewLabel: "shape=round slots=start-icon",
      group: "Composition",
      props: {
        shape: "round",
        slots: "start-icon",
        value: "dark",
        items: "Dark:dark:dark_mode|Light:light:light_mode",
        label: "Theme",
      },
      html: "<div class=\"toggle-group\" role=\"group\" aria-label=\"Theme\" data-selection-mode=\"single\" data-selection-indicator=\"block\" data-size=\"16\" data-shape=\"round\" data-layout=\"standalone\" data-orientation=\"horizontal\" data-slots=\"start-icon\"><button class=\"toggle toggle--outlined toggle--round toggle--icon-only toggle-group__item\" type=\"button\" aria-pressed=\"true\" aria-label=\"Dark\" data-pressed data-size=\"16\" data-start-mark=\"icon\"><span class=\"toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon icon--symbol\" aria-hidden=\"true\">dark_mode</span></button><button class=\"toggle toggle--outlined toggle--round toggle--icon-only toggle-group__item\" type=\"button\" aria-pressed=\"false\" aria-label=\"Light\" data-size=\"16\" data-start-mark=\"icon\"><span class=\"toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon icon--symbol\" aria-hidden=\"true\">light_mode</span></button></div>",
      webComponentHtml: "<n-toggle-group shape=\"round\" slots=\"start-icon\" value=\"dark\" items=\"Dark:dark:dark_mode|Light:light:light_mode\" label=\"Theme\"></n-toggle-group>",
    },
    {
      id: "slots-icon-number",
      title: "Item icons and counts",
      previewLabel: "label start-icon end-number",
      previewCustomElement: true,
      group: "Slots",
      props: { slots: "label start-icon end-number" },
      html: "<n-toggle-group slots=\"label start-icon end-number\" label=\"View\" value=\"grid\" items=\"Grid:grid:grid_view|List:list:view_list\" end-number=\"3\"></n-toggle-group>",
      webComponentHtml: "<n-toggle-group slots=\"label start-icon end-number\" label=\"View\" value=\"grid\" items=\"Grid:grid:grid_view|List:list:view_list\" end-number=\"3\"></n-toggle-group>",
    },
    {
      id: "overflow-separate",
      title: "Separate",
      previewLabel: "*overflow=separate",
      previewCustomElement: true,
      group: "Overflow",
      props: { layout: "grouped", selectionMode: "multiple", value: "mon,wed,fri", items: TOGGLE_GROUP_OVERFLOW_ITEMS, label: "Repeat on" },
      html: TOGGLE_GROUP_OVERFLOW_SEPARATE,
      webComponentHtml: TOGGLE_GROUP_OVERFLOW_SEPARATE,
    },
    {
      id: "overflow-joined",
      title: "Joined",
      previewLabel: "overflow=joined",
      previewCustomElement: true,
      group: "Overflow",
      props: { layout: "grouped", selectionMode: "multiple", overflow: "joined", value: "mon,wed,fri", items: TOGGLE_GROUP_OVERFLOW_ITEMS, label: "Repeat on" },
      html: TOGGLE_GROUP_OVERFLOW_JOINED,
      webComponentHtml: TOGGLE_GROUP_OVERFLOW_JOINED,
    },
    {
      id: "overflow-scroll",
      title: "Scroll",
      previewLabel: "overflow=scroll",
      previewCustomElement: true,
      group: "Overflow",
      props: { layout: "grouped", selectionMode: "multiple", overflow: "scroll", value: "mon,wed,fri", items: TOGGLE_GROUP_OVERFLOW_ITEMS, label: "Repeat on" },
      html: TOGGLE_GROUP_OVERFLOW_SCROLL,
      webComponentHtml: TOGGLE_GROUP_OVERFLOW_SCROLL,
    },
  ],
});

function splitToggleGroupValues(value: string): string[] {
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export class NToggleGroup extends NanaosElement {
  static readonly tag = "n-toggle-group";

  @property({ reflect: true }) slots?: string;
  @property({ attribute: "selection-mode", reflect: true }) selectionMode: ToggleGroupSelectionMode = "single";
  @property({ attribute: "selection-indicator", reflect: true }) selectionIndicator: ToggleGroupSelectionIndicator = "block";
  @property() value = "bold";
  @property({ attribute: "default-value" }) defaultValue = "";
  @property() items = TOGGLE_GROUP_DEFAULT_ITEMS;
  @property() options: ToggleGroupOption[] | string = [];
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: ToggleGroupSize;
  @property({ reflect: true }) shape: ToggleGroupShape = "rectangle";
  @property({ reflect: true }) layout: ToggleGroupLayout = "standalone";
  @property({ reflect: true }) orientation: ToggleGroupOrientation = "horizontal";
  @property({ reflect: true }) overflow: ToggleGroupOverflow = "separate";
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property() label = "Toggle group";
  @property({ reflect: true }) surface: ToggleSurface = "outlined";
  @property() startIcon = "";
  @property() startNumber = "";
  @property() startTag = "";
  @property() endIcon = "";
  @property() endNumber = "";
  @property() endTag = "";

  private buttons: HTMLButtonElement[] = [];
  private fitObserver?: ResizeObserver;
  private fitObserved: Element[] = [];
  private fitFrame = 0;
  private scrollEdge: ScrollEdgeHandle | null = null;

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.applyInitialValue();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.observeFit();
      this.scheduleFit();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.fitObserver?.disconnect();
    this.fitObserved = [];
    if (this.fitFrame) cancelAnimationFrame(this.fitFrame);
    this.fitFrame = 0;
    this.scrollEdge?.release();
    this.scrollEdge = null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.fit();
    this.observeFit();
  }

  private get rail(): HTMLElement | null {
    return this.querySelector<HTMLElement>(":scope > .toggle-group");
  }

  // ── Overflow ──────────────────────────────────────────────────────────────
  // The rail stands on its one line, is read there, and settles into its
  // overflow answer in the same task, so nothing paints in between. The one
  // line is as wide as the line lets it be (max-inline-size 100%) and its
  // cells never shrink, so the span from the first cell to the last is the
  // width the choices need.
  private fit(): void {
    const rail = this.rail;
    if (!rail) return;
    const cells = Array.from(rail.children) as HTMLElement[];
    const items = Array.from(rail.querySelectorAll<HTMLElement>(".toggle-group__item"));
    // Standing the rail on its line ends the scrollport for a moment; a choice
    // made after scrolling keeps the place the person scrolled to.
    const scrolled = rail.scrollLeft;
    rail.removeAttribute("data-overflowing");
    rail.style.removeProperty("--toggle-group-columns");
    for (const item of items) for (const marker of TOGGLE_GROUP_ROW_MARKERS) item.removeAttribute(marker);
    const available = rail.clientWidth;
    if (this.normalizedOrientation() !== "horizontal" || !cells.length || !available) {
      this.syncScrollEdge(rail, false);
      return;
    }
    const boxes = cells.map((cell) => cell.getBoundingClientRect());
    const span = Math.max(...boxes.map((box) => box.right)) - Math.min(...boxes.map((box) => box.left));
    if (span <= available + 0.5) {
      this.syncScrollEdge(rail, false);
      return;
    }
    const overflow = this.normalizedOverflow();
    rail.setAttribute("data-overflowing", "");
    if (overflow === "scroll") {
      if (scrolled) rail.scrollLeft = scrolled;
      this.syncScrollEdge(rail, true);
      return;
    }
    this.syncScrollEdge(rail, false);
    // A joined grouped cell takes the leading line the one line gave its first cell only.
    const joined = overflow === "joined" && this.normalizedLayout() === "grouped";
    const line = joined ? Number.parseFloat(getComputedStyle(items[0] ?? cells[0]).borderInlineEndWidth) || 0 : 0;
    const widest = Math.max(...boxes.map((box) => box.width)) + line;
    // Equal columns as wide as the widest cell, as many as the line holds.
    const gap = Number.parseFloat(getComputedStyle(rail).columnGap) || 0;
    const columns = Math.max(1, Math.min(cells.length, Math.floor((available + gap) / (widest + gap))));
    rail.style.setProperty("--toggle-group-columns", String(columns));
    const rows = Math.ceil(cells.length / columns);
    const lastRow = cells.length - (rows - 1) * columns;
    cells.forEach((cell, index) => {
      const item = cell.matches(".toggle-group__item") ? cell : cell.querySelector<HTMLElement>(".toggle-group__item");
      if (!item) return;
      const row = Math.floor(index / columns);
      const column = index % columns;
      item.toggleAttribute("data-row-start", column === 0);
      item.toggleAttribute("data-row-end", column === columns - 1 || index === cells.length - 1);
      item.toggleAttribute("data-first-row", row === 0);
      item.toggleAttribute("data-last-row", row === rows - 1);
      // A short last row leaves a notch; the cell above its open end closes that corner.
      item.toggleAttribute("data-notch", row === rows - 2 && column === columns - 1 && lastRow < columns);
    });
  }

  private syncScrollEdge(rail: HTMLElement, scrolls: boolean): void {
    if (scrolls) {
      this.scrollEdge ??= installScrollEdge(rail);
      this.scrollEdge.refresh();
      return;
    }
    this.scrollEdge?.release();
    this.scrollEdge = null;
  }

  // A size change answers on the next frame, so a new answer never resizes an
  // observed box inside the observer's own delivery.
  private scheduleFit = (): void => {
    this.fitFrame ||= requestAnimationFrame(() => {
      this.fitFrame = 0;
      this.fit();
    });
  };

  // The host, its parent (a host that hugs its content does not grow back on
  // its own) and the rail (a web font that lands widens the cells).
  private observeFit(): void {
    if (typeof ResizeObserver !== "function") return;
    const targets = [this, this.parentElement, this.rail].filter((target): target is HTMLElement => Boolean(target));
    if (targets.length === this.fitObserved.length && targets.every((target, index) => target === this.fitObserved[index])) return;
    this.fitObserver ??= new ResizeObserver(this.scheduleFit);
    this.fitObserver.disconnect();
    for (const target of targets) this.fitObserver.observe(target);
    this.fitObserved = targets;
  }

  private applyInitialValue(): void {
    if (this.structuredItems().length && this.items && this.items !== TOGGLE_GROUP_DEFAULT_ITEMS) {
      console.warn('[n-toggle-group] Both "options" and "items" are set; "options" takes precedence and "items" is ignored.');
    }
    if (!this.value && this.defaultValue) this.value = this.defaultValues().join(",");
  }

  // Like Select's defaultValue, each entry names an item by value or label.
  private defaultValues(): string[] {
    const items = this.parsedItems();
    return splitToggleGroupValues(this.defaultValue).map((entry) => (
      items.find((item) => item.value === entry) ?? items.find((item) => item.label === entry)
    )?.value ?? entry);
  }

  private normalizedSelectionMode(): ToggleGroupSelectionMode {
    if (TOGGLE_GROUP_SELECTION_MODES.includes(this.selectionMode as ToggleGroupSelectionMode)) return this.selectionMode as ToggleGroupSelectionMode;
    return toggleGroupRecipe.defaults.selectionMode as ToggleGroupSelectionMode;
  }

  private normalizedSelectionIndicator(): ToggleGroupSelectionIndicator {
    if (TOGGLE_GROUP_SELECTION_INDICATORS.includes(this.selectionIndicator as ToggleGroupSelectionIndicator)) return this.selectionIndicator as ToggleGroupSelectionIndicator;
    return toggleGroupRecipe.defaults.selectionIndicator as ToggleGroupSelectionIndicator;
  }

  /** An omitted size stays omitted: the root and items carry no copy and read the context. */
  private normalizedSize(): ToggleGroupSize | undefined {
    if (this.size == null) return undefined;
    if (TOGGLE_GROUP_SIZES.includes(this.size as ToggleGroupSize)) return this.size as ToggleGroupSize;
    return toggleGroupRecipe.defaults.size as ToggleGroupSize;
  }

  private normalizedShape(): ToggleGroupShape {
    if (TOGGLE_GROUP_SHAPES.includes(this.shape as ToggleGroupShape)) return this.shape as ToggleGroupShape;
    return toggleGroupRecipe.defaults.shape as ToggleGroupShape;
  }

  private normalizedLayout(): ToggleGroupLayout {
    if (TOGGLE_GROUP_LAYOUTS.includes(this.layout as ToggleGroupLayout)) return this.layout as ToggleGroupLayout;
    return toggleGroupRecipe.defaults.layout as ToggleGroupLayout;
  }

  private normalizedOrientation(): ToggleGroupOrientation {
    if (TOGGLE_GROUP_ORIENTATIONS.includes(this.orientation as ToggleGroupOrientation)) return this.orientation as ToggleGroupOrientation;
    return toggleGroupRecipe.defaults.orientation as ToggleGroupOrientation;
  }

  private normalizedOverflow(): ToggleGroupOverflow {
    if (TOGGLE_GROUP_OVERFLOWS.includes(this.overflow as ToggleGroupOverflow)) return this.overflow as ToggleGroupOverflow;
    return toggleGroupRecipe.defaults.overflow as ToggleGroupOverflow;
  }

  // Structured options (a real array via property, or a JSON string via
  // attribute) take precedence over the items string when present.
  private optionList(): ToggleGroupOption[] {
    const source = this.options;
    if (Array.isArray(source)) return source;
    if (typeof source === "string" && source.trim()) {
      try {
        const parsed = JSON.parse(source);
        return Array.isArray(parsed) ? (parsed as ToggleGroupOption[]) : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  private structuredItems(): ToggleGroupItem[] {
    return this.optionList()
      .map((option) => {
        const label = String(option?.label ?? "").trim();
        const value = String(option?.value ?? label).trim();
        const icon = String(option?.icon ?? "").trim() || undefined;
        const tooltip = String(option?.tooltip ?? "").trim() || undefined;
        return { label, value, icon, tooltip, iconFill: Boolean(option?.iconFill), disabled: Boolean(option?.disabled) };
      })
      .filter((item) => item.label);
  }

  private parsedItems(): ToggleGroupItem[] {
    const structured = this.structuredItems();
    if (structured.length) return structured;
    return this.items
      .split("|")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [label = "", value = label, icon = "", iconFill = ""] = item.split(":");
        return {
          label: label.trim(),
          value: value.trim(),
          icon: icon.trim() || undefined,
          iconFill: iconFill.trim() === "fill",
          disabled: false,
        };
      });
  }

  private selectedValues(): string[] {
    return splitToggleGroupValues(this.value);
  }

  private isPressed(value: string): boolean {
    return this.selectedValues().includes(value);
  }

  private setSelected(value: string): void {
    const selectionMode = this.normalizedSelectionMode();
    const values = this.selectedValues();
    const nextValues = selectionMode === "single"
      ? [value]
      : values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value];
    this.value = nextValues.join(",");
    this.emit<ToggleGroupChangeDetail>("toggle-group-change", { value: this.value, values: nextValues });
  }

  private moveFocus(index: number, delta: number): void {
    const buttons = this.buttons.filter(Boolean);
    if (buttons.length === 0) return;
    let next = index;
    for (let step = 0; step < buttons.length; step++) {
      next = (next + delta + buttons.length) % buttons.length;
      if (!buttons[next]?.disabled) break;
    }
    buttons[next]?.focus();
  }

  private handleKeyDown(index: number, event: KeyboardEvent): void {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      this.moveFocus(index, 1);
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      this.moveFocus(index, -1);
    }
  }

  private normalizedSurface(): ToggleSurface {
    if (["outlined", "filled"].includes(this.surface)) return this.surface;
    return "outlined";
  }

  private textValue(value: string): string {
    return String(value ?? "").trim();
  }

  private markValue(position: "start" | "end", kind: ToggleGroupMarkKind): string {
    if (kind === "icon") return this.textValue(position === "start" ? this.startIcon : this.endIcon);
    if (kind === "number") return this.textValue(position === "start" ? this.startNumber : this.endNumber);
    return this.textValue(position === "start" ? this.startTag : this.endTag);
  }

  /** A blank or omitted selection shows the recipe defaults. */
  private selectedSlots(): string[] {
    return resolveContentSlots(this.slots, TOGGLE_GROUP_CONTENT_SLOTS) ?? [...TOGGLE_GROUP_CONTENT_SLOTS.defaults];
  }

  private resolvedMark(position: "start" | "end", item?: ToggleGroupItem): { kind: ToggleGroupMarkKind; value: string } | null {
    const slots = this.selectedSlots();
    const kind = TOGGLE_GROUP_MARK_KINDS.find((mark) => slots.includes(`${position}-${mark}`));
    if (!kind) return null;
    const value = kind === "icon" && position === "start" && item?.icon ? item.icon : this.markValue(position, kind);
    return value ? { kind, value } : null;
  }

  private renderMark(position: "start" | "end", item: ToggleGroupItem): TemplateResult | null {
    const mark = this.resolvedMark(position, item);
    if (!mark) return null;
    if (position === "start" && item.icon && mark.kind === "icon") {
      return html`<span class="toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon icon--symbol${item.iconFill ? " icon--fill" : ""}" aria-hidden="true">${item.icon}</span>`;
    }

    const classes = [
      "toggle__mark",
      `toggle__mark--${position}`,
      `toggle__mark--${mark.kind}`,
      mark.kind === "icon" ? "toggle__icon icon" : "",
      mark.kind === "number" ? "toggle__number" : "",
      mark.kind === "tag" ? "toggle__tag tag tag--14" : "",
    ].filter(Boolean).join(" ");

    return html`<span class=${classes} aria-hidden=${ifDefined(mark.kind === "icon" ? "true" : undefined)}>${mark.value}</span>`;
  }

  render() {
    const items = this.parsedItems();
    const selectionMode = this.normalizedSelectionMode();
    const selectionIndicator = this.normalizedSelectionIndicator();
    const size = this.normalizedSize();
    const shape = this.normalizedShape();
    const slots = this.selectedSlots();
    const defaults = this.defaultValues();
    const buttons = items.map((item, index) => {
      const pressed = this.isPressed(item.value);
      const isDefault = defaults.includes(item.value);
      const itemDisabled = this.disabled || Boolean(item.disabled);
      const start = this.renderMark("start", item);
      const end = this.renderMark("end", item);
      const startMark = this.resolvedMark("start", item);
      const endMark = this.resolvedMark("end", item);
      const labelHidden = !slots.includes("label") && Boolean(start || end);
      const iconOnly = labelHidden && (startMark?.kind === "icon" || endMark?.kind === "icon");
      // Surface renders as a class modifier; data-surface is reserved
      // for the elevation marker (no variant values).
      const className = `toggle toggle--${this.normalizedSurface()}${shape !== "rectangle" ? ` toggle--${shape}` : ""}${iconOnly ? " toggle--icon-only" : ""} toggle-group__item`;

      const button = html`<button class=${className} type="button" slot=${ifDefined(item.tooltip ? "trigger" : undefined)} data-rail-item ?data-rail-first=${index === 0} ?data-rail-last=${index === items.length - 1} ?disabled=${itemDisabled} aria-pressed=${String(pressed)} aria-label=${ifDefined(labelHidden ? item.label : undefined)} data-pressed=${ifDefined(pressed ? "" : undefined)} data-default=${ifDefined(isDefault ? "" : undefined)} data-disabled=${ifDefined(itemDisabled ? "" : undefined)} data-size=${ifDefined(size)} data-slots=${slots.join(" ")} data-label-hidden=${ifDefined(labelHidden ? "" : undefined)} data-start-mark=${ifDefined(startMark?.kind ?? undefined)} data-end-mark=${ifDefined(endMark?.kind ?? undefined)} ${ref((element) => {
        if (element) this.buttons[index] = element as HTMLButtonElement;
      })} @click=${() => {
        if (!itemDisabled) this.setSelected(item.value);
      }} @keydown=${(event: KeyboardEvent) => this.handleKeyDown(index, event)}>${start ?? nothing}${labelHidden ? nothing : html`<span class="toggle__label toggle-group__item-label">${item.label}</span>`}${end ?? nothing}</button>`;
      return item.tooltip
        ? html`<n-tooltip class="toggle-group__tooltip" content=${item.tooltip} dismiss-on-press>${button}</n-tooltip>`
        : button;
    });
    // A blank label leaves naming to an enclosing Field's aria-labelledby
    // instead of writing an empty aria-label on a named group.
    return html`<div class="toggle-group" role="group" aria-label=${ifDefined(this.label.trim() || undefined)} data-selection-mode=${selectionMode} data-selection-indicator=${selectionIndicator} data-size=${ifDefined(size)} data-shape=${shape} data-layout=${this.normalizedLayout()} data-orientation=${this.normalizedOrientation()} data-overflow=${this.normalizedOverflow()} data-slots=${slots.join(" ")}>${buttons}</div>`;
  }
}
