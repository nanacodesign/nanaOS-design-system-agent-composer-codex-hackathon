import { nothing, type PropertyValues } from "lit";
import { reorderDialogButton } from "../dialog/reorder-dialog";
import { property } from "lit/decorators.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { initReorderHandleBehavior, moveReorderHandleItem, refreshReorderHandlePositions } from "../../capabilities/interaction/reorder-handle/reorder-handle.js";
import { defineRecipe } from "../../capabilities/recipe";
import { OwnedAriaReferences, contentText } from "../../capabilities/interaction/owned-aria-references";

export type RadioGroupOrientation = "horizontal" | "vertical";
export type RadioGroupKind = "base" | "card" | "list";
const RADIO_GROUP_TRUNCATES = ["none", "ellipsis", "fade"] as const;
export type RadioGroupTruncate = (typeof RADIO_GROUP_TRUNCATES)[number];
export type RadioGroupChangeDetail = {
  value: string;
  index: number;
};

const ORIENTATIONS: RadioGroupOrientation[] = ["horizontal", "vertical"];

const radioGroupRecipe = defineRecipe({
  name: "Radio Group",
  slug: "radio-group",
  reconciliation: {
    signals: ["radio-group", "radiogroup", "option-group"],
  },
  tag: "n-radio-group",
  description: "ARIA radiogroup container with arrow-key roving focus and value coordination.",
  version: "2.0.0",
  source: "src/components/radio-group/radio-group.recipe.ts",
  summary:
    "Coordinates value, roving focus, and keyboard selection across Radio children.",
  props: [
    { name: "size", type: ["14", "16", "18"], default: "16", playgroundControl: false, description: "The options' size context: an omitted Radio reads it and an explicitly sized Radio keeps its own size. The question follows the largest option size. An omitted size follows the nearest size context, else 16." },
    { name: "slots", type: "string", default: "", playgroundControl: false, description: "Optional list-row content selection. Blank preserves authored regions; label and the system check remain available." },
    { name: "compact", type: "boolean", default: false, playgroundControl: false, description: "List rows only. Use compact 8/12/16 all-side padding when choice is false." },
    { name: "choice", type: "boolean", default: true, playgroundControl: false, description: "List rows only. Preserve Radio List block padding 10 and inline padding 12; takes precedence over compact." },
    { name: "emphasis", type: ["base", "dim1", "dim2", "dim3"], default: "base", playgroundControl: false, description: "List-row foreground emphasis. Base uses default ink; dim1, dim2, and dim3 use their matching semantic roles." },
    { name: "borderRadius", attribute: "border-radius", type: ["0", "8", "16", "24", "32", "800"], default: "", playgroundControl: false, description: "Optional list-row corner radius. Omitted follows each Radio size with 6/8/8px corners; explicit border-radius is forwarded to list options." },
    { name: "accessory", type: ["none", "start", "end", "both"], default: "start", playgroundControl: false, description: "List-row accessory layout. Explicit slots selection derives rails from the visible optional regions; the selected check is independent." },
    { name: "startAccessoryVerticalAlign", attribute: "start-accessory-vertical-align", type: ["start", "center", "end"], default: "center", playgroundControl: false, description: "Vertical alignment for list-row start icons, avatars, and tags." },
    { name: "endAccessoryVerticalAlign", attribute: "end-accessory-vertical-align", type: ["start", "center", "end"], default: "center", playgroundControl: false, description: "Vertical alignment for list-row end icons, tags, and metadata." },
    { name: "width", type: ["full", "content"], default: "full", playgroundControl: false, description: "List-row width: full follows the parent and content follows intrinsic content." },
    { name: "dividerStyle", attribute: "divider-style", type: ["solid", "dashed", "none"], default: "none", playgroundControl: false, description: "List-row separators coordinated by Radio Group. Set with divider-style." },
    { name: "truncate", typeName: "RadioGroupTruncate", type: [...RADIO_GROUP_TRUNCATES], default: "none", playgroundControl: false, description: "List rows only, forwarded to each list Radio. How list-row text ends when it is longer than the row: none wraps it, ellipsis keeps it to one line and cuts it with an ellipsis, and fade keeps it to one line and fades its end out over --dimension-24 when it runs past the row. The full text stays accessible." },
    { name: "reorderHandle", attribute: "reorder-handle", type: ["none", "invisible", "auto-hide", "visible"], default: "none", playgroundControl: false, description: "Whether list rows move, and what a person grabs to move one. none: nothing moves. invisible: no handle shows and the row itself is grabbed (a press that travels moves it, a press that does not chooses the option). auto-hide and visible show a dedicated handle outside the native label, and then only the handle is grabbed. In all but none, Alt with ArrowUp or ArrowDown moves the focused row. The HTML attribute is reorder-handle. Change order opens a Dialog where each option can be moved independently of its selection. Forwarded to each list Radio." },
    { name: "reorderStyle", attribute: "reorder-style", type: ["live", "indicator"], default: "live", playgroundControl: false, description: "List rows only. What a held row looks like. live: the row follows the pointer and the other rows make room at once. indicator: the rows stay where they are, the held row dims, a copy of it follows the pointer and a line shows where it will land; Escape puts it back. The HTML attribute is reorder-style. Forwarded to each list Radio." },
    { name: "dropDot", attribute: "drop-dot", type: ["start", "both", "none"], default: "start", playgroundControl: false, description: "List rows only. The dots of the line that shows where a held row will land, with reorder-style indicator: start, a dot at the line's start that names the level it lands at (the default); both, a dot at each end; none, the line alone. It is the Drop place line. The HTML attribute is drop-dot. Forwarded to each list Radio, whose rows draw the line." },
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System selection; brand applies Brand selection to every member Radio, including dynamically inserted members. The group owns child appearance." },
    {
      name: "label",
      type: "string",
      default: "Radio group",
      description: "Accessible group label applied as aria-label when no legend and no external label is provided. It is never rendered visibly.",
    },
    {
      name: "legend",
      type: "string",
      default: "",
      description: "Visible group question above the options. Names the radiogroup through aria-labelledby and keeps --foreground-default while focus is shown on the selected radio boundary. Blank or whitespace-only values render nothing and keep the label fallback.",
    },
    {
      name: "description",
      type: "string",
      default: "",
      description: "Optional group description directly below the legend and above the options, referenced through aria-describedby on the radiogroup. Blank or whitespace-only values render nothing.",
    },
    {
      name: "name",
      type: "string",
      default: "",
      description: "Native form name propagated to every child radio.",
    },
    {
      name: "value",
      type: "string",
      default: "",
      description: "Selected radio's value. Setting this checks the matching child.",
    },
    {
      name: "orientation",
      type: ["vertical", "horizontal"],
      default: "vertical",
      description: "Layout direction. Arrow-key axis maps to orientation (vertical → ArrowUp/Down; horizontal → ArrowLeft/Right).",
    },
    {
      name: "kind",
      type: ["base", "card", "list"],
      default: "base",
      description: "Option structure, copied onto every child Radio. card uses bordered selectable surfaces; list uses contiguous borderless rows with spacing-0 between options, with smaller descriptions below the labels and trailing selected checks.",
    },
    {
      name: "disabled",
      type: "boolean",
      default: false,
      description: "Disable the entire group.",
    },
    {
      name: "required",
      type: "boolean",
      default: false,
      description: "Mark the group required for forms.",
    },
    {
      name: "invalid",
      type: "boolean",
      default: false,
      description: "Mark the group invalid; propagates [data-invalid] to all child radios.",
    },
  ],
  variants: {
    size: ["14", "16", "18"],
    emphasis: ["base", "dim1", "dim2", "dim3"],
    borderRadius: ["0", "8", "16", "24", "32", "800"],
    accessory: ["none", "start", "end", "both"],
    startAccessoryVerticalAlign: ["start", "center", "end"],
    endAccessoryVerticalAlign: ["start", "center", "end"],
    width: ["full", "content"],
    dividerStyle: ["solid", "dashed", "none"],
    truncate: [...RADIO_GROUP_TRUNCATES],
    reorderHandle: ["none", "invisible", "auto-hide", "visible"],
    reorderStyle: ["live", "indicator"],
    dropDot: ["start", "both", "none"],

    appearance: ["neutral", "brand"],
    orientation: ["vertical", "horizontal"],
    kind: ["base", "card", "list"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "questionTypography",
    relations: {
      questionTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: { "14": "body-14-style", "16": "body-16-style", "18": "body-18-style" },
        note: "Legend and description follow the largest option size: an explicit Radio counts its size, an omitted one the group's resolved size.",
      },
      optionInlineGap: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: { "14": "--spacing-6", "16": "--spacing-8", "18": "--spacing-10" },
        note: "Options on one line, and cards on both axes, by the largest option size. List rows keep spacing-0.",
      },
      questionGap: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: { "14": "--spacing-10", "16": "--spacing-12", "18": "--spacing-14" },
        note: "Base and card legend to description, the Field-family metadata gap.",
      },
      radioSize: {
        kind: "component-size",
        resolution: "inherit",
        family: "radio.size",
        progression: "strict",
        values: { "14": "14", "16": "16", "18": "18" },
        note: "The group forwards nothing: an omitted Radio reads the group's context and an explicitly sized Radio stays authoritative.",
      },
    },
    invariants: {
      baseOptionGap: "--spacing-24",
      listOptionGap: "--spacing-0",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the radio group: its options, question typography and option gaps",
      markers: ['.radio-group[data-size="{size}"]'],
    },
  },
  defaults: {
    size: "16",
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
    label: "Radio group",
    legend: "",
    description: "",
    orientation: "vertical",
    kind: "base",
  },
  catalog: {
    page: "companion",
    targetSlug: "radio",
    anchor: "playground",
  },
  slots: [
    {
      name: "default",
      description: "One or more n-radio elements, or class-only .radio-field markup.",
      className: "radio-group",
      element: "div",
    },
  ],
  tokens: {},
  states: ["default", "focus-management", "disabled"],
  capabilities: {
    interaction: {
      role: "radiogroup",
      keyboard: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "Space"],
      stateSync: ["aria-label", "aria-labelledby", "aria-describedby", "data-size", "data-orientation", "data-kind", "data-disabled", "data-invalid"],
      events: ["radio-group-change"],
    },
  },
  accessibility: {
    ariaRequirements: [
      "Radio Group renders role='radiogroup'.",
      "Every radio group requires a legend, a label, or an external aria-labelledby reference. A legend names the group through aria-labelledby; the label prop is only the aria-label fallback.",
      "A group description is referenced through aria-describedby on the radiogroup and renders directly below the legend. The group adds and removes only its own references, preserving Field and consumer references.",
      "Arrow keys (Up/Down vertical, Left/Right horizontal) move focus to the next/previous enabled radio AND select it, per WAI-ARIA APG.",
      "Home and End move focus to the first and last enabled radio respectively and select it.",
      "Only one radio at a time has tabindex=0 within the group (the selected one, or the first enabled if none is selected).",
    ],
    keyboard: {
      "group.ArrowDown": "Select and focus the next radio (vertical orientation).",
      "group.ArrowUp": "Select and focus the previous radio (vertical orientation).",
      "group.ArrowRight": "Select and focus the next radio (LTR horizontal); reversed in RTL.",
      "group.ArrowLeft": "Select and focus the previous radio (LTR horizontal); reversed in RTL.",
      "group.Alt + ArrowDown / ArrowUp": "kind=list with reorder-handle invisible, auto-hide or visible: moves the focused row one place later or earlier and keeps the choice. With reorder-style indicator, Escape puts a held row back.",
      "group.Home": "Select and focus the first enabled radio.",
      "group.End": "Select and focus the last enabled radio.",
    },
  },
  semantics: {
    root: {
      element: "div",
      requiredAttributes: ["role='radiogroup'", "aria-label | aria-labelledby"],
    },
  },
  packageTypes: ["RadioGroupOrientation", "RadioGroupKind", "RadioGroupTruncate", "RadioGroupChangeDetail"],
  constraints: [
    "appearance defaults to neutral. neutral uses System selection; brand applies Brand selection to every member Radio, including dynamically inserted members. The group owns child appearance.",
    "Radio groups own value coordination — children's checked state is derived from the group's value prop.",
    "Activating the currently selected radio clears the group value in the base kind; card and list kinds keep the selected option active like a native radio group.",
    "Single tab stop: only the selected (or first enabled) radio receives tabindex=0.",
    "Invalid is a validation status propagated to child radios; disabled and focus management are interaction states.",
    "Arrow-key handler is delegated to the radio group; individual radios react via native input events only.",
    "Arrow, Home, and End keys from focusable non-radio content inside a row (such as a pin Toggle beside its Radio) stay with that control and never change the selection.",
    "The group's kind is propagated to each child option so a Radio card can be used alone or as part of a Radio Group without duplicating its visual contract.",
    "kind=card keeps the same radio semantics and keyboard map while presenting each option as a selectable bordered card. Horizontal cards use the existing --container-240 readable column measure and wrap into fewer columns in narrow containers.",
    "kind=list preserves radio semantics, value coordination, and the orientation keyboard map. Options use spacing-0 between them at every size; each row retains its own spacing-10 block inset. The final question part keeps spacing-0 padding and spacing-14 margin before the first option box. A vertical list fills its parent's width; horizontal lists wrap options without changing their labels or selection markers. The group propagates kind to newly inserted Radios as well as existing members.",
    "Question frame (placement amended): legend and description are optional owned parts. The legend is the first child and the description follows it directly, above the options; blank values render no node, spacing, or reference. Legend typography follows the option size like a Field label (14 body-14, 16 body-16, 18 body-18) and description typography like Field help (body-12, body-14, body-16) in --foreground-dim1.",
    "Legend → description spacing follows the shared label → description cadence (14 → 10, 16 → 12, 18 → 14;) for base and card; list keeps spacing-12 between its question and help independently of its spacing-0 option gap. Base options sit --spacing-24 apart in a column at every size, and the owned legend or description block ends the same --spacing-24 above the first option; on one line the largest direct Radio size selects 6/8/10. Cards keep 6/8/10 on both axes and their question block ends spacing-14 above the first card; list uses spacing-0 on either axis at every size and its question block ends spacing-14 above the first row. Base option rows are as tall as their marks with outset 32px targets; list rows keep their own spacing-10 block inset. Omitted option sizes count as 16. Native Checkbox groups use the base cadence. A group with no legend or description of its own keeps its owner's question gap, such as the Field label above a radiogroup.",
    "The group question keeps --foreground-default at rest and on focus; the radio boundary shows actual focus (pointer or keyboard). Disabled groups keep --state-disabled-foreground. Option labels keep --foreground-default.",
    "One owner per text role: the legend is the question and the group description is its one help text, shown once above the options and never repeated on each Radio. Inside a Field, keep the Field label and description empty; Field adds only error, required, and disabled. Each Radio owns its label and an optional option description.",
    "Components reference semantic tokens only.",
  ],
  events: [
    { name: "radio-group-change", detail: "{ value: string; index: number }", description: "Fires when the radio-group selection changes." },
  ],
  examples: [
    {
      id: "default",
      title: "Vertical",
      group: "Radio Group",
      props: { label: "Plan", value: "pro" },
      html: "<div class=\"radio-group\" role=\"radiogroup\" aria-label=\"Plan\" data-orientation=\"vertical\"><label class=\"radio-field\"><span class=\"radio\" data-unchecked><input class=\"radio__native\" type=\"radio\" name=\"plan\" value=\"free\" aria-checked=\"false\" tabindex=\"-1\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Free</span></label><label class=\"radio-field\"><span class=\"radio\" data-checked><input class=\"radio__native\" type=\"radio\" name=\"plan\" value=\"pro\" checked aria-checked=\"true\" tabindex=\"0\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-checked></span></span></span><span class=\"radio-label\">Pro</span></label><label class=\"radio-field\"><span class=\"radio\" data-unchecked><input class=\"radio__native\" type=\"radio\" name=\"plan\" value=\"enterprise\" aria-checked=\"false\" tabindex=\"-1\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Enterprise</span></label></div>",
      webComponentHtml: "<n-radio-group label=\"Plan\" name=\"plan\" value=\"pro\"><n-radio value=\"free\" label=\"Free\"></n-radio><n-radio value=\"pro\" label=\"Pro\"></n-radio><n-radio value=\"enterprise\" label=\"Enterprise\"></n-radio></n-radio-group>",
    },
    {
      id: "horizontal",
      title: "Horizontal",
      group: "Radio Group",
      props: { label: "Size", value: "m", orientation: "horizontal" },
      html: "<div class=\"radio-group\" role=\"radiogroup\" aria-label=\"Size\" data-orientation=\"horizontal\"><label class=\"radio-field\"><span class=\"radio\" data-unchecked><input class=\"radio__native\" type=\"radio\" name=\"size\" value=\"s\" aria-checked=\"false\" tabindex=\"-1\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Small</span></label><label class=\"radio-field\"><span class=\"radio\" data-checked><input class=\"radio__native\" type=\"radio\" name=\"size\" value=\"m\" checked aria-checked=\"true\" tabindex=\"0\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-checked></span></span></span><span class=\"radio-label\">Medium</span></label><label class=\"radio-field\"><span class=\"radio\" data-unchecked><input class=\"radio__native\" type=\"radio\" name=\"size\" value=\"l\" aria-checked=\"false\" tabindex=\"-1\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Large</span></label></div>",
      webComponentHtml: "<n-radio-group label=\"Size\" name=\"size\" value=\"m\" orientation=\"horizontal\"><n-radio value=\"s\" label=\"Small\"></n-radio><n-radio value=\"m\" label=\"Medium\"></n-radio><n-radio value=\"l\" label=\"Large\"></n-radio></n-radio-group>",
    },
    {
      id: "with-legend",
      title: "With fieldset legend",
      group: "Composition",
      props: { label: "Notification frequency", value: "daily" },
      html: "<fieldset class=\"field-set\"><legend class=\"field-legend\">Notification frequency</legend><div class=\"radio-group\" role=\"radiogroup\" aria-label=\"Notification frequency\" data-orientation=\"vertical\"><label class=\"radio-field\"><span class=\"radio\" data-unchecked><input class=\"radio__native\" type=\"radio\" name=\"freq\" value=\"instant\" aria-checked=\"false\" tabindex=\"-1\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Instant</span></label><label class=\"radio-field\"><span class=\"radio\" data-checked><input class=\"radio__native\" type=\"radio\" name=\"freq\" value=\"daily\" checked aria-checked=\"true\" tabindex=\"0\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-checked></span></span></span><span class=\"radio-label\">Daily digest</span></label><label class=\"radio-field\"><span class=\"radio\" data-unchecked><input class=\"radio__native\" type=\"radio\" name=\"freq\" value=\"weekly\" aria-checked=\"false\" tabindex=\"-1\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-label\">Weekly digest</span></label></div></fieldset>",
      webComponentHtml: "<fieldset class=\"field-set\"><legend class=\"field-legend\">Notification frequency</legend><n-radio-group label=\"Notification frequency\" name=\"freq\" value=\"daily\"><n-radio value=\"instant\" label=\"Instant\"></n-radio><n-radio value=\"daily\" label=\"Daily digest\"></n-radio><n-radio value=\"weekly\" label=\"Weekly digest\"></n-radio></n-radio-group></fieldset>",
    },
    {
      id: "question",
      title: "Question and description",
      group: "Content roles",
      props: { legend: "Which plan fits your team?", description: "You can change plans at any time.", value: "pro" },
      previewCustomElement: true,
      html: "<n-radio-group legend=\"Which plan fits your team?\" description=\"You can change plans at any time.\" name=\"plan-question\" value=\"pro\"><n-radio value=\"free\" label=\"Free\" description=\"For individuals.\"></n-radio><n-radio value=\"pro\" label=\"Pro\" description=\"For growing teams.\"></n-radio></n-radio-group>",
      webComponentHtml: "<n-radio-group legend=\"Which plan fits your team?\" description=\"You can change plans at any time.\" name=\"plan-question\" value=\"pro\"><n-radio value=\"free\" label=\"Free\" description=\"For individuals.\"></n-radio><n-radio value=\"pro\" label=\"Pro\" description=\"For growing teams.\"></n-radio></n-radio-group>",
    },
    {
      id: "card",
      title: "Card options",
      group: "Variant",
      props: { label: "Plan", value: "pro", kind: "card" },
      html: "<div class=\"radio-group\" role=\"radiogroup\" aria-label=\"Plan\" data-orientation=\"vertical\" data-kind=\"card\"><label class=\"radio-field\" data-kind=\"card\"><span class=\"radio\" data-unchecked><input class=\"radio__native\" type=\"radio\" name=\"plan\" value=\"starter\" aria-checked=\"false\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-unchecked></span></span></span><span class=\"radio-content\"><span class=\"radio-label\">Starter</span><span class=\"radio-description\">For individuals and small teams.</span></span></label><label class=\"radio-field\" data-kind=\"card\"><span class=\"radio\" data-checked><input class=\"radio__native\" type=\"radio\" name=\"plan\" value=\"pro\" checked aria-checked=\"true\"><span class=\"radio__ring\" aria-hidden=\"true\"><span class=\"radio__indicator\" data-checked></span></span></span><span class=\"radio-content\"><span class=\"radio-label\">Pro</span><span class=\"radio-description\">For businesses with higher demands.</span></span></label></div>",
      webComponentHtml: "<n-radio-group label=\"Plan\" name=\"plan\" value=\"pro\" kind=\"card\"><n-radio value=\"starter\" label=\"Starter\" description=\"For individuals and small teams.\"></n-radio><n-radio value=\"pro\" label=\"Pro\" description=\"For businesses with higher demands.\"></n-radio></n-radio-group>",
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand" },
      html: "<n-radio-group appearance=\"brand\" label=\"Plan\" value=\"team\"><n-radio label=\"Personal\" value=\"personal\"></n-radio><n-radio label=\"Team\" value=\"team\"></n-radio></n-radio-group>",
      webComponentHtml: "<n-radio-group appearance=\"brand\" label=\"Plan\" value=\"team\"><n-radio label=\"Personal\" value=\"personal\"></n-radio><n-radio label=\"Team\" value=\"team\"></n-radio></n-radio-group>",
    },
  ],
});

