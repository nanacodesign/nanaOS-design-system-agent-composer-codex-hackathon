import { html, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots, snapshotAuthoredChildNodes } from "../axes/content-slots";

const TOGGLE_SURFACES = ["outlined", "filled", "transparent"] as const;
const TOGGLE_SIZES = ["14", "16", "18"] as const;
const TOGGLE_MARK_KINDS = ["icon", "number", "tag"] as const;
const TOGGLE_SHAPES = ["rectangle", "round"] as const;

export type ToggleSurface = (typeof TOGGLE_SURFACES)[number];
export type ToggleSize = (typeof TOGGLE_SIZES)[number];
type ToggleMarkKind = (typeof TOGGLE_MARK_KINDS)[number];
export type ToggleShape = (typeof TOGGLE_SHAPES)[number];

export type ToggleChangeDetail = {
  pressed: boolean;
  previousPressed: boolean;
};

const toggleRecipe = defineRecipe({
  name: "Toggle",
  slug: "toggle",
  reconciliation: {
    signals: ["toggle-button", "togglebutton", "pressed-button"],
  },
  tag: "n-toggle",
  description: "A two-state button that can be on or off.",
  version: "3.0.0",
  source: "src/components/toggle/toggle.recipe.ts",
  summary:
    "Pressed-state button with optional leading and trailing marks.",
  props: [
    { name: "label", type: "string", default: "Toggle", description: "Visible label and accessible name." },
    { name: "slots", type: "string", default: "", description: "Space-separated content selection: label, start-icon, end-icon, start-number, end-number, start-tag, end-tag. Omitted or blank shows the label only. A selected edge shows its payload prop, or its authored start or end slot content when the payload is empty. Keep label or aria-label as the accessible name when the visible label is omitted." },
    { name: "pressed", type: "boolean", default: false, description: "Current pressed state." },
    { name: "disabled", type: "boolean", default: false, description: "Disable user interaction." },
    { name: "surface", type: ["outlined", "filled", "transparent"], default: "filled", description: "Surface treatment. Uses filled by default, outlined for a bordered treatment, and transparent for a frame that only paints on hover, active, and pressed." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Typography-anchored size axis with minimum frames 32/40/44 and icon-only glyphs 20/20/24. Labeled icons follow the text size; the frame can grow under text zoom. An omitted size follows the nearest size context, else 16." },
    { name: "shape", type: ["rectangle", "round"], default: "rectangle", description: "Shape axis for the toggle frame." },
    { name: "startIcon", type: "string", default: "", description: "Leading Material Symbols ligature, shown when slots includes start-icon." },
    { name: "startNumber", type: "string", default: "", description: "Leading compact count, shown when slots includes start-number." },
    { name: "startTag", type: "string", default: "", description: "Leading passive tag text, shown when slots includes start-tag." },
    { name: "endIcon", type: "string", default: "", description: "Trailing Material Symbols ligature, shown when slots includes end-icon." },
    { name: "endNumber", type: "string", default: "", description: "Trailing compact count, shown when slots includes end-number." },
    { name: "endTag", type: "string", default: "", description: "Trailing passive tag text, shown when slots includes end-tag." },
  ],
  contentSlots: {
    values: ["label", "start-icon", "end-icon", "start-number", "end-number", "start-tag", "end-tag"],
    defaults: ["label"],
    exclusive: [["start-icon", "start-number", "start-tag"], ["end-icon", "end-number", "end-tag"]],
    singleWhenLabelHidden: true,
  },
  variants: {
    surface: ["outlined", "filled", "transparent"],
    size: ["14", "16", "18"],
    shape: ["rectangle", "round"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "labelTypography",
    relations: {
      labelTypography: {
        kind: "typography-style",
        family: "label",
        progression: "strict",
        values: {
          "14": "label-14-style",
          "16": "label-16-style",
          "18": "label-18-style",
        },
      },
      frameDimension: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "14": "--dimension-32",
          "16": "--dimension-40",
          "18": "--dimension-44",
        },
        note: "Minimum visible frame; text zoom can grow it without clipping the label or mark.",
      },
      iconOnlyDimension: {
        kind: "semantic-token",
        family: "dimension",
        progression: "nondecreasing",
        values: {
          "14": "--dimension-20",
          "16": "--dimension-20",
          "18": "--dimension-24",
        },
        note: "Icon-only glyphs share dimension-20 at sizes 14 and 16; size 18 uses dimension-24. Icons beside a visible label retain the label typography scale.",
      },
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: {
          "14": "--border-radius-6",
          "16": "--border-radius-8",
          "18": "--border-radius-8",
        },
        note: "Rectangle frames share border-radius-8 at sizes 16 and 18; round keeps its pill or circular shape.",
      },
      inlinePadding: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20",
        },
      },
      markEdgePadding: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-8",
          "16": "--spacing-12",
          "18": "--spacing-16",
        },
      },
    },
    invariants: {
      activationTarget: "--target-size-32",
      markVariants: "Mark-edge values are conditional; number marks retain their roomy padding. A single icon without a visible label omits padding and keeps a square minimum frame.",
      tagMark: "A tag mark is a fixed Tag 14 pill in label-12 at every size.",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the toggle: label type, frame, radius, padding and icon-only glyph",
      markers: ['.toggle[data-size="{size}"]'],
    },
  },
  defaults: {
    label: "Toggle",
    slots: "",
    pressed: "false",
    disabled: "false",
    surface: "filled",
    size: "16",
    shape: "rectangle",
    startIcon: "",
    startNumber: "",
    startTag: "",
    endIcon: "",
    endNumber: "",
    endTag: "",
  },
  playgroundModes: [
    { value: "single", label: "Single" },
    { value: "group", label: "Group" },
  ],
  slots: [
    {
      name: "default",
      description: "Optional replacement label content.",
      className: "toggle__label",
      element: "span",
    },
    {
      name: "start",
      description: "Optional authored leading mark, shown when slots selects a start mark and its payload prop is empty. Use .toggle__mark for custom content.",
      className: "toggle__mark",
      element: "span",
    },
    {
      name: "end",
      description: "Optional authored trailing mark, shown when slots selects an end mark and its payload prop is empty. Use .toggle__mark for custom content.",
      className: "toggle__mark",
      element: "span",
    },
  ],
  tokens: {},
  states: ["default", "hover", "focus-visible", "active", "pressed", "disabled", "start-mark", "end-mark"],
  capabilities: {
    surface: {
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        states: ["default", "pressed", "hover", "active", "disabled"],
        selection: "aria-pressed=true or data-pressed is persistent selection; :active is transient pressing. Disabled pressed controls retain a selected keyline.",
      },
    },
    interaction: {
      nativeControl: "button",
      keyboard: ["Enter", "Space"],
      event: "toggle-change",
      stateSync: ["aria-pressed", "aria-label", "data-pressed", "data-disabled", "data-size", "data-start-mark", "data-end-mark"],
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Toggle renders a native button.",
      "aria-pressed mirrors the pressed state.",
      "Pressed state is exposed with data-pressed.",
      "Icon marks are decorative and hidden from assistive technology; number and tag marks remain visible text.",
      "When slots omits the visible label, its authored content or label prop remains available to assistive technology. An explicit aria-label can override that name. An empty selected mark falls back to the visible label.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "button.Enter": "Toggle pressed state.",
      "button.Space": "Toggle pressed state.",
    },
  },
  semantics: {
    root: {
      element: "button",
      class: "toggle",
      requiredAttributes: ["type='button'", "aria-pressed", "data-size"],
    },
    icon: {
      element: "span",
      class: "toggle__mark toggle__icon icon",
      requiredAttributes: ["aria-hidden='true'"],
    },
    mark: {
      element: "span",
      class: "toggle__mark",
    },
    label: {
      element: "span",
      class: "toggle__label",
    },
  },
  runtime: {
    module: "src/components/toggle/toggle.js",
    autoInitSelector: ".toggle",
    attributes: {
      "data-pressed": "Presence attribute for the pressed state.",
      "data-size": "Visual size. Use 14, 16, or 18.",
      "data-start-mark": "Leading mark kind when present. Use icon, number, or tag.",
      "data-end-mark": "Trailing mark kind when present. Use icon, number, or tag.",
      "data-toggle-static": "Set to true for non-interactive visual specimens.",
    },
    events: {
      "toggle-change": "Bubbles after user or API state changes with detail { pressed, previousPressed }.",
    },
  },
  packageTypes: ["ToggleSurface", "ToggleSize", "ToggleShape", "ToggleChangeDetail"],
  constraints: [
    "An icon-only Toggle's frame is a documented input a composition sets on the host or an ancestor with tokens: --toggle-block-size (its height), --toggle-inline-size (its width), --toggle-border-radius (its corner) and --toggle-icon-only-size (its glyph); unset, the square frame, corner and glyph of its size stay. A notes app's selection menu sets the height to --dimension-28 for Notion's 32 x 28 controls; the Rich Text Editor's code bar sets 24 x 24, a 4 corner and a 16 glyph for Notion's; the target stays at least 24 x 24 (WCAG 2.5.8).",
    "Use Toggle for a single button that can be pressed or unpressed; use Switch for settings that are checked or unchecked.",
    "Use Binary Selector for one button that switches between exactly two named values such as language, theme, or audience.",
    "Boolean pressed state uses aria-pressed plus data-pressed presence attributes.",
    "Surface State owns hover, active, and pressed paint. Outlined rest uses border-a08 and background-default; filled and transparent retain their resting surfaces. Pressed uses border-a20 with background-dim2 in both themes; hover and active change only the fill. Disabled pressed toggles retain their keyline because Toggle has no checkmark.",
    "Start and end marks are passive. Use icon props for Material Symbols glyphs, number props for compact counts, tag props for short metadata, or named slots for authored content.",
    "The slots selection controls content presence without changing mark payloads. Each edge accepts one mark; omitting label permits only one mark. Blank or omitted slots shows the label only.",
    "Icons render through the Material Symbols .icon class; no inline SVG or lucide markup.",
    "Components reference semantic tokens only - never primitives.",
  ],
  events: [
    { name: "toggle-change", detail: "{ pressed: boolean; previousPressed: boolean }", description: "Fires when the toggle pressed state changes." },
  ],
  examples: [
    {
      id: "slots-start-icon",
      title: "Label and start icon",
      previewLabel: "label start-icon",
      group: "Slots",
      props: { slots: "label start-icon", label: "Bookmark", startIcon: "bookmark" },
      html: '<button class="toggle toggle--filled" type="button" aria-pressed="false" data-size="16" data-slots="label start-icon" data-start-mark="icon"><span class="toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon" aria-hidden="true">bookmark</span><span class="toggle__label">Bookmark</span></button>',
      webComponentHtml: '<n-toggle slots="label start-icon" label="Bookmark" start-icon="bookmark"></n-toggle>',
    },
    {
      id: "slots-both-marks",
      title: "Label, start icon, and end tag",
      previewLabel: "label start-icon end-tag",
      group: "Slots",
      props: { slots: "label start-icon end-tag", label: "Rule", startIcon: "filter_alt", endTag: "AND" },
      html: '<button class="toggle toggle--filled" type="button" aria-pressed="false" data-size="16" data-slots="label start-icon end-tag" data-start-mark="icon" data-end-mark="tag"><span class="toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon" aria-hidden="true">filter_alt</span><span class="toggle__label">Rule</span><span class="toggle__mark toggle__mark--end toggle__mark--tag toggle__tag tag tag--14">AND</span></button>',
      webComponentHtml: '<n-toggle slots="label start-icon end-tag" label="Rule" start-icon="filter_alt" end-tag="AND"></n-toggle>',
    },
    {
      id: "slots-icon-only",
      title: "Icon only",
      previewLabel: "start-icon",
      group: "Slots",
      props: { slots: "start-icon", label: "Bookmark", startIcon: "bookmark" },
      html: '<button class="toggle toggle--filled toggle--icon-only" type="button" aria-pressed="false" data-size="16" data-slots="start-icon" data-label-hidden data-start-mark="icon"><span class="toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon" aria-hidden="true">bookmark</span><span class="toggle__label">Bookmark</span></button>',
      webComponentHtml: '<n-toggle slots="start-icon" label="Bookmark" start-icon="bookmark"></n-toggle>',
    },
    {
      id: "default",
      title: "Default",
      default: true,
      previewLabel: "surface=filled",
      group: "Toggle",
      props: { label: "Bookmark", surface: "filled" },
      html: "<button class=\"toggle toggle--filled\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label\">Bookmark</span></button>",
      webComponentHtml: "<n-toggle label=\"Bookmark\" surface=\"filled\"></n-toggle>",
    },
    {
      id: "filled",
      title: "Filled",
      previewLabel: "surface=filled",
      group: "Toggle",
      props: { slots: "label start-icon", label: "Italic", surface: "filled", startIcon: "format_italic" },
      html: "<button class=\"toggle toggle--filled\" type=\"button\" aria-pressed=\"false\" data-size=\"16\" data-slots=\"label start-icon\" data-start-mark=\"icon\"><span class=\"toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon\" aria-hidden=\"true\">format_italic</span><span class=\"toggle__label\">Italic</span></button>",
      webComponentHtml: "<n-toggle slots=\"label start-icon\" label=\"Italic\" surface=\"filled\" start-icon=\"format_italic\"></n-toggle>",
    },
    {
      id: "hover",
      title: "Hover",
      previewLabel: "state=hover",
      group: "State",
      props: { label: "Hover", surface: "outlined" },
      html: "<button class=\"toggle toggle--outlined is-hover\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label\">Hover</span></button>",
      webComponentHtml: "<n-toggle class=\"is-hover\" label=\"Hover\" surface=\"outlined\"></n-toggle>",
    },
    {
      id: "focus",
      title: "Focus",
      previewLabel: "state=focus",
      group: "State",
      props: { label: "Focus", surface: "outlined" },
      html: "<button class=\"toggle toggle--outlined is-focus\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label\">Focus</span></button>",
      webComponentHtml: "<n-toggle class=\"is-focus\" label=\"Focus\" surface=\"outlined\"></n-toggle>",
    },
    {
      id: "active",
      title: "Active",
      previewLabel: "state=active",
      group: "State",
      props: { label: "Active", surface: "outlined" },
      html: "<button class=\"toggle toggle--outlined is-active\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label\">Active</span></button>",
      webComponentHtml: "<n-toggle class=\"is-active\" label=\"Active\" surface=\"outlined\"></n-toggle>",
    },
    {
      id: "pressed",
      title: "Pressed",
      previewLabel: "state=pressed",
      group: "State",
      props: { slots: "label start-icon", label: "Bold", surface: "outlined", pressed: "true", startIcon: "format_bold" },
      html: "<button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"true\" data-pressed data-size=\"16\" data-slots=\"label start-icon\" data-start-mark=\"icon\"><span class=\"toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon\" aria-hidden=\"true\">format_bold</span><span class=\"toggle__label\">Bold</span></button>",
      webComponentHtml: "<n-toggle slots=\"label start-icon\" label=\"Bold\" surface=\"outlined\" start-icon=\"format_bold\" pressed></n-toggle>",
    },
    {
      id: "start-icon",
      title: "Start icon",
      previewLabel: "label start-icon",
      group: "Slots",
      props: { slots: "label start-icon", label: "Filter", startIcon: "filter_alt" },
      html: "<button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-size=\"16\" data-slots=\"label start-icon\" data-start-mark=\"icon\"><span class=\"toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon\" aria-hidden=\"true\">filter_alt</span><span class=\"toggle__label\">Filter</span></button>",
      webComponentHtml: "<n-toggle slots=\"label start-icon\" label=\"Filter\" surface=\"outlined\" start-icon=\"filter_alt\"></n-toggle>",
    },
    {
      id: "end-number",
      title: "End number",
      previewLabel: "label end-number",
      group: "Slots",
      props: { slots: "label end-number", label: "Filters", endNumber: "3" },
      html: "<button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-size=\"16\" data-slots=\"label end-number\" data-end-mark=\"number\"><span class=\"toggle__label\">Filters</span><span class=\"toggle__mark toggle__mark--end toggle__mark--number toggle__number\">3</span></button>",
      webComponentHtml: "<n-toggle slots=\"label end-number\" label=\"Filters\" surface=\"outlined\" end-number=\"3\"></n-toggle>",
    },
    {
      id: "end-tag",
      title: "End tag",
      previewLabel: "label end-tag",
      group: "Slots",
      props: { slots: "label end-tag", label: "Condition", endTag: "OR" },
      html: "<button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-size=\"16\" data-slots=\"label end-tag\" data-end-mark=\"tag\"><span class=\"toggle__label\">Condition</span><span class=\"toggle__mark toggle__mark--end toggle__mark--tag toggle__tag tag tag--14\">OR</span></button>",
      webComponentHtml: "<n-toggle slots=\"label end-tag\" label=\"Condition\" surface=\"outlined\" end-tag=\"OR\"></n-toggle>",
    },
    {
      id: "both-marks",
      title: "Start icon + tag",
      previewLabel: "label start-icon end-tag",
      group: "Slots",
      props: { slots: "label start-icon end-tag", label: "Rule", startIcon: "filter_alt", endTag: "AND" },
      html: "<button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-size=\"16\" data-slots=\"label start-icon end-tag\" data-start-mark=\"icon\" data-end-mark=\"tag\"><span class=\"toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon\" aria-hidden=\"true\">filter_alt</span><span class=\"toggle__label\">Rule</span><span class=\"toggle__mark toggle__mark--end toggle__mark--tag toggle__tag tag tag--14\">AND</span></button>",
      webComponentHtml: "<n-toggle slots=\"label start-icon end-tag\" label=\"Rule\" surface=\"outlined\" start-icon=\"filter_alt\" end-tag=\"AND\"></n-toggle>",
    },
    {
      id: "sizes",
      title: "Sizes",
      group: "Size",
      props: { label: "14", size: "14" },
      html: "<div class=\"toggle-demo-row\"><button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-size=\"14\"><span class=\"toggle__label\">14</span></button><button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label\">16</span></button><button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-size=\"18\"><span class=\"toggle__label\">18</span></button></div>",
      webComponentHtml: "<n-toggle label=\"14\" size=\"14\"></n-toggle><n-toggle label=\"16\" size=\"16\"></n-toggle><n-toggle label=\"18\" size=\"18\"></n-toggle>",
    },
    {
      id: "surface-transparent",
      title: "Transparent",
      previewLabel: "surface=transparent",
      group: "Toggle",
      props: { label: "Bookmark", surface: "transparent" },
      html: "<button class=\"toggle toggle--transparent\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label\">Bookmark</span></button>",
      webComponentHtml: "<n-toggle label=\"Bookmark\" surface=\"transparent\"></n-toggle>",
    },
    {
      id: "shape-rectangle",
      title: "Rectangle",
      previewLabel: "*shape=rectangle",
      group: "Shape",
      props: { label: "Rectangle", surface: "outlined", shape: "rectangle" },
      html: "<button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label\">Rectangle</span></button>",
      webComponentHtml: "<n-toggle label=\"Rectangle\" surface=\"outlined\" shape=\"rectangle\"></n-toggle>",
    },
    {
      id: "shape-round",
      title: "Round",
      previewLabel: "shape=round",
      group: "Shape",
      props: { label: "Round", surface: "outlined", shape: "round" },
      html: "<button class=\"toggle toggle--outlined toggle--round\" type=\"button\" aria-pressed=\"false\" data-size=\"16\"><span class=\"toggle__label\">Round</span></button>",
      webComponentHtml: "<n-toggle label=\"Round\" surface=\"outlined\" shape=\"round\"></n-toggle>",
    },
    {
      id: "disabled",
      title: "Disabled",
      previewLabel: "state=disabled",
      group: "State",
      props: { label: "Disabled", disabled: "true", surface: "outlined" },
      html: "<button class=\"toggle toggle--outlined\" type=\"button\" aria-pressed=\"false\" data-disabled data-size=\"16\" disabled><span class=\"toggle__label\">Disabled</span></button>",
      webComponentHtml: "<n-toggle label=\"Disabled\" surface=\"outlined\" disabled></n-toggle>",
    },
  ],
});

