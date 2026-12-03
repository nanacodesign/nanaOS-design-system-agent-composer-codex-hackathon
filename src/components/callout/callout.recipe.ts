import { nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { applyStartingStyleEnter } from "../../capabilities/motion/starting-style";
import { defineRecipe } from "../../capabilities/recipe";
import {
  CONTAINER_STYLE_FILLED_CAPABILITY,
  CONTAINER_STYLE_FILLED_VALUES,
  containerStyleAttributes,
} from "../../capabilities/surface/container-style";

type CalloutMessageTone = "note" | "success" | "warning" | "danger";
const CALLOUT_SIZES = ["14", "16", "18"] as const;
const CALLOUT_RADII = ["0", "4", "8", "12", "16", "24", "32"] as const;

const CALLOUT_MESSAGE_TONES: CalloutMessageTone[] = ["note", "success", "warning", "danger"];
type CalloutSurface = (typeof CONTAINER_STYLE_FILLED_VALUES)[number];
type CalloutSize = (typeof CALLOUT_SIZES)[number];
type CalloutRadius = (typeof CALLOUT_RADII)[number];

const calloutRecipe = defineRecipe({
  name: "Callout",
  slug: "callout",
  reconciliation: {
    signals: ["callout", "alert-box", "admonition", "notice", "banner"],
  },
  tag: "n-callout",
  description:
    "Contextual block with optional icon, heading, description, meta, and action for inline guidance, warnings, or confirmation.",
  version: "6.1.0",
  source: "src/components/callout/callout.recipe.ts",
  summary:
    "Grid composition with direct children (icon, heading, description, meta, action). Four message tones: note, success, warning, danger. surface is Container style's filled set: outlined, elevated, filled, and filled-hairline (the default); size values are 14, 16, and 18 with 16 as the default. The icon centers on the first line of the leading heading or description; meta sits one type step under the description. All slots optional. Motion capability uses @starting-style with instant reduced-motion fallback.",
  previewCss: `
[data-playground-id="callout-playground"] [data-playground-stage] {
  inline-size: min(var(--container-full), var(--container-600));
}

.callout-examples {
  display: grid;
  gap: var(--spacing-24);
  inline-size: min(var(--container-full), var(--container-600));
  margin-inline: auto;
  margin-block-start: var(--spacing-20);
}

.callout-examples__item {
  display: grid;
  gap: var(--spacing-8);
}

.callout-examples__item > .callout {
  justify-self: start;
}
  `,
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral keeps System note accents; brand uses Brand Primary for a note's border, icon, and title while keeping its System surface. Success, warning, and danger retain their Status colors." },
    {
      name: "messageTone",
      type: ["note", "success", "warning", "danger"],
      default: "note",
      description: "Visual tone for neutral guidance, success, warning, or danger messaging.",
    },
    {
      name: "surface",
      attribute: "surface",
      type: [...CONTAINER_STYLE_FILLED_VALUES],
      default: "filled-hairline",
      description: "Callout surface, Container style's filled set, shared with Card. filled-hairline is the default and draws the a10 hairline with no shadow, and in Dark paints the floating rung, as elevated does; outlined draws the a20 border; elevated adds the a10 hairline and the floating shadow; filled paints the same Surface background as outlined with a transparent border of the same width and no shadow. A filled success, warning or danger Callout paints its Status container.",
    },
    {
      name: "borderRadius",
      attribute: "border-radius",
      type: [...CALLOUT_RADII],
      default: "16",
      description: "Outer callout corner radius in pixels. Omitted uses 16 at every size, the block radius Code and Media use, so a Callout matches the blocks around it. An explicit value overrides it. Inside a Content Layout that sets a border-radius, the layout's value is painted.",
    },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size in pixels. Padding, internal spacing, and related anatomy follow the selected size." },
    { name: "toneText", type: "boolean", default: false, description: "Paints the description and meta in the message tone's Status colour too, beside the icon and title. Off, they keep the readable neutral ink. The note tone has no Status colour, so its text stays neutral." },
  ],
  sizeRelations: {
    "axis": "size",
    "anchor": "textTypography",
    "relations": {
      "titleTypography": {
        "kind": "typography-style",
        "family": "title",
        "progression": "strict",
        "values": { "14": "title-14-style", "16": "title-16-style", "18": "title-18-style" }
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
      metaTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: { "14": "body-12-style", "16": "body-14-style", "18": "body-16-style" },
        note: "Meta sits one type step under the description. The callout writes that step as the meta Tag's size context (14 at callout 16, 16 at callout 18), so an omitted Tag follows; at callout 14 the Tag is explicit 12, outside the context values.",
      },
      "inlinePadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20"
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
        }
      },
      "blockPadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20"
        }
      }
    },
    "invariants": {
      "activationTarget": "--target-size-32"
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the callout: icon, heading, description, meta and action spacing",
      markers: ['.callout[data-size="{size}"]'],
    },
  },
  variants: {
    appearance: ["neutral", "brand"],
    messageTone: ["note", "success", "warning", "danger"],
    surface: [...CONTAINER_STYLE_FILLED_VALUES],
    size: ["14", "16", "18"],
    borderRadius: [...CALLOUT_RADII],
  },
  defaults: {
    appearance: "neutral",
    messageTone: "note",
    surface: "filled-hairline",
    size: "16",
    borderRadius: "16",
    toneText: "false",
  },
  playgroundSlots: {
    values: ["icon", "heading", "description", "meta", "action"],
    defaults: ["icon", "heading", "description"],
    allowEmpty: true,
  },
  playgroundStage: {
    html: `<aside class="callout {{messageToneClass}}" data-container-surface="{{surface}}" data-surface data-appearance="{{appearance}}" data-size="{{size}}"{{#borderRadius}} data-radius="{{borderRadius}}"{{/borderRadius}}{{#toneText}} data-tone-text{{/toneText}} role="{{#messageToneClassCalloutDanger}}alert{{/messageToneClassCalloutDanger}}{{^messageToneClassCalloutDanger}}status{{/messageToneClassCalloutDanger}}">
{{#slotsIcon}}  <span class="callout__icon icon" aria-hidden="true">{{#messageToneClassCalloutNote}}info{{/messageToneClassCalloutNote}}{{#messageToneClassCalloutSuccess}}check{{/messageToneClassCalloutSuccess}}{{#messageToneClassCalloutWarning}}warning{{/messageToneClassCalloutWarning}}{{#messageToneClassCalloutDanger}}error{{/messageToneClassCalloutDanger}}</span>
{{/slotsIcon}}{{#slotsHeading}}  <h3 class="callout__title">{{heading}}</h3>
{{/slotsHeading}}{{#slotsDescription}}  <p class="callout__description">{{description}}</p>
{{/slotsDescription}}{{#slotsMeta}}  <span class="callout__meta"><n-tag size="{{#size14}}12{{/size14}}{{#size16}}14{{/size16}}{{#size18}}16{{/size18}}">{{metaText}}</n-tag></span>
{{/slotsMeta}}{{#slotsAction}}  <n-button class="callout__action" surface="filled" size="14" shape="rectangle" slots="label" label="{{actionText}}"></n-button>
{{/slotsAction}}</aside>`,
  },
  slots: [
    {
      name: "icon",
      description: "Optional leading slot. Use the Icon component via the .icon class and Material Symbols ligature text.",
      className: "callout__icon icon",
      element: "span",
    },
    {
      name: "heading",
      description: "Optional short heading. The consumer owns the wording and heading level.",
      className: "callout__title",
      element: "h3",
    },
    {
      name: "description",
      description: "Optional supporting body copy. The public slot name is description; no separate body slot exists.",
      className: "callout__description",
      element: "p",
    },
    {
      name: "meta",
      description: "Optional secondary context below the message: a date, source reference, or Tag. Text sits one type step under the description in dim1, or the tone's colour with toneText; a Tag passes the matching size (metaTypography). Meta names the position, not a required content type.",
      className: "callout__meta",
      element: "span",
    },
    {
      name: "action",
      description: "Optional trailing action using Button. The public slot name is action; Button owns its label, style, and behavior while .callout__action only positions it.",
      className: "button button--filled button--14 button--rectangle callout__action",
      element: "button",
    },
  ],
  tokens: {},
  states: ["default"],
  capabilities: {
    surface: {
      containerStyle: CONTAINER_STYLE_FILLED_CAPABILITY,
    },
    motion: {
      enter: "@starting-style",
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Add role='status' for non-urgent live regions.",
      "Add role='alert' for urgent live regions.",
      "Do not rely on color alone for meaning; heading or icon must carry the meaning textually.",
    ],
  },
  constraints: [
    "appearance=brand accents only note tone borders, icons, and titles with --brand-color-primary. Brand ink can resolve to neutral text endpoints, so Primary carries the visible Seed accent. Background and body text keep their existing semantic roles; success, warning, and danger retain Status paint regardless of appearance.",
    "Message tone accents use --status-success, --status-warning, and --status-error; filled message tone surfaces use --status-success-container, --status-warning-container, and --status-error-container. The default note tone uses neutral foreground and surface semantics.",
    "The icon and title always take the tone's Status colour; the description and meta keep the neutral ink unless toneText is set. Each Status colour meets Content (Lc 60) on background-default, dim1 and dim2 and on its own container in both themes, so a toned description stays readable on every surface. The icon and the words still carry the meaning; colour never does alone.",
    "surface follows the shared Container style capability, its filled set, shared with Card: outlined, elevated, filled, and filled-hairline, the default. Every value is painted, so the Callout carries data-surface and joins the Surface rule: its resting background is its rung, filled paints the same rung as outlined, and in Dark elevated and filled-hairline paint the floating rung. filled-hairline adds the --border-a10 hairline and no shadow; message tones and brand appearance keep their accent border on every surface.",
    "Size 14, 16, or 18 anchors the base text and coordinates padding, internal spacing, and related anatomy. Size 16 is the default.",
    "Icon glyphs must use the Icon component (.icon class) with Material Symbols ligatures. Do not use inline SVG or lucide-react.",
    "Keep icon, heading, description, meta, and action as direct children.",
    "Action controls must use Button component classes; .callout__action only positions the control in the callout grid. Supported action styles are filled (default), outlined, and text.",
    "All five slots are optional. The component must render correctly with any subset present.",
    "Slot names describe positions, not content presets. Consumers own text and nested component content; no body or button slot aliases exist.",
    "The icon is one first line box tall and centers its glyph, so it sits on the first line of the leading heading (or the description when there is no heading) at every size; beside an action with one text row, both center on the row.",
    "Meta sits one type step under the description. The catalog meta Tag is filled, base emphasis, round, and sized one step down: Tag 12 at callout 14, Tag 14 at callout 16, and Tag 16 at callout 18.",
    "A filled meta Tag takes the Surface rule's leaf, two rungs over the Callout's rung, on every surface.",
    "Reduced motion must produce an instant fallback through prefers-reduced-motion: reduce.",
  ],
  examples: [
    {
      id: "tone-text", title: "toneText", group: "Tone text", previewLabel: "message-tone=danger tone-text",
      messageTone: "danger", role: "alert", icon: "error",
      description: "That email and password did not match. Try again.",
      props: { messageTone: "danger", toneText: "true" },
      html: '<aside class="callout callout--danger" data-container-surface="outlined" data-surface data-tone-text role="alert"><span class="callout__icon icon" aria-hidden="true">error</span><p class="callout__description">That email and password did not match. Try again.</p></aside>',
      webComponentHtml: '<n-callout message-tone="danger" tone-text><span class="callout__icon icon" aria-hidden="true">error</span><p class="callout__description">That email and password did not match. Try again.</p></n-callout>',
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      messageTone: "note", role: "status", icon: "info",
      heading: "Your brand, applied", description: "The same color roles carry through the interface.",
      props: { appearance: "brand", messageTone: "note" },
      html: '<aside class="callout callout--note" data-container-surface="outlined" data-surface data-appearance="brand"><span class="callout__icon icon" aria-hidden="true">info</span><h3 class="callout__title">Your brand, applied</h3><p class="callout__description">The same color roles carry through the interface.</p></aside>',
      webComponentHtml: '<n-callout appearance="brand"><span class="callout__icon icon" aria-hidden="true">info</span><h3 class="callout__title">Your brand, applied</h3><p class="callout__description">The same color roles carry through the interface.</p></n-callout>',
    },
    {
      id: "border-radius-0", title: "0", previewLabel: "border-radius=0", group: "Border radius",
      props: { borderRadius: "0" },
      messageTone: "note", role: "status", icon: "info",
      description: "The outer corner follows border-radius.",
    },
    {
      id: "border-radius-4", title: "4", previewLabel: "border-radius=4", group: "Border radius",
      props: { borderRadius: "4" },
      messageTone: "note", role: "status", icon: "info",
      description: "The outer corner follows border-radius.",
    },
    {
      id: "border-radius-8", title: "8", previewLabel: "border-radius=8", group: "Border radius",
      props: { borderRadius: "8" },
      messageTone: "note", role: "status", icon: "info",
      description: "The outer corner follows border-radius.",
    },
    {
      id: "border-radius-12", title: "12", previewLabel: "border-radius=12", group: "Border radius",
      props: { borderRadius: "12" },
      messageTone: "note", role: "status", icon: "info",
      description: "The outer corner follows border-radius.",
    },
    {
      id: "border-radius-16", title: "16", previewLabel: "border-radius=16", group: "Border radius",
      props: { borderRadius: "16" },
      messageTone: "note", role: "status", icon: "info",
      description: "The outer corner follows border-radius.",
    },
    {
      id: "border-radius-24", title: "24", previewLabel: "border-radius=24", group: "Border radius",
      props: { borderRadius: "24" },
      messageTone: "note", role: "status", icon: "info",
      description: "The outer corner follows border-radius.",
    },
    {
      id: "border-radius-32", title: "32", previewLabel: "border-radius=32", group: "Border radius",
      props: { borderRadius: "32" },
      messageTone: "note", role: "status", icon: "info",
      description: "The outer corner follows border-radius.",
    },
    {
      "id": "size-14",
      "title": "Size 14",
      "previewLabel": "size=14",
      "group": "Sizes",
      "props": {
        "size": "14"
      },
      "messageTone": "note",
      "role": "status",
      "icon": "info",
      "description": "Text, padding, and internal spacing follow one size."
    },
    {
      "id": "size-16",
      "title": "Size 16",
      "previewLabel": "size=16",
      "group": "Sizes",
      "props": {
        "size": "16"
      },
      "messageTone": "note",
      "role": "status",
      "icon": "info",
      "description": "Text, padding, and internal spacing follow one size."
    },
    {
      "id": "size-18",
      "title": "Size 18",
      "previewLabel": "size=18",
      "group": "Sizes",
      "props": {
        "size": "18"
      },
      "messageTone": "note",
      "role": "status",
      "icon": "info",
      "description": "Text, padding, and internal spacing follow one size."
    },
    {
      id: "default",
      title: "Heads up",
      props: { surface: "filled-hairline", size: "16" },
      messageTone: "note",
      role: "status",
      icon: "info",
      heading: "Heads up",
      description: "A neutral note that gives the reader supporting context.",
    },
    {
      id: "note",
      title: "Note",
      heading: "Note",
      props: { surface: "outlined", size: "16" },
      messageTone: "note",
      role: "status",
      icon: "info",
      description: "Use note for neutral guidance, caveats, or supporting instruction.",
    },
    {
      id: "warning",
      title: "Warning",
      heading: "Warning",
      props: { surface: "outlined", size: "16" },
      messageTone: "warning",
      role: "status",
      icon: "warning",
      description: "Use warning when the reader should slow down, review, or double-check.",
    },
    {
      id: "success",
      title: "Success",
      heading: "Success",
      props: { surface: "outlined", size: "16" },
      messageTone: "success",
      role: "status",
      icon: "check",
      description: "Use success for positive confirmation that belongs in the flow of the page.",
    },
    {
      id: "danger",
      title: "Danger",
      heading: "Danger",
      props: { surface: "outlined", size: "16" },
      messageTone: "danger",
      role: "alert",
      icon: "error",
      description: "Use danger for destructive consequences or high-risk warnings that need unmistakable emphasis.",
    },
    {
      id: "surface-filled",
      title: "Filled callout",
      previewLabel: "filled",
      props: { surface: "filled", size: "16" },
      messageTone: "note",
      role: "status",
      icon: "info",
      heading: "Filled callout",
      description: "Use filled callouts when guidance should sit quieter than a framed surface.",
    },
    {
      id: "surface-outlined",
      title: "Outlined callout",
      previewLabel: "outlined",
      props: { surface: "outlined", size: "16" },
      messageTone: "note",
      role: "status",
      icon: "info",
      heading: "Outlined callout",
      description: "Draw the stronger a20 edge when the callout needs a clear outline without a shadow.",
    },
    {
      id: "surface-elevated",
      title: "Elevated callout",
      previewLabel: "elevated",
      props: { surface: "elevated", size: "16" },
      messageTone: "note",
      role: "status",
      icon: "info",
      heading: "Elevated callout",
      description: "Use a floating shadow when the message needs separation from neighboring content.",
    },
    {
      id: "with-meta",
      title: "Design review",
      props: { surface: "outlined", size: "16" },
      messageTone: "note",
      role: "status",
      icon: "info",
      heading: "Design review",
      description: "The meta slot supports short secondary context below the message body.",
      metaHtml: "<n-tag size=\"14\">Updated today</n-tag>",
    },
    {
      id: "with-action",
      title: "2 unread comments",
      props: { surface: "outlined", size: "16" },
      messageTone: "note",
      role: "status",
      icon: "visibility",
      heading: "2 unread comments",
      description: "Last updated five minutes ago by your design partner.",
      actionText: "Review",
    },
    {
      id: "all-slots",
      title: "Publishing has blockers",
      props: { surface: "outlined", size: "16" },
      messageTone: "warning",
      role: "status",
      icon: "warning",
      heading: "Publishing has blockers",
      description: "Resolve the listed checks before moving this release forward.",
      metaHtml: "<n-tag size=\"14\">3 checks pending</n-tag>",
      actionText: "View checks",
      actionStyle: "outlined",
    },
    {
      id: "heading-only",
      title: "Saved successfully",
      props: { surface: "outlined", size: "16" },
      messageTone: "success",
      role: "status",
      icon: "check",
      heading: "Saved successfully",
    },
    {
      id: "heading-action",
      title: "Dark mode is now available",
      props: { surface: "outlined", size: "16" },
      messageTone: "note",
      role: "status",
      heading: "Dark mode is now available",
      actionText: "Enable",
    },
    {
      id: "no-icon",
      title: "Without an icon",
      props: { surface: "outlined", size: "16" },
      messageTone: "note",
      role: "status",
      heading: "Callout without an icon",
      description: "When the icon slot is omitted, the content reflows to fill the leading column.",
    },
    {
      id: "description-only",
      title: "description",
      heading: "description",
      props: { surface: "outlined", size: "16" },
      messageTone: "note",
      role: "status",
      description: "Supporting copy can stand alone without an icon or heading.",
    },
  ],
});

