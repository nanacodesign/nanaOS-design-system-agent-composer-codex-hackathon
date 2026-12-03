import { html, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots, snapshotAuthoredChildNodes } from "../axes/content-slots";

const CHIP_SIZES = ["14", "16", "18"] as const;
const CHIP_TRAILINGS = ["none", "remove", "menu"] as const;
const CHIP_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "image"],
  defaults: ["label"],
  exclusive: [["start-icon", "image"]],
  singleWhenLabelHidden: true,
} as const;

const CHIP_DEFAULT_SIZE: ChipSize = "16";
const CHIP_DEFAULT_TRAILING: ChipTrailing = "none";

export type ChipSize = "14" | "16" | "18";
export type ChipTrailing = "none" | "remove" | "menu";

export type ChipChangeDetail = {
  selected: boolean;
};

export type ChipRemoveDetail = {
  label: string;
};

export type ChipMenuDetail = {
  label: string;
};

const chipRecipe = defineRecipe({
  name: "Chip",
  slug: "chip",
  reconciliation: {
    signals: ["chip", "pill", "filter-pill"],
  },
  tag: "n-chip",
  description:
    "Compact chip for actions, selections, filters, and removable inputs.",
  version: "9.0.0",
  source: "src/components/chip/chip.recipe.ts",
  summary:
    "Compact control for actions, selection, filters, and removable inputs.",
  contentSlots: CHIP_CONTENT_SLOTS,
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral keeps System paint; brand uses primary text and outlines with subtle feedback when unselected, and the filled Button primary and inverse foreground pair when selected." },
    {
      name: "slots",
      type: "string",
      default: "",
      description:
        "Space-separated visible content: label, start-icon, end-icon, or image. Omitted or blank shows the label only. Leading icon and image are exclusive; hiding label keeps one content mark and requires an accessible name.",
    },
    {
      name: "size",
      type: ["14", "16", "18"],
      default: "16",
      description:
        "Size axis. Names mirror the anchored --font-size-{N} primitive. Chip stops at 18: larger affordances are buttons. An omitted size follows the nearest size context, else 16.",
    },
    {
      name: "label",
      type: "string",
      default: "",
      description: "Chip label, retained as its accessible name when slots hides the visible label.",
    },
    {
      name: "icon",
      type: "string",
      default: "",
      description: "Optional leading Material Symbols ligature, shown when slots includes start-icon.",
    },
    {
      name: "endIcon",
      type: "string",
      default: "",
      description:
        "Decorative trailing Material Symbols ligature for slots containing end-icon. trailing=remove or menu takes precedence.",
    },
    {
      name: "selectable",
      type: "boolean",
      default: false,
      description:
        "Makes the chip a toggle: click toggles selected and exposes aria-pressed. Selected chips show a leading check unless trailing is remove, which shows the close control instead.",
    },
    {
      name: "selected",
      type: "boolean",
      default: false,
      description:
        "Selected state. Meaningful for selectable chips and for input chips that carry a selected highlight.",
    },
    {
      name: "elevated",
      type: "boolean",
      default: false,
      description:
        "Adds protection when chips sit over busy imagery or elevated surfaces.",
    },
    {
      name: "trailing",
      type: ["none", "remove", "menu"],
      default: "none",
      description:
        "Trailing affordance. On selectable chips, remove replaces the leading selected check and appears only while selected. On other chips, remove stays visible. menu renders a dropdown-arrow indicator and marks the chip as a menu trigger.",
    },
    {
      name: "bodyInert",
      type: "boolean",
      default: false,
      description:
        "Input-chip mode where the primary chip body does not activate; only the trailing control does.",
    },
    {
      name: "trailingLabel",
      type: "string",
      default: "Remove chip",
      description: "Accessible label for the trailing remove control.",
    },
    {
      name: "disabled",
      type: "boolean",
      default: false,
      description:
        "Disables chip interaction and removes it from normal keyboard focus.",
    },
    {
      name: "softDisabled",
      type: "boolean",
      default: false,
      description: "Keeps the chip discoverable while preventing activation.",
    },
    {
      name: "alwaysFocusable",
      type: "boolean",
      default: false,
      description:
        "Allows disabled chips to stay keyboard focusable inside a chip group.",
    },
    {
      name: "dragged",
      type: "boolean",
      default: false,
      description:
        "Visual dragged state for chips being reordered. Uses a stronger keyline, grabbing cursor, and the shared floating shadow; reorder logic is the consumer's responsibility.",
    },
    {
      name: "href",
      type: "string",
      default: "",
      description: "Optional link destination for action chips.",
    },
    {
      name: "target",
      type: "string",
      default: "",
      description: "Optional link target when href is present.",
    },
  ],
  variants: {
    appearance: ["neutral", "brand"],
    size: ["14", "16", "18"],
    trailing: ["none", "remove", "menu"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "labelTypography",
    relations: {
      frame: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: { "14": "--dimension-32", "16": "--dimension-40", "18": "--dimension-44" },
      },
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
      blockPadding: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-4",
          "16": "--spacing-6",
          "18": "--spacing-8",
        },
      },
      rawImageDimension: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "14": "--dimension-20",
          "16": "--dimension-24",
          "18": "--dimension-28",
        },
        note: "Raw chip images follow the size ladder; a slotted Avatar remains responsible for its own public size. The shell and native actions share the 32/40/44 minimum frame; image dimensions and padding fit inside it.",
      },
    },
    invariants: {
      activationTarget: "--target-size-32",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the chip: label, frame, padding, mark edges, trailing control inset and raw image",
      markers: [".chip--size-{size}"],
    },
  },
  defaults: {
    appearance: "neutral",
    slots: "",
    size: "16",
    trailing: "none",
    label: "",
  },
  playgroundModes: [
    { value: "single", label: "Single" },
    { value: "group", label: "Group" },
  ],
  slots: [
    {
      name: "default",
      description: "Optional replacement label content.",
      className: "chip__label",
      element: "span",
    },
    {
      name: "icon",
      description:
        "Optional leading .icon content when not using the icon prop, shown when slots includes start-icon.",
      className: "chip__icon",
      element: "span",
    },
    {
      name: "image",
      description:
        "Optional leading image — an avatar, favicon, or brand mark, shown when slots includes image. Accepts <img>, inline <svg>, or <n-avatar>. Brand marks never render through .icon.",
      className: "chip__image",
      element: "img",
    },
    {
      name: "remove",
      description:
        'Optional trailing remove affordance. Prefer trailing="remove" for generated chips.',
      className: "chip__remove",
      element: "button",
    },
  ],
  markup: {
    compositionTrees: [
      {
        name: "Chip",
        description:
          "Label with optional leading content and a trailing action.",
        textComposition: "g16/label:12",
        lines: [
          "Chip",
          "├─ chip__action",
          "│  ├─ chip__image          (slots: image; slot: image — avatar / favicon / brand mark)",
          "│  ├─ chip__selected-icon  (selectable + selected + trailing != remove)",
          "│  ├─ chip__icon           (slots: start-icon; icon prop or slot: icon)",
          "│  ├─ chip__label",
          "│  └─ chip__end-icon       (trailing = menu)",
          "└─ chip__remove            (trailing = remove; always for non-selectable chips, selected-only for selectable chips)",
          "   └─ chip__end-icon       (close glyph)",
        ],
      },
      {
        name: "Chip Group",
        description: "Coordinates multiple chips as one group.",
        textComposition: "g16/label:12",
        lines: ["ChipGroup", "└─ Chip[]"],
      },
    ],
  },
  tokens: {},
  states: [
    "default",
    "hover",
    "active",
    "focus-visible",
    "selected",
    "disabled",
    "soft-disabled",
    "elevated",
    "dragged",
  ],
  capabilities: {
    surface: {
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        states: ["default", "selected", "hover", "active", "disabled"],
        selection: "data-selected or aria-pressed=true; selectable chips retain a check, while input chips without a check retain a selected keyline.",
      },
    },
    interaction: {
      nativeControl: "button",
      roles: ["button", "link"],
      stateSync: [
        "aria-pressed",
        "aria-haspopup",
        "aria-disabled",
        "data-selectable",
        "data-selected",
        "data-trailing",
        "data-elevated",
        "data-dragged",
        "data-disabled",
      ],
      events: ["chip-change", "chip-remove", "chip-menu"],
    },
    motion: {
      enter: { hook: "@starting-style", semantic: "enter-150" },
      reducedMotion: "instant",
    },
  },
  packageTypes: [
    "ChipSize",
    "ChipTrailing",
    "ChipChangeDetail",
    "ChipRemoveDetail",
    "ChipMenuDetail",
  ],
  previewCss: `
.chip-example__items {
  gap: var(--spacing-8);
}

.chip-example__hero {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-8);
}

.chip-preview-table__items {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-8);
  min-inline-size: var(--dimension-0);
}
  `,
  accessibility: {
    ariaRequirements: [
      "Chip groups require aria-label or aria-labelledby.",
      "Selectable chips expose selected state through aria-pressed plus data-selected.",
      'Menu chips expose aria-haspopup="menu" on the chip action.',
      "Disabled chips use disabled unless always-focusable or soft-disabled keeps them discoverable with aria-disabled.",
      "Chips with a trailing remove control must give that control an accessible label via trailingLabel.",
      'For selectable chips, trailing="remove" replaces the selected check and shows the remove control only while selected.',
      "Do not rely on color alone; visible text or aria-label must carry the meaning.",
    ],
    requiresFocusVisible: true,
    keyboard: {
      "chip.Enter": "Activate the focused chip.",
      "chip.Space": "Activate the focused chip.",
      "chip-group.ArrowLeft": "Move focus to the previous chip.",
      "chip-group.ArrowRight": "Move focus to the next chip.",
      "chip-group.Home": "Move focus to the first chip.",
      "chip-group.End": "Move focus to the last chip.",
    },
  },
  constraints: [
    "appearance=brand keeps --brand-color-primary text and outlines on transparent unselected chips; hover/pressed feedback uses the shared state backgrounds. Enabled selected chips use --brand-color-primary and --foreground-inverse, matching filled Button contrast. Selected hover/pressed feedback uses the corresponding Brand action states, including separate remove targets. Disabled, dragged, and focus treatments retain their standard treatment. Selection behavior and the chosen check/remove affordance are unchanged.",
    "Use Chip Group for grouped chip behavior.",
    'A chip\'s behavior is its capabilities — selectable, trailing, leading element — not a fixed kind. Action and suggestion chips set none of them; filter chips set selectable; input chips set trailing="remove".',
    "Chip Group owns multi-chip selection coordination; a standalone chip uses selectable for its own toggle state.",
    "Boolean state uses presence data attributes: data-selectable, data-selected, data-disabled, data-soft-disabled, data-elevated, data-dragged.",
    "Chip uses a fixed outlined surface; size is the only visual axis. There is no `intent` axis — destructive commit affordances belong on Button/Menu.",
    "Size names mirror --font-size-{N} primitives. An explicit size writes .chip--size-14, .chip--size-16 or .chip--size-18; an omitted size writes no class and follows the nearest size context, else the base .chip paints 16.",
    "UI icons render through .icon and the approved Material Symbols registry; avatars, favicons, and brand marks use the image slot, never .icon.",
    "The slots presence API does not rename native insertion points. image consumes slot=image; start-icon uses the icon payload or slot=icon. Omitted or blank slots shows the label only.",
    "start-icon and image share one leading position. Without label, one authored content mark remains and label, aria-label, or aria-labelledby must name the action.",
    "A selection with no available content mark falls back to the visible label. Authored default-slot label content remains the accessible name when the label is hidden.",
    "The system-owned selected check replaces the authored leading mark, or the sole mark when label is hidden. For selectable chips, trailing=remove suppresses that check and shows the remove control only while selected; non-selectable removable chips keep an always-shown remove control. trailing=menu keeps its behavior and takes precedence over the decorative endIcon payload.",
    "Surface State owns neutral paint: rest uses border-a08 on a transparent interior, because a Chip is a choice and takes the paint it sits on; elevated adds the background-default protection under its shadow; selected uses border-a20 and background-dim2 in both themes. Hover and active use their respective interaction backgrounds while the selected border and chosen selection affordance remain visible.",
    "A removable Chip keeps separate body and remove targets. Each target owns its hover and active feedback; bodyInert suppresses body feedback without suppressing remove. Disabled selection retains its check, or a keyline when a selected chip uses trailing=remove.",
    "Use semantic tokens only; no direct primitive references.",
  ],
  events: [
    {
      name: "chip-change",
      detail: "{ selected: boolean }",
      description: "Fires when a selectable chip's selected state changes.",
    },
    {
      name: "chip-remove",
      detail: "{ label: string }",
      description: "Fires when the chip's remove affordance is activated.",
    },
    {
      name: "chip-menu",
      detail: "{ label: string }",
      description: "Fires when the chip's menu affordance is activated.",
    },
  ],
  examples: [
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", label: "Design", selectable: "true", selected: "true" },
      html: '<button class="chip" data-appearance="brand" data-selectable data-selected type="button" aria-pressed="true"><span class="chip__selected-icon icon" aria-hidden="true">check</span><span class="chip__label">Design</span></button>',
      webComponentHtml: '<n-chip appearance="brand" label="Design" selectable selected></n-chip>',
    },
    {
      id: "layout-label-only",
      title: "Label only",
      group: "Layout",
      props: { label: "Components" },
      html: '<button class="chip" type="button"><span class="chip__label">Components</span></button>',
      webComponentHtml: '<n-chip label="Components"></n-chip>',
    },
    {
      id: "layout-start-icon",
      title: "Start icon",
      group: "Layout",
      props: { slots: "label start-icon", label: "Add to calendar", icon: "add" },
      html: '<button class="chip" type="button" data-slots="label start-icon"><span class="chip__icon icon" aria-hidden="true">add</span><span class="chip__label">Add to calendar</span></button>',
      webComponentHtml: '<n-chip slots="label start-icon" label="Add to calendar" icon="add"></n-chip>',
    },
    {
      id: "layout-end-icon",
      title: "End icon",
      group: "Layout",
      props: { label: "Sort by", trailing: "menu" },
      html: '<button class="chip" data-trailing="menu" type="button" aria-haspopup="menu"><span class="chip__label">Sort by</span><span class="chip__end-icon icon" aria-hidden="true">keyboard_arrow_down</span></button><span class="chip" data-trailing="remove" data-body-inert><button class="chip__action" type="button"><span class="chip__label">Nana</span></button><button class="chip__remove" type="button" aria-label="Remove Nana"><span class="chip__end-icon icon" aria-hidden="true">close</span></button></span>',
      webComponentHtml:
        '<n-chip trailing="menu" label="Sort by"></n-chip><n-chip trailing="remove" body-inert label="Nana" trailing-label="Remove Nana"></n-chip>',
    },
    {
      id: "layout-avatar",
      title: "Avatar",
      group: "Layout",
      props: { slots: "label image", label: "nanaOS" },
      html: '<button class="chip" type="button" data-slots="label image"><span class="avatar" data-size="24" data-image-status="loaded" slot="image"><img class="avatar__image" src="/assets/placeholders/avatars/green.png" alt="nanaOS avatar"><span class="avatar__fallback" hidden>NA</span></span><span class="chip__label">nanaOS</span></button>',
      webComponentHtml:
        '<n-chip slots="label image" label="nanaOS"><n-avatar slot="image" size="24" src="/assets/placeholders/avatars/green.png" alt="nanaOS avatar" fallback="NA"></n-avatar></n-chip>',
    },
    {
      id: "slots-start-end",
      title: "Leading and trailing icons",
      group: "Slots",
      props: { slots: "label start-icon end-icon", label: "Travel", icon: "flight", endIcon: "arrow_forward" },
      html: '<button class="chip" type="button" data-slots="label start-icon end-icon"><span class="chip__icon icon" aria-hidden="true">flight</span><span class="chip__label">Travel</span><span class="chip__end-icon chip__decorative-end-icon icon" aria-hidden="true">arrow_forward</span></button>',
      webComponentHtml: '<n-chip slots="label start-icon end-icon" label="Travel" icon="flight" end-icon="arrow_forward"></n-chip>',
    },
    {
      id: "slots-icon-only",
      title: "Icon only",
      group: "Slots",
      props: { slots: "start-icon", label: "Travel", icon: "flight" },
      html: '<button class="chip" type="button" data-slots="start-icon" aria-label="Travel"><span class="chip__icon icon" aria-hidden="true">flight</span></button>',
      webComponentHtml: '<n-chip slots="start-icon" label="Travel" icon="flight"></n-chip>',
    },
    {
      id: "surface-outlined",
      title: "Outlined",
      group: "Surfaces",
      props: { label: "Outlined" },
      html: '<button class="chip" type="button"><span class="chip__label">Outlined</span></button>',
      webComponentHtml: '<n-chip label="Outlined"></n-chip>',
    },
    {
      id: "size-14",
      title: "Size 14",
      group: "Sizes",
      props: { size: "14", label: "Size 14" },
      html: '<button class="chip chip--size-14" type="button"><span class="chip__label">Size 14</span></button>',
      webComponentHtml: '<n-chip size="14" label="Size 14"></n-chip>',
    },
    {
      id: "size-16",
      title: "Size 16 (default)",
      group: "Sizes",
      props: { size: "16", label: "Size 16" },
      html: '<button class="chip chip--size-16" type="button"><span class="chip__label">Size 16</span></button>',
      webComponentHtml: '<n-chip size="16" label="Size 16"></n-chip>',
    },
    {
      id: "size-18",
      title: "Size 18",
      group: "Sizes",
      props: { size: "18", label: "Size 18" },
      html: '<button class="chip chip--size-18" type="button"><span class="chip__label">Size 18</span></button>',
      webComponentHtml: '<n-chip size="18" label="Size 18"></n-chip>',
    },
    {
      id: "elevated",
      title: "Elevated",
      group: "States",
      props: { label: "Share", elevated: "true" },
      html: '<button class="chip" data-elevated type="button"><span class="chip__label">Share</span></button>',
      webComponentHtml: '<n-chip label="Share" elevated></n-chip>',
    },
    {
      id: "soft-disabled",
      title: "Soft disabled",
      group: "States",
      props: { label: "Paste", softDisabled: "true" },
      html: '<button class="chip" data-soft-disabled type="button" aria-disabled="true"><span class="chip__label">Paste</span></button>',
      webComponentHtml: '<n-chip label="Paste" soft-disabled></n-chip>',
    },
    {
      id: "dragged",
      title: "Dragged",
      group: "States",
      props: { label: "Reorder me", dragged: "true" },
      html: '<button class="chip" data-dragged type="button"><span class="chip__label">Reorder me</span></button>',
      webComponentHtml: '<n-chip label="Reorder me" dragged></n-chip>',
    },
    {
      id: "group-single",
      title: "Single select",
      group: "Chip Group",
      props: { label: "View density", selection: "single" },
      html: '<div class="chip-group" role="toolbar" aria-label="View density" data-selection="single"><button class="chip" data-selectable type="button" aria-pressed="false"><span class="chip__label">Relaxed</span></button><button class="chip" data-selectable type="button" aria-pressed="false"><span class="chip__label">Comfort</span></button><button class="chip" data-selectable data-selected type="button" aria-pressed="true"><span class="chip__selected-icon icon" aria-hidden="true">check</span><span class="chip__label">Compact</span></button><button class="chip" data-selectable type="button" aria-pressed="false"><span class="chip__label">Dense</span></button><button class="chip" data-selectable type="button" aria-pressed="false"><span class="chip__label">Condensed</span></button></div>',
      webComponentHtml:
        '<n-chip-group label="View density" selection="single"><n-chip selectable label="Relaxed"></n-chip><n-chip selectable label="Comfort"></n-chip><n-chip selectable label="Compact" selected></n-chip><n-chip selectable label="Dense"></n-chip><n-chip selectable label="Condensed"></n-chip></n-chip-group>',
    },
    {
      id: "group-multiple",
      title: "Multiple select",
      group: "Chip Group",
      props: { label: "Quick settings", selection: "multiple" },
      html: '<div class="chip-group" role="toolbar" aria-label="Quick settings" data-selection="multiple"><button class="chip" data-selectable data-selected type="button" aria-pressed="true"><span class="chip__selected-icon icon" aria-hidden="true">check</span><span class="chip__label">Notifications</span></button><button class="chip" data-selectable type="button" aria-pressed="false"><span class="chip__label">Sound</span></button><button class="chip" data-selectable data-selected type="button" aria-pressed="true"><span class="chip__selected-icon icon" aria-hidden="true">check</span><span class="chip__label">Vibration</span></button><button class="chip" data-selectable type="button" aria-pressed="false"><span class="chip__label">Bluetooth</span></button><button class="chip" data-selectable data-selected type="button" aria-pressed="true"><span class="chip__selected-icon icon" aria-hidden="true">check</span><span class="chip__label">Location</span></button></div>',
      webComponentHtml:
        '<n-chip-group label="Quick settings" selection="multiple"><n-chip selectable label="Notifications" selected></n-chip><n-chip selectable label="Sound"></n-chip><n-chip selectable label="Vibration" selected></n-chip><n-chip selectable label="Bluetooth"></n-chip><n-chip selectable label="Location" selected></n-chip></n-chip-group>',
    },
  ],
});

