import { html, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { resolveContentSlots } from "../axes/content-slots";
import { createContentSlotVisibility, type ContentSlotElement } from "../axes/content-slot-elements";
import { initReorderHandleBehavior, refreshReorderHandlePositions } from "../../capabilities/interaction/reorder-handle/reorder-handle.js";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveTextCompositionSize } from "../../capabilities/text-composition-size.mjs";
import { OwnedAriaReferences, contentText, type AriaReferenceMap } from "../../capabilities/interaction/owned-aria-references";
import { installTextEdges, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";

export type RadioKind = "base" | "card" | "list";

const RADIO_KINDS: RadioKind[] = ["base", "card", "list"];
const RADIO_TRUNCATES = ["none", "ellipsis", "fade"] as const;
export type RadioTruncate = (typeof RADIO_TRUNCATES)[number];
// The list-row text that truncate ellipsis and fade keep to one line.
const RADIO_TRUNCATE_TEXT = ".radio-field[data-kind=\"list\"] :where(.radio-label__text, [data-radio-list-content] > [data-content-slot=\"label\"], .typography-composition [data-composition-role])";
const RADIO_SINGLE_CONTENT_SIZE = {
  address: "g12/body:16/body:16:dim3",
  gap: { "14": "10", "16": "12", "18": "14" },
  baseSize: "16",
  anchor: "body",
} as const;
const RADIO_CARD_CONTENT_SIZE = {
  address: "g12/title:16/body:16:dim3",
  gap: { "14": "10", "16": "12", "18": "14" },
  baseSize: "16",
  anchor: "body",
} as const;
const RADIO_LIST_CONTENT_SIZE = {
  address: "g12/body:16/body:14:dim3",
  gap: { "14": "10", "16": "12", "18": "14" },
  baseSize: "16",
  anchor: "body",
} as const;

const RADIO_SINGLE_DESCRIPTION_EXAMPLE = "<label class=\"radio-field\"><span class=\"radio\" data-size=\"16\" data-unchecked><input class=\"radio__native\" type=\"radio\" aria-checked=\"false\" aria-labelledby=\"radio-pro-label\" aria-describedby=\"radio-pro-description\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-content typography-composition\" data-gap=\"12\" data-composition-id=\"g12/body:16/body:16:dim3\"><span class=\"typography-composition__line\" data-composition-line=\"0\" data-composition-gap-before=\"0\" data-composition-inline-gap=\"12\" data-composition-wrap-gap=\"12\"><span class=\"radio-label typography-body-16\" id=\"radio-pro-label\" data-composition-role=\"body\" data-composition-slot=\"composition-item-1\" data-composition-foreground=\"default\">Pro</span></span><span class=\"typography-composition__line\" data-composition-line=\"1\" data-composition-gap-before=\"12\" data-composition-inline-gap=\"12\" data-composition-wrap-gap=\"12\"><span class=\"radio-description typography-body-16\" id=\"radio-pro-description\" data-composition-role=\"body\" data-composition-slot=\"composition-item-2\" data-composition-foreground=\"dim3\">For advanced teams.</span></span></span></label>";

const radioRecipe = defineRecipe({
  name: "Radio",
  slug: "radio",
  reconciliation: {
    signals: ["radio", "radio-button"],
  },
  tag: "n-radio",
  description: "Single selectable option with explicit state and validation attributes.",
  version: "2.0.0",
  source: "src/components/radio/radio.recipe.ts",
  summary:
    "Single selectable input with native labeling and explicit state attributes.",
  props: [
    { name: "slots", type: "string", default: "", playgroundControl: false, description: "Optional list-row content selection. Blank preserves authored regions; label and the system check remain available." },
    { name: "compact", type: "boolean", default: false, playgroundControl: false, description: "List rows only. Use compact 8/12/16 all-side padding when choice is false." },
    { name: "choice", type: "boolean", default: true, playgroundControl: false, description: "List rows only. Preserve Radio List block padding 10 and inline padding 12; takes precedence over compact." },
    { name: "emphasis", type: ["base", "dim1", "dim2", "dim3"], default: "base", playgroundControl: false, description: "List-row foreground emphasis. Base uses default ink; dim1, dim2, and dim3 use their matching semantic roles." },
    { name: "borderRadius", attribute: "border-radius", type: ["0", "8", "16", "24", "32", "800"], default: "", playgroundControl: false, description: "Optional list-row corner radius. Omitted follows size 14/16/18 with semantic radii 6/8/8. Explicit border-radius values override that default; base and card geometry stay unchanged." },
    { name: "accessory", type: ["none", "start", "end", "both"], default: "start", playgroundControl: false, description: "List-row accessory layout. Explicit slots selection derives rails from the visible optional regions; the selected check is independent." },
    { name: "startAccessoryVerticalAlign", attribute: "start-accessory-vertical-align", type: ["start", "center", "end"], default: "center", playgroundControl: false, description: "Vertical alignment for list-row start icons, avatars, and tags." },
    { name: "endAccessoryVerticalAlign", attribute: "end-accessory-vertical-align", type: ["start", "center", "end"], default: "center", playgroundControl: false, description: "Vertical alignment for list-row end icons, tags, and metadata." },
    { name: "width", type: ["full", "content"], default: "full", playgroundControl: false, description: "List-row width: full follows the parent and content follows intrinsic content." },
    { name: "dividerStyle", attribute: "divider-style", type: ["solid", "dashed", "none"], default: "none", playgroundControl: false, description: "List-row separators coordinated by Radio Group. Set with divider-style." },
    { name: "truncate", typeName: "RadioTruncate", type: [...RADIO_TRUNCATES], default: "none", playgroundControl: false, description: "List rows only. How list-row text ends when it is longer than the row: none wraps it, ellipsis keeps it to one line and cuts it with an ellipsis, and fade keeps it to one line and fades its end out over --dimension-24 when it runs past the row. The full text stays accessible." },
    { name: "reorderHandle", attribute: "reorder-handle", type: ["none", "invisible", "auto-hide", "visible"], default: "none", playgroundControl: false, description: "Whether list rows move, and what a person grabs to move one. none: nothing moves. invisible: no handle shows and the row itself is grabbed (a press that travels moves it, a press that does not chooses the option). auto-hide and visible show a dedicated handle outside the native label, and then only the handle is grabbed. In all but none, Alt with ArrowUp or ArrowDown moves the focused row. The HTML attribute is reorder-handle." },
    { name: "reorderStyle", attribute: "reorder-style", type: ["live", "indicator"], default: "live", playgroundControl: false, description: "List rows only. What a held row looks like. live: the row follows the pointer and the other rows make room at once. indicator: the rows stay where they are, the held row dims, a copy of it follows the pointer and a line shows where it will land; Escape puts it back. The HTML attribute is reorder-style." },
    { name: "dropDot", attribute: "drop-dot", type: ["start", "both", "none"], default: "start", playgroundControl: false, description: "List rows only. The dots of the line that shows where a held row will land, with reorder-style indicator: start, a dot at the line's start that names the level it lands at (the default); both, a dot at each end; none, the line alone. It is the Drop place line. The HTML attribute is drop-dot." },
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System selection; brand uses Brand action colors for base/card markers and rings. List checks use foreground-default like their labels in either appearance. Focus, invalid, and disabled paint remain System-owned." },
    { name: "label", type: "string", default: "Option", description: "Visible option label (card title). It names this option and keeps --foreground-default; the question above the options belongs to the Radio Group legend." },
    { name: "description", type: "string", default: "", description: "Optional option description below the label in every kind. List help uses foreground-dim3 and one smaller body size. Connected as the accessible description, never the accessible name. Blank or whitespace-only values render nothing." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Radio control and label size in pixels. Card titles and descriptions use the same typography size; list descriptions use body-12/14/16 for sizes 14/16/18. An omitted size follows the nearest size context, else 16." },
    { name: "kind", type: [...RADIO_KINDS], default: "base", description: "Option structure. base pairs a ring with the label; card uses a selectable bordered surface; list uses a borderless row with supporting text below the label and a trailing selected check centered against the complete row." },
    { name: "showLabel", type: "boolean", default: true, description: "Shows the label visibly. False keeps the label text visually hidden for accessibility, as in a Table's selection cell where the row header already prints the name; the description is not drawn. The HTML attribute is show-label." },
    { name: "checked", type: "boolean", default: false, description: "Current checked state." },
    { name: "disabled", type: "boolean", default: false, description: "Disable user interaction." },
    { name: "readOnly", type: "boolean", default: false, description: "Prevent user mutation while preserving the current value." },
    { name: "required", type: "boolean", default: false, description: "Mark the control required for forms." },
    { name: "invalid", type: "boolean", default: false, description: "Mark the radio invalid; emits [data-invalid] and aria-invalid='true'." },
    { name: "name", type: "string", default: "", description: "Native form field name. Usually propagated by the parent <n-radio-group>." },
    { name: "value", type: "string", default: "on", description: "Submitted value when checked." },
  ],
  variants: {
    emphasis: ["base", "dim1", "dim2", "dim3"],
    borderRadius: ["0", "8", "16", "24", "32", "800"],
    accessory: ["none", "start", "end", "both"],
    startAccessoryVerticalAlign: ["start", "center", "end"],
    endAccessoryVerticalAlign: ["start", "center", "end"],
    width: ["full", "content"],
    dividerStyle: ["solid", "dashed", "none"],
    truncate: [...RADIO_TRUNCATES],
    reorderHandle: ["none", "invisible", "auto-hide", "visible"],
    reorderStyle: ["live", "indicator"],
    dropDot: ["start", "both", "none"],

    appearance: ["neutral", "brand"],
    state: ["unchecked", "checked"],
    size: ["14", "16", "18"],
    kind: [...RADIO_KINDS],
  },
  sizeRelations: {
    axis: "size",
    anchor: "control",
    compositions: {
      singleContent: RADIO_SINGLE_CONTENT_SIZE,
      cardContent: RADIO_CARD_CONTENT_SIZE,
      listContent: RADIO_LIST_CONTENT_SIZE,
    },
    relations: {
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Card exteriors and list rows without explicit borderRadius follow size 14/16/18 with radii 6/8/8. Circular radio controls and explicit list-row radii are unchanged.",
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
      descriptionTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: {
          "14": "body-14-style",
          "16": "body-16-style",
          "18": "body-18-style",
        },
        note: "Base kind only; card and list descriptions use their respective Text Compositions. List descriptions use one smaller body size below the label in foreground-dim3.",
      },
      indicator: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "14": "--dimension-6",
          "16": "--dimension-8",
          "18": "--dimension-10",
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
      cardPaddingBlock: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20",
        },
        note: "Card kind only; maps to top and bottom padding.",
      },
      cardPaddingInline: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-16",
          "16": "--spacing-20",
          "18": "--spacing-24",
        },
        note: "Card kind only; maps to left and right padding.",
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
        note: "Radio Group base kind only: the visible gap between options in a column, and from the owned question block to the first option. Option rows are as tall as their marks and their 32px targets reach past them, so one gap at every size keeps the targets 32px apart or more.",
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
        note: "Radio Group base options on one line, and card options on both axes (the card question block ends spacing-14 above the first card). The largest direct option size selects it; an omitted option size is 16. List rows use spacing-0 between options at every size.",
      },
    },
    invariants: {
      activationTarget: "--target-size-32",
      fieldInlinePadding: "--spacing-4",
      listInlinePadding: "--spacing-12",
      listOptionGap: "--spacing-0",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the radio: ring or list check, option label and description, card and list row geometry",
      markers: ['.radio[data-size="{size}"]', '.radio-field[data-size="{size}"]'],
    },
  },
  defaults: {
    slots: "",
    compact: false,
    choice: true,
    emphasis: "base",
    borderRadius: "",
    accessory: "start",
    startAccessoryVerticalAlign: "center",
    endAccessoryVerticalAlign: "center",
    width: "full",
    dividerStyle: "none",
    truncate: "none",
    reorderHandle: "none",
    reorderStyle: "live",
    dropDot: "start",

    appearance: "neutral",
    label: "Option",
    description: "",
    showLabel: "true",
    size: "16",
    kind: "base",
    checked: "false",
  },
  previewCss: `
body[data-page="components-radio"] [data-preview="variants"] .data-table--preview > tbody > tr > th[scope="row"] {
  white-space: normal;
  overflow-wrap: anywhere;
}
[data-playground-id="radio-playground"] .playground__preview.recipe-playground-preview:has(> n-radio-group[kind="card"]) {
  padding: var(--spacing-40);
}
body[data-page="components-radio"] [data-playground-id="radio-playground"] .playground__preview.recipe-playground-preview:has(> :is(n-radio, n-radio-group)[kind="list"]) {
  inline-size: 100%;
  max-inline-size: var(--container-320);
}
body[data-page="components-radio"] :is(n-radio-group, n-radio)[kind="list"] {
  inline-size: var(--container-320);
  max-inline-size: 100%;
}
  `,
  playgroundModes: [
    { value: "single", label: "Single" },
    { value: "group", label: "Group" },
  ],
  slots: [
    {
      name: "default",
      description: "Optional replacement label content. List rows vertically center the complete authored label composition and selected check.",
      className: "radio-label",
      element: "span",
    },
  ],
  contentSlots: { values: ["label", "start-icon", "end-icon", "avatar", "start-tag", "end-tag", "meta"], defaults: ["label"], required: ["label"], exclusive: [["start-icon", "avatar", "start-tag"], ["end-icon", "end-tag", "meta"]] },
  tokens: {},
  states: ["unchecked", "checked", "focus-visible", "disabled", "readonly", "required", "invalid"],
  capabilities: {
    surface: {
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        selector: ".radio-field[data-kind='card']",
        states: ["unchecked", "checked", "hover", "pressing", "focus-visible", "disabled", "readonly"],
        selection: "The card adapts the descendant Radio data-checked state and preserves its native checked dot.",
        focus: "The native input owns focus; the card shell owns the single visible keyboard ring. Pointer focus gives an enabled card a single 1px border-a60 boundary without an outer outline, including while checked; its selected fill, neutral dot, and inner ring remain visible. Keyboard focus keeps the border-a60 edge and adds the keyboard ring.",
        validation: "Invalid feedback remains owned by the radio glyph and its group or form.",
      },
    },
    interaction: {
      nativeControl: "input[type=radio]",
      keyboard: ["Space"],
      event: "radio-change",
      scrollEdge: { runtime: "interaction/scroll-edge", enabledBy: "kind=list with truncate=fade: installTextEdges marks each row text that runs past the row" },
      stateSync: [
        "data-checked",
        "data-unchecked",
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
      "The native radio input is named by its option label or card title through aria-labelledby.",
      "The option description is referenced through aria-describedby in every kind and never joins the accessible name. The control adds and removes only its own references.",
      "The question above the options names the radiogroup (Radio Group legend or Field label), not the individual radio.",
      "Disabled controls use native disabled plus [data-disabled].",
      "Readonly controls prevent mutation and expose aria-readonly='true'.",
      "Invalid controls set aria-invalid='true' on the native input and mirror [data-invalid] on the visual root.",
      "Radios participate in a single tab stop via their parent <n-radio-group>; the group coordinates arrow-key focus.",
      "Card and list options retain native input focus and show one keyboard focus ring around the complete row; base options show it around the radio glyph.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "input.Space": "Select the radio; activating an already selected standalone radio clears it unless disabled or readonly.",
    },
  },
  semantics: {
    root: {
      element: "label",
      requiredAttributes: ["data-checked | data-unchecked"],
    },
    input: {
      element: "input",
      requiredAttributes: ["type='radio'", "aria-checked"],
      activation: ["Space"],
      disabledPattern: "disabled + data-disabled",
    },
  },
  packageTypes: ["RadioKind", "RadioTruncate", "RadioChangeDetail"],
  constraints: [
    "Enabled radio rings have transparent interiors on every parent surface; the selected dot retains its semantic ink. Disabled glyphs and card/list row state fills remain component-owned.",
    "appearance defaults to neutral. neutral uses System selection; brand uses Brand action colors for base/card markers and rings. List checks use foreground-default like their labels in either appearance. Focus, invalid, and disabled paint remain System-owned.",
    "Boolean interaction state and validation status are exposed through presence attributes, not is-* classes.",
    "Base and card use an inner CSS dot with border-radius circular; list uses the shared Material Symbols check glyph in foreground-default, matching its option label.",
    "The size axis scales the ring or list check, indicator, label typography, and control-label gap while preserving the 32px activation target.",
    "Option geometry: a base row is as tall as its visible mark (at least the ring), so a parent's gap is the visible gap; the native input is the 32px activation target and reaches past the row without taking layout space (target-size outset). Stack options at least 32px apart (pitch) so targets never overlap.",
    "kind=card presents the labelled option as a selectable bordered surface; selection coordination remains owned by <n-radio-group>.",
    "kind=list presents a borderless row that follows its parent's width with a trailing Material Symbols check when selected. Its optional description appears below the label through sizeRelations.compositions.listContent: body-12/14/16 in foreground-dim3 for label sizes 14/16/18, with the shared label-to-description gap 10/12/14. Rows use spacing-10 block padding, spacing-12 inline padding, size-based corner radii 6/8/8 for sizes 14/16/18 unless borderRadius is explicit, and a minimum target-size-32. The group uses spacing-0 between rows at every size; each row keeps its own internal padding. Neutral hover and pressing fills and the keyboard focus ring belong to the entire row; selected rows stay transparent at rest. Hover/pressing promotes the dim2 description to dim1 like card options. Disabled and readonly rows suppress transient paint; disabled rows take the disabled fill. Only the catalog demonstration constrains list width to container-320.",
    "Card options place the radio at inline-end on the first title line while keeping the full card as the activation target. A single title line centers in the card with no space reserved for an absent description.",
    "Base options with descriptions resolve their Text Composition through sizeRelations.compositions.singleContent. The size-16 address is g12/body:16/body:16:dim3; the shared size capability scales both body slots together (label and description share body-S) with label → description gaps 10/12/14 and the description at foreground-dim3. The Radio size branches paint each role's type in every kind, so an omitted size follows the nearest size context.",
    "Card option padding follows Radio size: 14 uses 12px 16px, 16 uses 16px 20px, and 18 uses 20px 24px (block, inline).",
    "Card options with descriptions resolve their Text Composition through sizeRelations.compositions.cardContent. The shared size capability scales title and body from the size 16 baseline; the composition gap follows the shared label → description gap 10/12/14 and the body foreground is dim2 at rest. A card without a description uses the same title-S typography for its title. Hover/pressing promotes the owned dim2 body copy to foreground-dim1 for contrast; the title keeps foreground-default; disabled card content uses --state-disabled-foreground.",
    "Content roles (static label ink recorded): label and description describe this option. Option labels and card titles keep --foreground-default in every usable state. The unchecked ring (base) or card shell (card) is the neutral boundary: border-a20 at rest and border-a60 throughout pointer or keyboard focus. Checked base radios keep their action-primary ring and dot; checked cards use neutral selection paint. Question labels and legends use --foreground-default in every usable state; focus appears on the focused control boundary.",
    "Base and card option geometry: the radio box is exactly one first option-label line tall (1cap where text-box trimming applies, otherwise 1lh; a card uses its title typography) and centers its ring in it. List rows instead center the trailing check against the complete content block, including wrapped labels, descriptions, and authored inline label compositions. The list label wrapper owns composition layout; its default text leaf owns text-box trimming.",
    "Card options consume the shared Surface State fills: background-default at rest and background-dim2 in both themes when checked. Hover and pressing change fill without clearing the checked dot. An unchecked card edge rests at border-a20 and a checked edge at border-a60; pointer focus uses a single 1px border-a60 boundary without an outer outline, while keyboard focus uses border-a60 and its keyboard ring. A checked card glyph uses a border-a60 ring and foreground-default dot; base radios keep their action-primary selection. The selected fill, dot, and ring remain visible during pointer focus. Titles keep the default ink; descriptions keep their help ink.",
    "Disabled and readonly card options suppress transient hover and pressing paint. Disabled cards use the shared disabled treatment and preserve the checked dot; readonly cards preserve their current surface state.",
    "Card validation remains on the radio glyph and owning group/form feedback; invalid status does not turn every card shell into an error boundary.",
    "When enabled, [data-invalid] with [data-checked] gives the ring and dot --status-error. Disabled suppresses error paint and retains the checked dot in unavailable colors.",
    "Selection coordination lives on <n-radio-group>; individual radios only own their own checked state and standalone clear-on-second-activation behavior.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  events: [
    { name: "radio-change", detail: "{ checked: boolean; value: string }", description: "Fires when the radio selection changes." },
  ],
  examples: [
    {
      id: "default",
      title: "Selected",
      group: "Radio",
      props: { checked: "true", label: "Pro" },
      html: "<label class=\"radio-field\"><span class=\"radio\" data-size=\"16\" data-checked><input class=\"radio__native\" type=\"radio\" checked aria-checked=\"true\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-checked></span></span></span><span class=\"radio-label\">Pro</span></label>",
      webComponentHtml: "<n-radio checked label=\"Pro\"></n-radio>",
    },
    {
      id: "unchecked",
      title: "Unchecked",
      group: "Radio",
      props: { label: "Free" },
      html: "<label class=\"radio-field\"><span class=\"radio\" data-size=\"16\" data-unchecked><input class=\"radio__native\" type=\"radio\" aria-checked=\"false\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Free</span></label>",
      webComponentHtml: "<n-radio label=\"Free\"></n-radio>",
    },
    {
      id: "description",
      title: "With description",
      group: "Radio",
      props: { label: "Pro", description: "For advanced teams." },
      html: RADIO_SINGLE_DESCRIPTION_EXAMPLE,
      webComponentHtml: "<n-radio label=\"Pro\" description=\"For advanced teams.\"></n-radio>",
    },
    {
      id: "card",
      title: "Card option",
      group: "Variants",
      props: { kind: "card", checked: "true", label: "Kubernetes", description: "Run GPU workloads on a K8s cluster." },
      html: "<label class=\"radio-field\" data-kind=\"card\"><span class=\"radio\" data-size=\"16\" data-checked><input class=\"radio__native\" type=\"radio\" checked aria-checked=\"true\" aria-labelledby=\"radio-kubernetes-label\" aria-describedby=\"radio-kubernetes-description\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-checked></span></span></span><span class=\"typography-composition\" data-gap=\"12\" data-composition-id=\"g12/title:16/body:16:dim3\"><strong class=\"typography-title-16\" id=\"radio-kubernetes-label\" data-composition-role=\"title\" data-composition-slot=\"title\">Kubernetes</strong><span class=\"typography-body-16\" id=\"radio-kubernetes-description\" data-composition-role=\"body\" data-composition-slot=\"body\" data-composition-foreground=\"dim3\">Run GPU workloads on a K8s cluster.</span></span></label>",
      webComponentHtml: "<n-radio kind=\"card\" checked label=\"Kubernetes\" description=\"Run GPU workloads on a K8s cluster.\"></n-radio>",
    },
    {
      id: "list",
      title: "List options",
      group: "Variants",
      props: { kind: "list", label: "Team", description: "Shared" },
      previewCustomElement: true,
      html: '<n-radio-group label="Workspace" name="radio-list-workspace" value="team" kind="list"><n-radio value="team" label="Team" description="Shared"></n-radio><n-radio value="personal" label="Personal" description="Free"></n-radio></n-radio-group>',
      webComponentHtml: '<n-radio-group label="Workspace" name="radio-list-workspace" value="team" kind="list"><n-radio value="team" label="Team" description="Shared"></n-radio><n-radio value="personal" label="Personal" description="Free"></n-radio></n-radio-group>',
    },
    {
      id: "content-contract",
      title: "Question, base, card and list options · click or Tab",
      group: "Variants",
      props: { label: "Team", description: "Shared projects and roles." },
      previewCustomElement: true,
      html: '<div class="field-group"><n-radio-group legend="Which plan?" description="Each option keeps its own label and optional description." name="radio-content-plan" value="team"><n-radio value="personal" label="Personal" description="One member and private projects."></n-radio><n-radio value="team" label="Team" description="Shared projects and roles."></n-radio></n-radio-group><n-radio-group legend="Which plan card?" description="Card options share the same label and description contract." name="radio-content-cards" value="team" kind="card"><n-radio value="personal" label="Personal" description="One member and private projects."></n-radio><n-radio value="team" label="Team" description="Shared projects and roles."></n-radio></n-radio-group><n-radio-group legend="Which plan list?" description="List options place smaller supporting text below the label and show a trailing check." name="radio-content-list" value="team" kind="list"><n-radio value="personal" label="Personal" description="One member and private projects."></n-radio><n-radio value="team" label="Team" description="Shared projects and roles."></n-radio></n-radio-group></div>',
      webComponentHtml: '<div class="field-group"><n-radio-group legend="Which plan?" description="Each option keeps its own label and optional description." name="radio-content-plan" value="team"><n-radio value="personal" label="Personal" description="One member and private projects."></n-radio><n-radio value="team" label="Team" description="Shared projects and roles."></n-radio></n-radio-group><n-radio-group legend="Which plan card?" description="Card options share the same label and description contract." name="radio-content-cards" value="team" kind="card"><n-radio value="personal" label="Personal" description="One member and private projects."></n-radio><n-radio value="team" label="Team" description="Shared projects and roles."></n-radio></n-radio-group><n-radio-group legend="Which plan list?" description="List options place smaller supporting text below the label and show a trailing check." name="radio-content-list" value="team" kind="list"><n-radio value="personal" label="Personal" description="One member and private projects."></n-radio><n-radio value="team" label="Team" description="Shared projects and roles."></n-radio></n-radio-group></div>',
    },
    {
      id: "size-14",
      title: "Size 14",
      group: "Sizes",
      props: { size: "14", label: "Compact option" },
      html: "<label class=\"radio-field\"><span class=\"radio\" data-size=\"14\" data-unchecked><input class=\"radio__native\" type=\"radio\" aria-checked=\"false\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Compact option</span></label>",
      webComponentHtml: "<n-radio size=\"14\" label=\"Compact option\"></n-radio>",
    },
    {
      id: "size-16",
      title: "Size 16",
      group: "Sizes",
      props: { size: "16", label: "Default option" },
      html: "<label class=\"radio-field\"><span class=\"radio\" data-size=\"16\" data-unchecked><input class=\"radio__native\" type=\"radio\" aria-checked=\"false\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Default option</span></label>",
      webComponentHtml: "<n-radio size=\"16\" label=\"Default option\"></n-radio>",
    },
    {
      id: "size-18",
      title: "Size 18",
      group: "Sizes",
      props: { size: "18", label: "Large option" },
      html: "<label class=\"radio-field\"><span class=\"radio\" data-size=\"18\" data-unchecked><input class=\"radio__native\" type=\"radio\" aria-checked=\"false\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Large option</span></label>",
      webComponentHtml: "<n-radio size=\"18\" label=\"Large option\"></n-radio>",
    },
    {
      id: "disabled",
      title: "Disabled",
      group: "States",
      props: { disabled: "true", label: "Unavailable" },
      html: "<label class=\"radio-field\"><span class=\"radio\" data-size=\"16\" data-unchecked data-disabled><input class=\"radio__native\" type=\"radio\" disabled aria-checked=\"false\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Unavailable</span></label>",
      webComponentHtml: "<n-radio disabled label=\"Unavailable\"></n-radio>",
    },
    {
      id: "invalid",
      title: "Invalid",
      group: "Status",
      props: { invalid: "true", label: "Choose one" },
      html: "<label class=\"radio-field\"><span class=\"radio\" data-size=\"16\" data-unchecked data-invalid><input class=\"radio__native\" type=\"radio\" aria-checked=\"false\" aria-invalid=\"true\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Choose one</span></label>",
      webComponentHtml: "<n-radio invalid label=\"Choose one\"></n-radio>",
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", checked: "true" },
      html: "<n-radio appearance=\"brand\" label=\"Team\" value=\"team\" checked></n-radio>",
      webComponentHtml: "<n-radio appearance=\"brand\" label=\"Team\" value=\"team\" checked></n-radio>",
    },
  ],
});