export class NCallout extends NanaosElement {
  static readonly tag = "n-callout";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property({ reflect: true }) messageTone: "note" | "success" | "warning" | "danger" = "note";
  @property({ reflect: true }) surface: CalloutSurface = "filled-hairline";
  /** Paints the description and meta in the tone's Status colour too. */
  @property({ attribute: "tone-text", type: Boolean, reflect: true }) toneText = false;
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: CalloutSize;
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: CalloutRadius;

  override connectedCallback(): void {
    super.connectedCallback();
    this.syncHost();
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    this.syncHost();
  }

  protected syncHost(): void {
    const messageTone = this.normalizeMessageTone(this.messageTone);
    const container = containerStyleAttributes(CONTAINER_STYLE_FILLED_VALUES, this.surface, "filled-hairline");
    const size = this.size == null ? undefined : this.normalizeSize(this.size);
    const radius = this.normalizeRadius(this.borderRadius);
    this.host.classList.add("callout");
    this.host.dataset.appearance = this.appearance === "brand" ? "brand" : "neutral";
    this.host.toggleAttribute("data-tone-text", this.toneText);
    for (const option of CALLOUT_MESSAGE_TONES) {
      this.host.classList.toggle(`callout--${option}`, option === messageTone);
    }
    // Every value of the filled set is painted, so the host always carries
    // the Surface marker and joins the Surface rule.
    this.host.dataset.containerSurface = container["data-container-surface"];
    this.host.toggleAttribute("data-surface", container["data-surface"] !== undefined);
    // An omitted size writes no marker: the host reads --size-context, else 16.
    if (size === undefined) delete this.host.dataset.size;
    else this.host.dataset.size = size;
    if (radius === undefined) delete this.host.dataset.radius;
    else this.host.dataset.radius = radius;
    if (!this.host.hasAttribute("role")) {
      this.host.setAttribute("role", messageTone === "danger" ? "alert" : "status");
    }
    applyStartingStyleEnter(this.host, { reducedMotion: "instant" });
  }

  private normalizeMessageTone(value: string): CalloutMessageTone {
    if (CALLOUT_MESSAGE_TONES.includes(value as CalloutMessageTone)) {
      return value as CalloutMessageTone;
    }
    return calloutRecipe.defaults.messageTone as CalloutMessageTone;
  }

  private normalizeSize(value: string): CalloutSize {
    if (CALLOUT_SIZES.includes(value as CalloutSize)) {
      return value as CalloutSize;
    }
    return calloutRecipe.defaults.size as CalloutSize;
  }

  private normalizeRadius(value: string | undefined): CalloutRadius | undefined {
    if (CALLOUT_RADII.includes(value as CalloutRadius)) {
      return value as CalloutRadius;
    }
    return undefined;
  }

  render() {
    return nothing;
  }
}