export class NChip extends NanaosElement {
  static readonly tag = "n-chip";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  /** Omitted follows the nearest size context, else the documented 16. A removed attribute (null) reads as omitted. */
  @property({ reflect: true }) size?: ChipSize;
  @property({ reflect: true }) slots?: string;
  @property() label = "";
  @property() icon = "";
  @property() endIcon = "";
  @property({ type: Boolean, reflect: true }) selectable = false;
  @property({ type: Boolean, reflect: true }) selected = false;
  @property({ type: Boolean, reflect: true }) elevated = false;
  @property({ reflect: true }) trailing: ChipTrailing = CHIP_DEFAULT_TRAILING;
  @property({ type: Boolean, reflect: true }) bodyInert = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, reflect: true }) softDisabled = false;
  @property({ type: Boolean, reflect: true }) alwaysFocusable = false;
  @property({ type: Boolean, reflect: true }) dragged = false;
  @property() href = "";
  @property() target = "";
  @property() trailingLabel = "Remove chip";

  private authoredContent: Node[] = [];

  override connectedCallback(): void {
    super.connectedCallback();
    this.syncHost();
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.authoredContent = snapshotAuthoredChildNodes(this.host);
    this.syncHost();
  }

  protected syncHost(): void {
    const size = this.normalizedSize();
    const trailing = this.normalizedTrailing();
    const slots = this.resolvedSlots();

    this.host.classList.add("chip");
    this.host.dataset.appearance = this.appearance === "brand" ? "brand" : "neutral";
    this.host.toggleAttribute("data-selectable", this.selectable);
    this.host.toggleAttribute("data-selected", this.selected);
    this.host.toggleAttribute("data-elevated", this.elevated);
    this.host.toggleAttribute("data-dragged", this.dragged);
    this.host.toggleAttribute("data-body-inert", this.bodyInert);
    this.host.toggleAttribute("data-disabled", this.disabled);
    this.host.toggleAttribute("data-soft-disabled", this.softDisabled);
    this.host.dataset.slots = slots.join(" ");

    if (trailing === "none") {
      this.host.removeAttribute("data-trailing");
    } else {
      this.host.dataset.trailing = trailing;
    }

    // Only an explicit size writes a class, the default 16 included; an
    // omitted size reads --size-context, else the 16 base.
    for (const option of CHIP_SIZES) {
      this.host.classList.toggle(`chip--size-${option}`, option === size);
    }
  }

  private normalizedSize(): ChipSize | undefined {
    if (this.size == null) return undefined;
    return (CHIP_SIZES as readonly string[]).includes(this.size)
      ? this.size
      : CHIP_DEFAULT_SIZE;
  }

  /** A blank or omitted selection shows the recipe defaults. */
  private resolvedSlots(): string[] {
    const slots = resolveContentSlots(this.slots, CHIP_CONTENT_SLOTS) ?? [...CHIP_CONTENT_SLOTS.defaults];
    const selectedCheck = this.hasSelectedCheck();
    const available = slots.filter((slot) => {
      if (slot === "label") return true;
      if (slot === "start-icon") return selectedCheck || Boolean(this.icon.trim()) || this.hasContentSlot("icon");
      if (slot === "image") return selectedCheck || this.hasContentSlot("image");
      return this.normalizedTrailing() === "menu" || Boolean(this.endIcon.trim()) || (!slots.includes("label") && selectedCheck);
    });
    return available.length ? available : ["label"];
  }

  private hasContentSlot(name: string): boolean {
    return Boolean(this.host.querySelector(`[slot="${name}"]`));
  }

  private accessibleLabel(): string | undefined {
    return this.host.getAttribute("aria-label") || this.label || this.authoredContent
      .filter((node) => node.nodeType !== 1 || !(node as HTMLElement).hasAttribute("slot"))
      .map((node) => node.textContent ?? "")
      .join("")
      .trim() || undefined;
  }

  private normalizedTrailing(): ChipTrailing {
    return (CHIP_TRAILINGS as readonly string[]).includes(this.trailing)
      ? this.trailing
      : CHIP_DEFAULT_TRAILING;
  }

  private hasSelectedCheck(): boolean {
    return this.selectable && this.selected && this.normalizedTrailing() !== "remove";
  }

  private isDisabledForActivation(): boolean {
    return this.disabled || this.softDisabled;
  }

  private isNativeDisabled(): boolean {
    return this.disabled && !this.alwaysFocusable;
  }

  private handleActionClick = (event: MouseEvent): void => {
    if (this.isDisabledForActivation() || this.bodyInert) {
      event.preventDefault();
      return;
    }

    if (this.normalizedTrailing() === "menu") {
      this.emit<ChipMenuDetail>("chip-menu", { label: this.label });
      return;
    }

    if (this.selectable) {
      this.selected = !this.selected;
      this.emit<ChipChangeDetail>("chip-change", { selected: this.selected });
    }
  };

  private handleRemoveClick = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabledForActivation()) return;
    this.emit<ChipRemoveDetail>("chip-remove", { label: this.label });
  };

  private renderLeading(slots: string[]) {
    if (this.hasSelectedCheck()) {
      return html`<span class="chip__selected-icon icon" aria-hidden="true">check</span>`;
    }

    if (!slots.includes("start-icon")) return nothing;
    return html`<span class="chip__icon icon" aria-hidden="true">${this.icon || this.slotted("icon")}</span>`;
  }

  render() {
    const trailing = this.normalizedTrailing();
    const slots = this.resolvedSlots();
    const showLabel = slots.includes("label");
    const selectedCheck = this.hasSelectedCheck();
    const showImage = !selectedCheck && slots.includes("image");
    const showEndIcon = trailing === "none" && slots.includes("end-icon") && Boolean(this.endIcon) && (showLabel || !selectedCheck);
    const isLink =
      Boolean(this.href) &&
      !this.isDisabledForActivation() &&
      !this.bodyInert &&
      !this.selectable &&
      trailing !== "menu";
    const ariaDisabled = this.isDisabledForActivation() ? "true" : undefined;
    const ariaPressed = this.selectable ? String(this.selected) : undefined;
    const ariaHaspopup = trailing === "menu" ? "menu" : undefined;
    const ariaLabel = !showLabel ? this.accessibleLabel() : undefined;
    const ariaLabelledby = !showLabel ? this.host.getAttribute("aria-labelledby") || undefined : undefined;

    const actionChildren = html`${showImage ? this.slotted("image") : nothing}${this.renderLeading(slots)}${showLabel ? html`<span class="chip__label">${this.label || this.slotted()}</span>` : nothing}${showEndIcon ? html`<span class="chip__end-icon chip__decorative-end-icon icon" aria-hidden="true">${this.endIcon}</span>` : nothing}${trailing === "menu" ? html`<span class="chip__end-icon icon" aria-hidden="true">keyboard_arrow_down</span>` : nothing}`;
    // A link chip renders <a href>; every other chip renders <button type="button">.
    const action = isLink
      ? html`<a class="chip__action" href=${this.href} target=${ifDefined(this.target || undefined)} aria-disabled=${ifDefined(ariaDisabled)} aria-pressed=${ifDefined(ariaPressed)} aria-haspopup=${ifDefined(ariaHaspopup)} aria-label=${ifDefined(ariaLabel)} aria-labelledby=${ifDefined(ariaLabelledby)} @click=${this.handleActionClick}>${actionChildren}</a>`
      : html`<button class="chip__action" type="button" ?disabled=${this.isNativeDisabled()} aria-disabled=${ifDefined(ariaDisabled)} aria-pressed=${ifDefined(ariaPressed)} aria-haspopup=${ifDefined(ariaHaspopup)} aria-label=${ifDefined(ariaLabel)} aria-labelledby=${ifDefined(ariaLabelledby)} @click=${this.handleActionClick}>${actionChildren}</button>`;

    const remove =
      trailing === "remove" && (!this.selectable || this.selected)
        ? html`<button class="chip__remove" type="button" ?disabled=${this.isNativeDisabled()} aria-disabled=${ifDefined(ariaDisabled)} aria-label=${this.trailingLabel} @click=${this.handleRemoveClick}><span class="chip__end-icon icon" aria-hidden="true">close</span></button>`
        : nothing;

    return html`${action}${remove}`;
  }
}