void radioGroupRecipe;

let radioGroupIdCounter = 0;

export class NRadioGroup extends NanaosElement {
  static readonly tag = "n-radio-group";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property() slots: string = "";
  @property({ type: Boolean }) compact: boolean = false;
  @property({ type: Boolean }) choice: boolean = true;
  @property() emphasis: "base" | "dim1" | "dim2" | "dim3" = "base";
  @property({ attribute: "border-radius" }) borderRadius?: "0" | "8" | "16" | "24" | "32" | "800";
  @property() accessory: "none" | "start" | "end" | "both" = "start";
  @property({ attribute: "start-accessory-vertical-align" }) startAccessoryVerticalAlign: "start" | "center" | "end" = "center";
  @property({ attribute: "end-accessory-vertical-align" }) endAccessoryVerticalAlign: "start" | "center" | "end" = "center";
  @property() width: "full" | "content" = "full";
  @property({ attribute: "divider-style" }) dividerStyle: "solid" | "dashed" | "none" = "none";
  @property({ reflect: true }) truncate: RadioGroupTruncate = "none";
  @property({ attribute: "reorder-handle" }) reorderHandle: "none" | "invisible" | "auto-hide" | "visible" = "none";
  @property({ attribute: "reorder-style" }) reorderStyle: "live" | "indicator" = "live";
  /** List rows only: the dots of the line where a held row will land (Drop place). */
  @property({ attribute: "drop-dot", reflect: true }) dropDot: "start" | "both" | "none" = "start";
  @property() label = "Radio group";
  @property() legend = "";
  @property() description = "";
  @property({ reflect: true }) name = "";
  @property({ reflect: true }) value = "";
  @property({ reflect: true }) orientation: RadioGroupOrientation = "vertical";
  @property({ reflect: true }) kind: RadioGroupKind = "base";
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, reflect: true }) required = false;
  @property({ type: Boolean, reflect: true }) invalid = false;

  private ownedRowProps = new Set<string>();
  private inspectedRowProps = false;
  // Size is not forwarded: the group's size is its options' context.
  private rowAttributes = {"slots": "slots", "compact": "compact", "choice": "choice", "emphasis": "emphasis", "borderRadius": "border-radius", "accessory": "accessory", "startAccessoryVerticalAlign": "start-accessory-vertical-align", "endAccessoryVerticalAlign": "end-accessory-vertical-align", "width": "width", "dividerStyle": "divider-style", "truncate": "truncate", "reorderHandle": "reorder-handle", "reorderStyle": "reorder-style", "dropDot": "drop-dot"} as const;

  protected rowPropsChanged(_value: unknown, _previous: unknown, name: string): void {
    this.ownedRowProps.add(name);
    this.syncHost();
    this.syncChildren();
  }

  private forwardRowProps(radio: HTMLElement): void {
    if (this.normalizedKind() !== "list" || !radio.matches("n-radio")) return;
    const values = this as unknown as Record<string, unknown>;
    for (const [name,attribute] of Object.entries(this.rowAttributes)) {
      if (!this.ownedRowProps.has(name)) continue;
      if (name === "borderRadius" && values[name] == null) {
        radio.removeAttribute(attribute);
        continue;
      }
      const value = name === "truncate" ? this.normalizedTruncate() : String(values[name]);
      if (radio.getAttribute(attribute) !== value) radio.setAttribute(attribute, value);
    }
  }

  private normalizedTruncate(): RadioGroupTruncate {
    return (RADIO_GROUP_TRUNCATES as readonly string[]).includes(this.truncate) ? this.truncate : "none";
  }

  private groupId = `n-radio-group-${++radioGroupIdCounter}`;
  private legendElement: HTMLElement | null = null;
  private descriptionElement: HTMLElement | null = null;
  private ariaReferences = new OwnedAriaReferences();
  private ownedAriaLabel: string | null = null;
  private partObserver: MutationObserver | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.inspectedRowProps) {
      this.inspectedRowProps = true;
      const defaults: Record<string, unknown> = {slots: "", compact: false, choice: true, emphasis: "base", borderRadius: undefined, accessory: "start", startAccessoryVerticalAlign: "center", endAccessoryVerticalAlign: "center", width: "full", dividerStyle: "none", truncate: "none", reorderHandle: "none", reorderStyle: "live", dropDot: "start"};
      const current = this as unknown as Record<string, unknown>;
      for (const [name,attribute] of Object.entries(this.rowAttributes)) if (this.host.hasAttribute(attribute) || current[name] !== defaults[name]) this.ownedRowProps.add(name);
    }
    this.syncHost();
    this.observeParts();
    this.host.addEventListener("click", this.handleClick);
    this.host.addEventListener("keydown", this.handleKeyDown, true);
    this.host.addEventListener("radio-change", this.handleRadioChange as EventListener);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.partObserver?.disconnect();
    this.partObserver = null;
    this.host.removeEventListener("click", this.handleClick);
    this.host.removeEventListener("keydown", this.handleKeyDown, true);
    this.host.removeEventListener("radio-change", this.handleRadioChange as EventListener);
  }

  // Watchers run before the render they cause (never on the first one);
  // syncHost runs before every render, which covers its own watched props.
  protected override willUpdate(changed: PropertyValues<this>): void {
    if (this.hasUpdated) {
      const values = this as unknown as Record<string, unknown>;
      for (const name of Object.keys(this.rowAttributes)) {
        if (changed.has(name as keyof NRadioGroup)) this.rowPropsChanged(values[name], changed.get(name as keyof NRadioGroup), name);
      }
      if (changed.has("name") || changed.has("value")) this.syncChildren();
    }
    this.syncHost();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.syncChildren();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncChildren();
  }

  render() {
    return this.movesRows() && !this.disabled
      ? reorderDialogButton(this.host, () => this.radios().filter(row => row.hasAttribute("data-reorder-item") && row.closest("n-radio-group") === this.host))
      : nothing;
  }

  protected syncHost(): void {
    this.host.classList.add("radio-group");
    this.host.dataset.appearance = this.appearance === "brand" ? "brand" : "neutral";
    // An omitted size writes no marker: the options read the context, else 16.
    const size = this.size == null ? undefined : ["14", "16", "18"].includes(this.size) ? this.size : "16";
    if (size === undefined) delete this.host.dataset.size;
    else this.host.dataset.size = size;
    this.syncAppearance();
    this.host.setAttribute("role", "radiogroup");
    this.syncQuestion();
    if (this.label && !contentText(this.legend) && !this.host.hasAttribute("aria-label") && !this.host.hasAttribute("aria-labelledby")) {
      this.host.setAttribute("aria-label", this.label);
      this.ownedAriaLabel = this.label;
    }
    this.host.setAttribute("data-orientation", this.normalizedOrientation());
    this.host.setAttribute("data-kind", this.normalizedKind());
    this.host.toggleAttribute("data-disabled", this.disabled);
    this.host.toggleAttribute("data-invalid", this.invalid);
    if (this.normalizedKind() === "list") {
      this.host.toggleAttribute("data-choice", this.choice);
      this.host.setAttribute("data-divider-style", ["solid", "dashed", "none"].includes(this.dividerStyle) ? this.dividerStyle : "none");
      this.host.setAttribute("data-width", this.width === "content" ? "content" : "full");
      this.host.setAttribute("data-reorder-handle", this.normalizedReorderHandle());
      this.host.setAttribute("data-reorder-style", this.reorderStyle === "indicator" ? "indicator" : "live");
      if (this.normalizedReorderHandle() !== "none") initReorderHandleBehavior();
    } else {
      for (const attribute of ["data-choice", "data-divider-style", "data-width", "data-reorder-handle", "data-reorder-style"]) this.host.removeAttribute(attribute);
    }
  }

  protected syncChildren(): void {
    const radios = this.radios();
    if (radios.length === 0) return;
    let selectedIndex = -1;
    radios.forEach((radio, index) => {
      const radioValue = this.radioValue(radio);
      const isSelected = radioValue !== "" && radioValue === this.value;
      this.setRadioChecked(radio, isSelected);
      if (radio.tagName.toLowerCase() === "n-radio") {
        radio.setAttribute("kind", this.normalizedKind());
      } else {
        radio.setAttribute("data-kind", this.normalizedKind());
      }
      this.forwardRowProps(radio);
      if (this.name) radio.setAttribute("name", this.name);
      if (this.invalid) radio.setAttribute("invalid", "");
      else radio.removeAttribute("invalid");
      if (this.disabled) radio.setAttribute("disabled", "");
      if (isSelected) selectedIndex = index;
    });
    const focusIndex = selectedIndex >= 0 ? selectedIndex : this.firstEnabledIndex(radios);
    radios.forEach((radio, index) => this.setRadioTabIndex(radio, index === focusIndex));
    if (this.movesRows()) refreshReorderHandlePositions();
  }

  // Question frame (placement amended): the legend and
  // description are owned light-DOM parts, created only for non-blank values.
  // The consumer's radios are never moved; the legend stays first and the
  // description stays directly after it, above the options.
  private syncQuestion(): void {
    const legend = contentText(this.legend);
    const description = contentText(this.description);
    this.legendElement = this.ownedPart(this.legendElement, legend, "radio-group__legend", `${this.groupId}-legend`);
    this.descriptionElement = this.ownedPart(this.descriptionElement, description, "radio-group__description", `${this.groupId}-description`);
    this.placeParts();
    if (legend && this.ownedAriaLabel !== null) {
      // A visible legend replaces the aria-label fallback this group wrote.
      if (this.host.getAttribute("aria-label") === this.ownedAriaLabel) this.host.removeAttribute("aria-label");
      this.ownedAriaLabel = null;
    }
    this.ariaReferences.sync(this.host, {
      "aria-labelledby": [legend && this.legendElement?.id],
      "aria-describedby": [description && this.descriptionElement?.id],
    });
  }

  private ownedPart(current: HTMLElement | null, text: string, className: string, id: string): HTMLElement | null {
    if (!text) {
      current?.remove();
      return null;
    }
    const part = current ?? this.host.ownerDocument.createElement("div");
    part.className = className;
    part.id = id;
    if (part.textContent !== text) part.textContent = text;
    return part;
  }

  private placeParts(): void {
    const legend = this.legendElement;
    const description = this.descriptionElement;
    if (legend && this.host.firstElementChild !== legend) this.host.prepend(legend);
    if (!description) return;
    // The description is the legend's help: it follows the legend when one is
    // rendered and otherwise opens the group.
    const anchor = legend?.parentElement === this.host ? legend : null;
    if (anchor) {
      if (anchor.nextElementSibling !== description) anchor.after(description);
    } else if (this.host.firstElementChild !== description) {
      this.host.prepend(description);
    }
  }

  private observeParts(): void {
    if (this.partObserver || typeof MutationObserver === "undefined") return;
    this.partObserver = new MutationObserver(() => {
      this.placeParts();
      this.syncAppearance();
      this.syncChildren();
    });
    this.partObserver.observe(this.host, { childList: true, subtree: true });
  }

  // A group appearance is deliberately forwarded through each Radio API;
  // inherited colors alone cannot override a Radio's neutral default.
  private syncAppearance(): void {
    const appearance = this.appearance === "brand" ? "brand" : "neutral";
    for (const radio of this.host.querySelectorAll<HTMLElement>("n-radio, .radio-field")) {
      if (radio.closest("n-radio-group") !== (this.host as HTMLElement) || radio.closest("n-radio") && !radio.matches("n-radio")) continue;
      const attribute = radio.matches("n-radio") ? "appearance" : "data-appearance";
      if (radio.getAttribute(attribute) !== appearance) radio.setAttribute(attribute, appearance);
    }
  }

  private normalizedOrientation(): RadioGroupOrientation {
    return ORIENTATIONS.includes(this.orientation) ? this.orientation : "vertical";
  }

  private normalizedKind(): RadioGroupKind {
    return this.kind === "card" || this.kind === "list" ? this.kind : "base";
  }

  private radios(): HTMLElement[] {
    return Array.from(
      this.host.querySelectorAll<HTMLElement>(
        "n-radio, :scope > .radio-field, :scope > * > .radio-field",
      ),
    )
      .filter((node) => this.host.contains(node))
      .filter((node) => node.tagName.toLowerCase() === "n-radio" || !node.closest("n-radio"));
  }

  private isRadioDisabled(radio: HTMLElement): boolean {
    if (radio.hasAttribute("disabled") || radio.hasAttribute("data-disabled")) return true;
    const input = this.nativeInput(radio);
    return Boolean(input?.disabled);
  }

  private isRadioReadonly(radio: HTMLElement): boolean {
    if (radio.hasAttribute("read-only") || radio.hasAttribute("data-readonly")) return true;
    const input = this.nativeInput(radio);
    return input?.getAttribute("aria-readonly") === "true";
  }

  private firstEnabledIndex(radios: HTMLElement[]): number {
    const found = radios.findIndex((radio) => !this.isRadioDisabled(radio));
    return found === -1 ? 0 : found;
  }

  private nativeInput(radio: HTMLElement): HTMLInputElement | null {
    if (radio.matches(".radio-field")) return radio.querySelector<HTMLInputElement>(".radio__native");
    return radio.querySelector<HTMLInputElement>(".radio__native");
  }

  private setRadioChecked(radio: HTMLElement, checked: boolean): void {
    if (radio.tagName.toLowerCase() === "n-radio") {
      (radio as unknown as { checked: boolean }).checked = checked;
      return;
    }
    const root = radio.querySelector<HTMLElement>(".radio");
    const indicator = radio.querySelector<HTMLElement>(".radio__indicator");
    const input = this.nativeInput(radio);
    root?.toggleAttribute("data-checked", checked);
    root?.toggleAttribute("data-unchecked", !checked);
    indicator?.toggleAttribute("data-checked", checked);
    indicator?.toggleAttribute("data-unchecked", !checked);
    if (input) {
      input.checked = checked;
      input.setAttribute("aria-checked", String(checked));
    }
  }

  private setRadioTabIndex(radio: HTMLElement, focusable: boolean): void {
    const input = this.nativeInput(radio);
    if (!input) return;
    input.tabIndex = focusable ? 0 : -1;
  }

  private radioValue(radio: HTMLElement, fallback = ""): string {
    const prop = (radio as unknown as { value?: string }).value;
    return radio.getAttribute("value") || this.nativeInput(radio)?.value || prop || fallback;
  }

  private clickedRadio(event: Event): HTMLElement | null {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || target.closest("[data-reorder-handle-control]")) return null;
    const owner = target.closest("n-radio-group");
    if (owner && owner !== (this.host as HTMLElement)) return null;
    const wcRadio = target.closest<HTMLElement>("n-radio");
    if (wcRadio && this.host.contains(wcRadio)) return wcRadio;
    const staticRadio = target.closest<HTMLElement>(".radio-field");
    return staticRadio && this.host.contains(staticRadio) ? staticRadio : null;
  }

  private selectRadio(radio: HTMLElement, value = this.radioValue(radio)): void {
    if (!value) return;
    const previousValue = this.value;
    this.value = value;
    this.syncChildren();
    if (value === previousValue) return;
    const radios = this.radios();
    const index = radios.indexOf(radio);
    this.emit<RadioGroupChangeDetail>("radio-group-change", { value: this.value, index });
  }

  private clearRadio(radio: HTMLElement, value = this.radioValue(radio)): void {
    if (!value || value !== this.value) return;
    this.value = "";
    this.syncChildren();
    const radios = this.radios();
    const index = radios.indexOf(radio);
    this.emit<RadioGroupChangeDetail>("radio-group-change", { value: this.value, index });
  }

  private normalizedReorderHandle(): "none" | "invisible" | "auto-hide" | "visible" {
    return this.reorderHandle === "invisible" || this.reorderHandle === "auto-hide" || this.reorderHandle === "visible" ? this.reorderHandle : "none";
  }

  // Only list rows move, and only when reorder-handle says what is grabbed.
  private movesRows(): boolean {
    return this.normalizedKind() === "list" && this.normalizedReorderHandle() !== "none";
  }

  private handleClick = (event: MouseEvent): void => {
    const radio = this.clickedRadio(event);
    if (!radio || this.isRadioDisabled(radio) || this.isRadioReadonly(radio)) return;
    if (this.normalizedKind() !== "base") this.selectRadio(radio);
    else this.clearRadio(radio);
  };

  private handleRadioChange = (event: Event): void => {
    const detail = (event as CustomEvent<{ checked: boolean; value: string }>).detail;
    const target = event.target as HTMLElement | null;
    if (!target || !this.host.contains(target) || !detail) return;
    if (!detail.checked) return;
    this.selectRadio(target, detail.value);
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    const orientation = this.normalizedOrientation();
    if (orientation === "vertical" && (event.key === "ArrowLeft" || event.key === "ArrowRight")) return;
    if (orientation === "horizontal" && (event.key === "ArrowUp" || event.key === "ArrowDown")) return;
    // Focusable non-radio content inside a row (for example a pin Toggle)
    // keeps its own keys; only radios and the group itself move selection.
    const origin = event.target as Element | null;
    if (origin?.closest("[data-reorder-handle-control]")) return;
    if (origin && origin !== this.host && !this.radios().some((radio) => radio.contains(origin))) return;
    // Alt with an arrow key moves the focused row of a list whose rows move
    // (the shared Reorder Handle capability); it never changes the choice. At
    // an end nothing moves and the key does nothing.
    if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown") && this.movesRows()) {
      const row = origin ? this.radios().find((radio) => radio.contains(origin)) : undefined;
      if (row) {
        event.preventDefault();
        moveReorderHandleItem(row, event.key === "ArrowDown" ? 1 : -1);
        return;
      }
    }
    const radios = this.radios().filter((radio) => !this.isRadioDisabled(radio));
    if (radios.length === 0) return;
    const active = document.activeElement;
    const currentIndex = radios.findIndex((radio) => radio === active || radio.contains(active));
    const rtl = getComputedStyle(this.host).direction === "rtl";
    const forwardKey = orientation === "horizontal" ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
    const backwardKey = orientation === "horizontal" ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
    let nextIndex = currentIndex;
    if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = radios.length - 1;
    else if (event.key === forwardKey) nextIndex = currentIndex >= 0 ? (currentIndex + 1) % radios.length : 0;
    else if (event.key === backwardKey) nextIndex = currentIndex >= 0 ? (currentIndex - 1 + radios.length) % radios.length : radios.length - 1;
    event.preventDefault();
    const target = radios[nextIndex];
    this.selectRadio(target);
    const input = this.nativeInput(target);
    input?.focus();
  };
}