void radioRecipe;

export type RadioChangeDetail = {
  checked: boolean;
  value: string;
};

let radioIdCounter = 0;

export class NRadio extends NanaosElement {
  static readonly tag = "n-radio";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property({ reflect: true }) slots: string = "";
  @property({ type: Boolean, reflect: true }) compact: boolean = false;
  @property({ type: Boolean, reflect: true }) choice: boolean = true;
  @property({ reflect: true }) emphasis: "base" | "dim1" | "dim2" | "dim3" = "base";
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: "0" | "8" | "16" | "24" | "32" | "800";
  @property({ reflect: true }) accessory: "none" | "start" | "end" | "both" = "start";
  @property({ attribute: "start-accessory-vertical-align", reflect: true }) startAccessoryVerticalAlign: "start" | "center" | "end" = "center";
  @property({ attribute: "end-accessory-vertical-align", reflect: true }) endAccessoryVerticalAlign: "start" | "center" | "end" = "center";
  @property({ reflect: true }) width: "full" | "content" = "full";
  @property({ attribute: "divider-style", reflect: true }) dividerStyle: "solid" | "dashed" | "none" = "none";
  @property({ reflect: true }) truncate: RadioTruncate = "none";
  @property({ attribute: "reorder-handle", reflect: true }) reorderHandle: "none" | "invisible" | "auto-hide" | "visible" = "none";
  @property({ attribute: "reorder-style", reflect: true }) reorderStyle: "live" | "indicator" = "live";
  /** List rows only: the dots of the line where a held row will land (Drop place). */
  @property({ attribute: "drop-dot", reflect: true }) dropDot: "start" | "both" | "none" = "start";
  @property() label = "Option";
  @property() description = "";
  /** False keeps the label in the DOM, visually hidden, so it still names the input. */
  @property({ type: Boolean, attribute: "show-label" }) showLabel = true;
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ reflect: true }) kind: RadioKind = "base";
  @property({ type: Boolean, reflect: true }) checked = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: "read-only", reflect: true }) readOnly = false;
  @property({ type: Boolean, reflect: true }) required = false;
  @property({ type: Boolean, reflect: true }) invalid = false;
  @property({ reflect: true }) name = "";
  @property() value = "on";

  private contentVisibility = createContentSlotVisibility();
  private contentObserver: MutationObserver | null = null;
  private ownedReorderItem = false;
  private textEdges: ScrollEdgeHandle | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.observeContent();
    if (this.hasUpdated) this.syncTextEdges();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.contentObserver?.disconnect();
    this.contentObserver = null;
    this.contentVisibility.restore();
    this.releaseTextEdges();
  }

  private observeContent(): void {
    if (this.contentObserver || typeof MutationObserver === "undefined") return;
    this.contentObserver = new MutationObserver(() => this.syncListContent());
    this.contentObserver.observe(this.host, {childList: true, subtree: true, attributes: true, attributeFilter: ["data-content-slot", "hidden"]});
  }

  private normalizedReorderHandle(): "none" | "invisible" | "auto-hide" | "visible" {
    return this.reorderHandle === "invisible" || this.reorderHandle === "auto-hide" || this.reorderHandle === "visible" ? this.reorderHandle : "none";
  }

  private normalizedTruncate(): RadioTruncate {
    return (RADIO_TRUNCATES as readonly string[]).includes(this.truncate) ? this.truncate : "none";
  }

  // A list row with truncate=fade marks each row text that runs past the row, so its end fades.
  private syncTextEdges(): void {
    if (this.normalizedKind() === "list" && this.normalizedTruncate() === "fade") this.textEdges ??= installTextEdges(this.host, RADIO_TRUNCATE_TEXT);
    else this.releaseTextEdges();
  }

  private releaseTextEdges(): void {
    this.textEdges?.release();
    this.textEdges = null;
  }

  private listAttributes(size: string | undefined): Record<string, string | undefined> {
    const normalized = (value: string, values: readonly string[], fallback: string) => values.includes(value) ? value : fallback;
    return {
      "data-size": size,
      "data-compact": this.compact ? "" : undefined,
      "data-choice": this.choice ? "" : undefined,
      "data-emphasis": normalized(this.emphasis, ["base", "dim1", "dim2", "dim3"], "base"),
      "data-border-radius": this.borderRadius ? normalized(this.borderRadius, ["0", "8", "16", "24", "32", "800"], "8") : undefined,
      "data-accessory": normalized(this.accessory, ["none", "start", "end", "both"], "start"),
      "data-start-accessory-vertical-align": normalized(this.startAccessoryVerticalAlign, ["start", "center", "end"], "center"),
      "data-end-accessory-vertical-align": normalized(this.endAccessoryVerticalAlign, ["start", "center", "end"], "center"),
      "data-width": this.width === "content" ? "content" : "full",
      "data-divider-style": normalized(this.dividerStyle, ["solid", "dashed", "none"], "none"),
      "data-truncate": this.normalizedTruncate(),
    };
  }

  private syncListContent(): void {
    if (this.normalizedKind() !== "list") { this.contentVisibility.restore(); return; }
    const field = this.host.querySelector<HTMLElement>(".radio-field");
    if (!field) return;
    const values = ["label", "start-icon", "end-icon", "avatar", "start-tag", "end-tag", "meta"];
    const rules = {values, defaults: ["label"], required: ["label"], exclusive: [["start-icon", "avatar", "start-tag"], ["end-icon", "end-tag", "meta"]]};
    const selected = resolveContentSlots(this.slots, rules);
    const wrappers = Array.from(this.host.querySelectorAll<HTMLElement>("[data-radio-list-content]"))
      .filter(wrapper => wrapper.closest("n-radio") === (this.host as HTMLElement));
    const label = field.querySelector<HTMLElement>(".radio-label");
    if (!wrappers.length && label && Array.from(label.children).some(child => child.hasAttribute("data-content-slot"))) {
      label.setAttribute("data-radio-list-content", ""); wrappers.push(label);
    }
    const candidates: ContentSlotElement[] = wrappers.flatMap(wrapper => Array.from(wrapper.children)
      .filter((element): element is HTMLElement => element instanceof HTMLElement && !element.hasAttribute("data-content-system"))
      .flatMap(element => { const slot = element.getAttribute("data-content-slot"); return slot && values.includes(slot) ? [{element,slot}] : []; }));
    this.contentVisibility.update(candidates, selected);
    if (selected) {
      const visible = candidates.filter(({element,slot}) => selected.includes(slot) && !element.hidden);
      const start = visible.some(({slot}) => slot.startsWith("start-") || slot === "avatar");
      const end = visible.some(({slot}) => slot.startsWith("end-") || slot === "meta");
      const accessory = start && end ? "both" : start ? "start" : end ? "end" : "none";
      if (field.getAttribute("data-content-accessory") !== accessory) field.setAttribute("data-content-accessory", accessory);
    } else field.removeAttribute("data-content-accessory");
    const reorder = this.normalizedReorderHandle() !== "none";
    if (reorder && !this.host.hasAttribute("data-reorder-item")) { this.host.setAttribute("data-reorder-item", ""); this.ownedReorderItem = true; }
    else if (!reorder && this.ownedReorderItem) { this.host.removeAttribute("data-reorder-item"); this.ownedReorderItem = false; }
    if (reorder) { initReorderHandleBehavior(); refreshReorderHandlePositions(); }
  }

  private inputId = `n-radio-${++radioIdCounter}`;
  private inputElement: HTMLInputElement | null = null;
  private ariaReferences = new OwnedAriaReferences();
  private renderedReferences: AriaReferenceMap = {};

  // A stable ref callback: the input moves between templates when the list
  // row wrapper appears, and the new input must win over the old one's reset.
  private setInputElement = (element?: Element): void => {
    this.inputElement = (element as HTMLInputElement | undefined) ?? null;
  };

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.ariaReferences.sync(this.inputElement, this.renderedReferences);
    this.syncListContent();
    this.syncTextEdges();
  }

  private rootAttrs(): Record<string, string> {
    const attrs: Record<string, string> = {};
    attrs[this.checked ? "data-checked" : "data-unchecked"] = "";
    if (this.disabled) attrs["data-disabled"] = "";
    if (this.readOnly) attrs["data-readonly"] = "";
    if (this.required) attrs["data-required"] = "";
    if (this.invalid) attrs["data-invalid"] = "";
    return attrs;
  }

  private isInsideGroup(): boolean {
    return Boolean(this.host.closest("n-radio-group"));
  }

  private normalizedKind(): RadioKind {
    return RADIO_KINDS.includes(this.kind) ? this.kind : "base";
  }

  /** Authored default-slot nodes, or the fallback when none carries content (blank text does not). */
  private defaultSlot<T>(fallback: T): Node[] | T {
    const nodes = this.slotted();
    return nodes.some((node) => node.nodeType === 1 || (node.nodeType === 3 && Boolean(node.textContent?.trim()))) ? nodes : fallback;
  }

  private handleClick = (event: MouseEvent): void => {
    if (this.readOnly) {
      event.preventDefault();
      return;
    }
    if (this.disabled || !this.checked || this.isInsideGroup()) return;
    this.checked = false;
    const input = event.target instanceof HTMLInputElement
      ? event.target
      : this.host.querySelector<HTMLInputElement>(".radio__native");
    if (input) input.checked = false;
    this.emit<RadioChangeDetail>("radio-change", { checked: this.checked, value: this.value });
  };

  private handleChange = (event: Event): void => {
    if (this.disabled || this.readOnly) {
      event.preventDefault();
      return;
    }
    const input = event.target as HTMLInputElement;
    this.checked = input.checked;
    this.emit<RadioChangeDetail>("radio-change", { checked: this.checked, value: this.value });
  };

  private stopReorderPress = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
  };

  // The roles stay in the markup and the Radio size branches paint each role's
  // type. An explicit size keeps its resolved address and gaps; an omitted one
  // leaves the gaps to CSS, which reads the context. Roles and inks are the
  // same at every size, so the baseline names them.
  private renderContent(size: "14" | "16" | "18" | undefined, description: string) {
    const labelId = `${this.inputId}-label`;
    const descriptionId = `${this.inputId}-description`;
    const labelFallback = this.normalizedKind() === "list"
      ? html`<span class="radio-label__text">${this.label}</span>`
      : this.label;
    // A hidden label still names the input; with it the description is not drawn.
    if (!this.showLabel) return html`<span class="radio-label radio-label--visually-hidden" id=${labelId}>${this.defaultSlot(labelFallback)}</span>`;
    const resolve = (binding: typeof RADIO_CARD_CONTENT_SIZE | typeof RADIO_LIST_CONTENT_SIZE | typeof RADIO_SINGLE_CONTENT_SIZE) => {
      const composition = size === undefined ? undefined : resolveTextCompositionSize(binding, size);
      return { composition, slots: (composition ?? resolveTextCompositionSize(binding, binding.baseSize)).slots };
    };
    if (description && this.normalizedKind() === "card") {
      const { composition, slots: [title, body] } = resolve(RADIO_CARD_CONTENT_SIZE);
      return html`<span class="typography-composition" data-gap=${ifDefined(composition?.gap)} data-composition-id=${ifDefined(composition?.id)}><strong id=${labelId} data-composition-role=${ifDefined(title.role)} data-composition-slot="title" data-composition-foreground=${ifDefined(title.foreground)}>${this.defaultSlot(this.label)}</strong><span id=${descriptionId} data-composition-role=${ifDefined(body.role)} data-composition-slot="body" data-composition-foreground=${ifDefined(body.foreground)}>${description}</span></span>`;
    }

    if (description) {
      const { composition, slots: [label, body] } = resolve(this.normalizedKind() === "list" ? RADIO_LIST_CONTENT_SIZE : RADIO_SINGLE_CONTENT_SIZE);
      const gap = composition?.gap;
      return html`<span class="radio-content typography-composition" data-gap=${ifDefined(gap)} data-composition-id=${ifDefined(composition?.id)}><span class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap=${ifDefined(gap)} data-composition-wrap-gap=${ifDefined(gap)}><span class="radio-label" id=${labelId} data-composition-role=${ifDefined(label.role)} data-composition-slot="composition-item-1" data-composition-foreground=${ifDefined(label.foreground)}>${this.defaultSlot(labelFallback)}</span></span><span class="typography-composition__line" data-composition-line="1" data-composition-gap-before=${ifDefined(gap)} data-composition-inline-gap=${ifDefined(gap)} data-composition-wrap-gap=${ifDefined(gap)}><span class="radio-description" id=${descriptionId} data-composition-role=${ifDefined(body.role)} data-composition-slot="composition-item-2" data-composition-foreground=${ifDefined(body.foreground)}>${description}</span></span></span>`;
    }

    return html`<span class="radio-label" id=${labelId}>${this.defaultSlot(labelFallback)}</span>`;
  };

  render() {
    const attrs = this.rootAttrs();
    const ariaChecked = String(this.checked);
    // An omitted size writes no copy, so CSS reads the context.
    const size = this.size == null ? undefined : ["14", "16", "18"].includes(this.size) ? this.size : "16";
    const normalizedKind = this.normalizedKind();
    // Content contract: base and card options share one label and
    // description API; help stays out of the name inside the wrapping <label>.
    const description = contentText(this.description);
    // The option label always names the input, so a Field or group question
    // can lead it and help never joins the name.
    this.renderedReferences = {
      "aria-labelledby": [`${this.inputId}-label`],
      "aria-describedby": [description && this.showLabel && `${this.inputId}-description`],
    };
    const list: Record<string, string | undefined> = normalizedKind === "list" ? this.listAttributes(size) : {};
    const state = (name: string) => ifDefined(attrs[name]);

    // With reorder-handle invisible the row itself is grabbed, and the native
    // input covers the row: marked, a press on it that travels moves the row
    // and a press that does not still chooses the option.
    const grab = normalizedKind === "list" && this.normalizedReorderHandle() === "invisible" ? "" : undefined;
    const control = html`<label class="radio-field" data-reorder-grab=${ifDefined(grab)} data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} for=${this.inputId} data-label-hidden=${ifDefined(this.showLabel ? undefined : "")} data-kind=${normalizedKind} data-size=${ifDefined(list["data-size"])} data-compact=${ifDefined(list["data-compact"])} data-choice=${ifDefined(list["data-choice"])} data-emphasis=${ifDefined(list["data-emphasis"])} data-border-radius=${ifDefined(list["data-border-radius"])} data-accessory=${ifDefined(list["data-accessory"])} data-start-accessory-vertical-align=${ifDefined(list["data-start-accessory-vertical-align"])} data-end-accessory-vertical-align=${ifDefined(list["data-end-accessory-vertical-align"])} data-width=${ifDefined(list["data-width"])} data-divider-style=${ifDefined(list["data-divider-style"])} data-truncate=${ifDefined(list["data-truncate"])}><span class="radio" data-size=${ifDefined(size)} data-checked=${state("data-checked")} data-unchecked=${state("data-unchecked")} data-disabled=${state("data-disabled")} data-readonly=${state("data-readonly")} data-required=${state("data-required")} data-invalid=${state("data-invalid")}><input class="radio__native" id=${this.inputId} type="radio" name=${ifDefined(this.name || undefined)} .value=${this.value} .checked=${this.checked} ?disabled=${this.disabled} ?required=${this.required} aria-checked=${ariaChecked} aria-readonly=${ifDefined(this.readOnly ? "true" : undefined)} aria-invalid=${ifDefined(this.invalid ? "true" : undefined)} ${ref(this.setInputElement)} @click=${this.handleClick} @change=${this.handleChange}>${normalizedKind === "list"
      ? html`<span class="radio__check icon" aria-hidden="true" data-content-system="">check</span>`
      : html`<span class="radio__ring" aria-hidden="true"><span class="radio__indicator" data-checked=${state("data-checked")} data-unchecked=${state("data-unchecked")} data-disabled=${state("data-disabled")} data-readonly=${state("data-readonly")} data-required=${state("data-required")} data-invalid=${state("data-invalid")}></span></span>`}</span>${this.renderContent(size, description)}</label>`;
    // invisible shows no handle: the row itself is grabbed, so it needs no
    // handle track around the native label.
    const reorderHandle = this.normalizedReorderHandle();
    if (normalizedKind !== "list" || reorderHandle === "none" || reorderHandle === "invisible") return control;
    return html`<div class="radio-list-row" data-reorder-handle=${reorderHandle}><button type="button" class="radio__reorder-handle icon" data-reorder-handle-control="" data-content-system="" aria-label=${`Reorder ${this.label}`} ?disabled=${this.disabled || this.readOnly} @click=${this.stopReorderPress}>drag_indicator</button>${control}</div>`;
  }
}