export class NToggle extends NanaosElement {
  static readonly tag = "n-toggle";

  @property() label = "Toggle";
  @property() slots?: string;
  @property({ type: Boolean, reflect: true }) pressed = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ reflect: true }) surface: ToggleSurface = "filled";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: ToggleSize;
  @property({ reflect: true }) shape: ToggleShape = "rectangle";
  @property() startIcon = "";
  @property() startNumber = "";
  @property() startTag = "";
  @property() endIcon = "";
  @property() endNumber = "";
  @property() endTag = "";

  private authoredContent: Node[] = [];

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.authoredContent = snapshotAuthoredChildNodes(this.host);
  }

  private normalizedSurface(): ToggleSurface {
    if (TOGGLE_SURFACES.includes(this.surface as ToggleSurface)) return this.surface as ToggleSurface;
    return toggleRecipe.defaults.surface as ToggleSurface;
  }

  /** An omitted size stays omitted, so no copy is written and CSS reads the context. */
  private normalizedSize(): ToggleSize | undefined {
    if (this.size == null) return undefined;
    if (TOGGLE_SIZES.includes(this.size as ToggleSize)) return this.size as ToggleSize;
    return toggleRecipe.defaults.size as ToggleSize;
  }

  private normalizedShape(): ToggleShape {
    if (TOGGLE_SHAPES.includes(this.shape as ToggleShape)) return this.shape as ToggleShape;
    return toggleRecipe.defaults.shape as ToggleShape;
  }

  private text(value: string): string {
    return String(value ?? "").trim();
  }

  private markValue(position: "start" | "end", kind: ToggleMarkKind): string {
    if (kind === "icon") return this.text(position === "start" ? this.startIcon : this.endIcon);
    if (kind === "number") return this.text(position === "start" ? this.startNumber : this.endNumber);
    return this.text(position === "start" ? this.startTag : this.endTag);
  }

  private resolvedMark(position: "start" | "end"): { kind: ToggleMarkKind; value: string } | null {
    const kind = this.selectedMark(position, this.selectedSlots());
    const value = kind ? this.markValue(position, kind) : "";
    return kind && value ? { kind, value } : null;
  }

  private hasSlottedMark(position: "start" | "end"): boolean {
    if (!this.selectedMark(position, this.selectedSlots())) return false;
    const children = new Set([...this.authoredContent, ...Array.from(this.host.childNodes)]);
    return Array.from(children).some((child) =>
      child.nodeType === 1 && this.host.contains(child) && (child as Element).getAttribute("slot") === position,
    );
  }

  /** Default-slot content (an element or non-blank text) replaces the label fallback. */
  private hasDefaultSlotContent(): boolean {
    return this.slotted().some((node) => node.nodeType === 1 || (node.nodeType === 3 && Boolean(node.textContent?.trim())));
  }

  /** A blank or omitted selection shows the recipe defaults. */
  private selectedSlots(): string[] {
    return resolveContentSlots(this.slots, toggleRecipe.contentSlots!) ?? [...toggleRecipe.contentSlots!.defaults];
  }

  private selectedMark(position: "start" | "end", slots: string[]): ToggleMarkKind | null {
    return TOGGLE_MARK_KINDS.find((kind) => slots.includes(`${position}-${kind}`)) ?? null;
  }

  private renderMark(position: "start" | "end") {
    const mark = this.resolvedMark(position);
    if (!mark) {
      return this.hasSlottedMark(position)
        ? html`<span class=${`toggle__slot toggle__slot--${position}`}>${this.slotted(position)}</span>`
        : null;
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

  private handleClick = (): void => {
    if (this.disabled) return;
    const previousPressed = this.pressed;
    this.pressed = !this.pressed;
    this.emit<ToggleChangeDetail>("toggle-change", { pressed: this.pressed, previousPressed });
  };

  private classes(): string {
    const shape = this.normalizedShape();
    // Surface renders as a class modifier; data-surface is reserved for
    // the elevation marker and must never carry a variant value.
    const classes = ["toggle", `toggle--${this.normalizedSurface()}`];

    // rectangle is the resting radius on .toggle itself, so only the non-base
    // shape carries a modifier. Raw .toggle markup and toggle-group
    // items stay valid without opting into a shape class.
    if (shape !== "rectangle") classes.push(`toggle--${shape}`);
    return classes.join(" ");
  }

  render() {
    const label = this.label || "Toggle";
    const start = this.renderMark("start");
    const end = this.renderMark("end");
    const slots = this.selectedSlots();
    const labelHidden = !slots.includes("label") && Boolean(start || end);
    const labelContent = this.hasDefaultSlotContent() ? this.slotted() : label;

    const startMarkAttr = start ? this.selectedMark("start", slots) ?? undefined : undefined;
    const endMarkAttr = end ? this.selectedMark("end", slots) ?? undefined : undefined;
    const iconOnly = labelHidden && (startMarkAttr === "icon" || endMarkAttr === "icon");

    return html`<button class=${`${this.classes()}${iconOnly ? " toggle--icon-only" : ""}`} type="button" ?disabled=${this.disabled} aria-pressed=${String(this.pressed)} aria-label=${ifDefined(labelHidden ? this.host.getAttribute("aria-label") || undefined : undefined)} data-pressed=${ifDefined(this.pressed ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-size=${ifDefined(this.normalizedSize())} data-slots=${slots.join(" ")} data-label-hidden=${ifDefined(labelHidden ? "" : undefined)} data-start-mark=${ifDefined(startMarkAttr)} data-end-mark=${ifDefined(endMarkAttr)} @click=${this.handleClick}>${start}<span class="toggle__label">${labelContent}</span>${end}</button>`;
  }
}
