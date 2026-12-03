import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { defineSurfaceValues } from "../axes/surface";
import { resolveContentSlots, snapshotAuthoredChildNodes } from "../axes/content-slots";
import { createContentSlotVisibility, type ContentSlotElement } from "../axes/content-slot-elements";
import { observeReducedMotion, prefersReducedMotion } from "../../capabilities/motion/reduced-motion";
import { getTransitionDurationMs } from "../../capabilities/motion/presence-style";
import { observeAnchorLayout } from "../../capabilities/overlay/positioning";

const TOOLTIP_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "end-shortcut"],
  defaults: ["label"],
  required: ["label"],
  exclusive: [["end-icon", "end-shortcut"]],
} as const;

export type TooltipSide = "top" | "right" | "bottom" | "left";

export type TooltipSize = "14" | "16" | "18";

export type TooltipShape = "rectangle" | "round";

const TOOLTIP_SURFACES = defineSurfaceValues(["base", "inverse", "elevated", "outlined"]);
const TOOLTIP_SIZES: readonly TooltipSize[] = ["14", "16", "18"];

export type TooltipSurface = (typeof TOOLTIP_SURFACES)[number];

export type TooltipChangeDetail = {
  open: boolean;
};

type Phase = "closed" | "opening" | "open" | "closing";

let tooltipIdCounter = 0;

// The translation a computed transform holds: what a running enter or exit
// still moves the positioner by.
function transitionOffset(transform: string): { x: number; y: number } {
  const flat = /^matrix\(([^)]+)\)$/.exec(transform);
  if (flat) {
    const [, , , , x = 0, y = 0] = flat[1].split(",").map(Number);
    return { x, y };
  }
  const deep = /^matrix3d\(([^)]+)\)$/.exec(transform);
  if (deep) {
    const values = deep[1].split(",").map(Number);
    return { x: values[12] ?? 0, y: values[13] ?? 0 };
  }
  return { x: 0, y: 0 };
}

const tooltipRecipe = defineRecipe({
  name: "Tooltip",
  slug: "tooltip",
  reconciliation: {
    signals: ["tooltip", "tool-tip", "hint"],
  },
  tag: "n-tooltip",
  description: "Non-interactive hint shown on hover or focus.",
  version: "2.3.0",
  source: "src/components/tooltip/tooltip.recipe.ts",
  summary:
    "Non-interactive hint with delayed opening, dismissal, anchored positioning, and visual axes.",
  props: [
    { name: "slots", type: "string", default: "", description: "Space-separated popup content: label, start-icon, end-icon, end-shortcut. label keeps the complete text/default content and is required. Native start/end insertion slots supply the optional content; trigger is independent. Blank or omitted slots shows the authored start and end content as written." },
    { name: "label", type: "string", default: "Hover me", description: "Trigger button label." },
    { name: "content", type: "string", default: "Helpful context", description: "Tooltip text." },
    { name: "side", type: ["top", "right", "bottom", "left"], default: "top", description: "Preferred tooltip side." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Popup typography and padding scale. An omitted size follows the nearest size context, else 16." },
    { name: "shape", type: ["rectangle", "round"], default: "round", description: "Popup corner treatment." },
    { name: "arrow", type: "boolean", default: true, description: "Show the arrow pointing toward the trigger. Set false to hide it while preserving popup spacing." },
    { name: "surface", type: ["base", "inverse", "elevated", "outlined"], default: "base", description: "Base is the default: fixed white with a quiet a20 edge in Light, fixed borderless dim3 in Dark, and no shadow. Elevated keeps the surrounding Surface tree's neutral background in Light and fixed dim3 in Dark, with the floating hairline and shadow. Inverse and outlined own their popup background and isolate child Surface depth. Filled shortcut Tags follow their painted context: Base uses dim2 in Light and dim5 in Dark. Unsupported surface values resolve to Base." },
    { name: "open", type: "boolean", default: false, description: "Whether the tooltip is open." },
    { name: "delay", type: "string", default: "0", description: "Open delay in milliseconds." },
    { name: "closeDelay", type: "string", default: "100", description: "Close delay in milliseconds." },
    { name: "dismissOnPress", type: "boolean", default: false, description: "Immediately dismiss the hint when its trigger is pressed, without blocking the action. Prevent reopening during the same hover or focus visit. Useful for buttons that open menus." },
  ],
  contentSlots: TOOLTIP_CONTENT_SLOTS,
  variants: {
    state: ["closed", "open"],
    side: ["top", "right", "bottom", "left"],
    size: ["14", "16", "18"],
    shape: ["rectangle", "round"],
    surface: ["base", "inverse", "elevated", "outlined"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "popupTypography",
    relations: {
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Rectangle popup follows size 14/16/18 with radii 6/8/8. Round keeps its existing size-dependent radii.",
      },
      popupTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: {
          "14": "body-14-style",
          "16": "body-16-style",
          "18": "body-18-style",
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
          "14": "--spacing-6",
          "16": "--spacing-8",
          "18": "--spacing-10",
        },
      },
    },
    invariants: {
      triggerTypography: "label-14-style",
      popupMaxWidth: "--container-240",
    },
    context: {
      participates: true,
      // The host wraps the trigger, which the Tooltip's size does not govern: the
      // boundary sits on the popup root only.
      boundary: "root",
      fallback: "16",
      governs: "the popup: text, padding and corner radius",
      markers: [".tooltip__popup--size-{size}"],
    },
  },
  defaults: {
    slots: "",
    label: "Hover me",
    content: "Helpful context",
    side: "top",
    size: "16",
    shape: "round",
    arrow: true,
    surface: "base",
    open: "false",
    delay: "0",
    closeDelay: "100",
  },
  slots: [
    { name: "default", description: "Optional non-interactive custom popup content, including structured text such as a Bulleted list. When present, it replaces the content prop inside .tooltip__content.", className: "tooltip__content", element: "div" },
    { name: "trigger", description: "Optional custom trigger that replaces the built-in button. It may be a focusable Button or a wrapper containing one; the trigger and its native button receive aria-describedby while the tooltip is visible.", className: "", element: "button" },
    { name: "start", description: "Optional leading content inside the popup, e.g. a decorative icon.", className: "tooltip__start", element: "span" },
    { name: "end", description: "Optional trailing content inside the popup, e.g. a shortcut tag.", className: "tooltip__end", element: "span" },
  ],
  previewGroupOrder: ["Tooltip", "Side", "Size", "Shape", "Arrow", "Surface", "Slots"],
  tokens: {},
  previewCss: `
.preview-table {
  overflow: visible;
}

.data-table__preview-items,
.data-table__preview-items {
  justify-content: center;
}
  `,
  states: ["closed", "open", "hover", "focus-visible", "starting", "ending"],
  capabilities: {
    interaction: {
      nativeControl: "button",
      roles: ["tooltip"],
      keyboard: ["Tab", "Escape", "Enter", "Space"],
      event: "tooltip-change",
      stateSync: ["data-popup-open", "data-open", "data-side", "data-starting-style", "data-ending-style", "aria-describedby"],
    },
    overlay: {
      positioning: {
        strategy: "absolute",
        anchor: "trigger",
        placement: "top-center",
        matchWidth: false,
        firstFrame: "measure-before-open",
      },
      modal: false,
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "overlay-presence" },
      exit: { hook: "presence-attr", semantic: "overlay-presence" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Trigger is keyboard reachable and points to the popup through aria-describedby while visible.",
      "Popup uses role='tooltip'.",
      "Tooltip content is advisory only; essential task information must be visible outside it.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "trigger.Tab": "Focus opens the tooltip after delay.",
      "trigger.Escape": "Close the tooltip.",
      "trigger.Enter": "With dismissOnPress, dismiss the hint immediately while preserving the trigger action.",
      "trigger.Space": "With dismissOnPress, dismiss the hint immediately while preserving the trigger action.",
    },
  },
  packageTypes: ["TooltipChangeDetail", "TooltipSide", "TooltipSize", "TooltipShape", "TooltipSurface"],
  constraints: [
    "slots selects popup accessories, never the trigger or individual roles inside the opaque default content. label is required. end-shortcut uses the existing end insertion slot. Consumer hidden state and popup lifecycle remain unchanged.",
    "Tooltip content must be non-interactive. Use Popover for interactive floating content.",
    "Tooltip appears on mouse or pen hover and on keyboard focus, not click-only. A touch never shows a hint: a tap's emulated hover has no leave, and the focus it places is pointer focus (html[data-focus-source=\"pointer\"]).",
    "side is preferred: preserve it when its main axis fits, shift along the cross axis at viewport or overflow-clipping ancestor edges, and flip to the opposite side only when it has more visible main-axis space. Intersect the visible viewport with clipping ancestors' client boxes on each clipped axis, commit measured geometry before opening, and keep the arrow anchored to the trigger during shifts. Open hints track viewport, scroll, clipping ancestor size, anchor size, and content size changes; closed or disconnected hints release tracking.",
    "arrow defaults to true. arrow=false omits the decorative arrow without changing side, shape, popup spacing, or hover/focus behavior. In HTML, use arrow=\"false\" to disable the default-true boolean; in React, pass arrow={false}.",
    "dismissOnPress closes the hint immediately on trigger activation and cancels pending hover timers. A fresh pointer or keyboard visit can show it again; an expanded menu trigger suppresses the hint while its menu is open.",
    "A custom trigger replaces the built-in button via slot='trigger'; it inherits hover/focus open and receives aria-describedby while visible. The slotted element may be a Button or one non-interactive wrapper around a focusable Button.",
    "Tooltips start closed; examples never hardcode the open state.",
    "Slot content is supplementary and non-interactive; decorative marks carry aria-hidden, and essential meaning stays in the tooltip text or default slot text.",
    "Base is the default: popup and arrow paint fixed white with an a20 edge in Light and borderless dim3 in Dark, without shadow. Its Filled shortcuts use Light dim2 / Dark dim5. Its arrow joins the Light edge by one semantic pixel and keeps borderless alignment in Dark. Elevated keeps automatic neutral Light Surface paint. Both follow the ambient content color scheme, including OS defaults and nested theme boundaries, and retain Dark dim3 / dim5. Tooltip supports only base, inverse, elevated, and outlined; unsupported surface values resolve to Base. Inverse popup content resolves semantic colors in the opposite local color scheme while its popup and arrow retain the ambient scheme to avoid double inversion. Shortcut Tags retain their public Filled/Outlined behavior and readable foreground.",
    "The default slot accepts non-interactive structured text such as the Content Blocks Bulleted list; use Popover instead when slotted content contains controls.",
    ".tooltip__list composes compact command rows inside the default slot; use existing n-tag with class .tooltip__tag for shortcut pills instead of styling a new tag shape.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  events: [
    { name: "tooltip-change", detail: "{ open: boolean }", description: "Fires when the tooltip shows or hides." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Tooltip",
      props: {},
      html: "<n-tooltip label=\"Hover me\"><span>Hello, world</span></n-tooltip>",
      webComponentHtml: "<n-tooltip label=\"Hover me\"><span>Hello, world</span></n-tooltip>",
    },
    {
      id: "side-top",
      title: "Top",
      previewLabel: "*side=top",
      group: "Side",
      props: { side: "top" },
      html: "<n-tooltip side=\"top\" label=\"Top\"><span>Tooltip on top</span></n-tooltip>",
      webComponentHtml: "<n-tooltip side=\"top\" label=\"Top\"><span>Tooltip on top</span></n-tooltip>",
    },
    {
      id: "side-right",
      title: "Right",
      previewLabel: "side=right",
      group: "Side",
      props: { side: "right" },
      html: "<n-tooltip side=\"right\" label=\"Right\"><span>Tooltip on right</span></n-tooltip>",
      webComponentHtml: "<n-tooltip side=\"right\" label=\"Right\"><span>Tooltip on right</span></n-tooltip>",
    },
    {
      id: "side-bottom",
      title: "Bottom",
      previewLabel: "side=bottom",
      group: "Side",
      props: { side: "bottom" },
      html: "<n-tooltip side=\"bottom\" label=\"Bottom\"><span>Tooltip on bottom</span></n-tooltip>",
      webComponentHtml: "<n-tooltip side=\"bottom\" label=\"Bottom\"><span>Tooltip on bottom</span></n-tooltip>",
    },
    {
      id: "side-left",
      title: "Left",
      previewLabel: "side=left",
      group: "Side",
      props: { side: "left" },
      html: "<n-tooltip side=\"left\" label=\"Left\"><span>Tooltip on left</span></n-tooltip>",
      webComponentHtml: "<n-tooltip side=\"left\" label=\"Left\"><span>Tooltip on left</span></n-tooltip>",
    },
    {
      id: "size-14",
      title: "14",
      previewLabel: "size=14",
      group: "Size",
      props: { size: "14" },
      html: "<n-tooltip size=\"14\" label=\"Size 14\"><span>Body 14 tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip size=\"14\" label=\"Size 14\"><span>Body 14 tooltip</span></n-tooltip>",
    },
    {
      id: "size-16",
      title: "16",
      previewLabel: "*size=16",
      group: "Size",
      props: { size: "16" },
      html: "<n-tooltip size=\"16\" label=\"Size 16\"><span>Body 16 tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip size=\"16\" label=\"Size 16\"><span>Body 16 tooltip</span></n-tooltip>",
    },
    {
      id: "size-18",
      title: "18",
      previewLabel: "size=18",
      group: "Size",
      props: { size: "18" },
      html: "<n-tooltip size=\"18\" label=\"Size 18\"><span>Body 18 tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip size=\"18\" label=\"Size 18\"><span>Body 18 tooltip</span></n-tooltip>",
    },
    {
      id: "shape-rectangle",
      title: "Rectangle",
      previewLabel: "shape=rectangle",
      group: "Shape",
      props: { shape: "rectangle" },
      html: "<n-tooltip shape=\"rectangle\" label=\"Rectangle\"><span>Rectangular tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip shape=\"rectangle\" label=\"Rectangle\"><span>Rectangular tooltip</span></n-tooltip>",
    },
    {
      id: "shape-round",
      title: "Round",
      previewLabel: "*shape=round",
      group: "Shape",
      props: { shape: "round" },
      html: "<n-tooltip shape=\"round\" label=\"Round\"><span>Pill-shaped tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip shape=\"round\" label=\"Round\"><span>Pill-shaped tooltip</span></n-tooltip>",
    },
    {
      id: "arrow-true",
      title: "true",
      previewLabel: "*arrow=true",
      group: "Arrow",
      props: { arrow: "true" },
      html: '<n-tooltip arrow="true" label="With arrow"><span>Tooltip with an arrow</span></n-tooltip>',
      webComponentHtml: '<n-tooltip arrow="true" label="With arrow"><span>Tooltip with an arrow</span></n-tooltip>',
    },
    {
      id: "arrow-false",
      title: "false",
      previewLabel: "arrow=false",
      group: "Arrow",
      props: { arrow: "false" },
      html: '<n-tooltip arrow="false" label="Without arrow"><span>Tooltip without an arrow</span></n-tooltip>',
      webComponentHtml: '<n-tooltip arrow="false" label="Without arrow"><span>Tooltip without an arrow</span></n-tooltip>',
    },
    {
      id: "surface-base",
      title: "Base",
      previewLabel: "*surface=base",
      group: "Surface",
      props: { surface: "base" },
      html: "<n-tooltip surface=\"base\" label=\"Base\"><span>Base tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip surface=\"base\" label=\"Base\"><span>Base tooltip</span></n-tooltip>",
    },
    {
      id: "surface-inverse",
      title: "Inverse",
      previewLabel: "surface=inverse",
      group: "Surface",
      props: { surface: "inverse" },
      html: "<n-tooltip surface=\"inverse\" label=\"Inverse\"><span>Inverse tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip surface=\"inverse\" label=\"Inverse\"><span>Inverse tooltip</span></n-tooltip>",
    },
    {
      id: "surface-elevated",
      title: "Elevated",
      previewLabel: "surface=elevated",
      group: "Surface",
      props: { surface: "elevated" },
      html: "<n-tooltip surface=\"elevated\" label=\"Elevated\"><span>Elevated tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip surface=\"elevated\" label=\"Elevated\"><span>Elevated tooltip</span></n-tooltip>",
    },
    {
      id: "surface-outlined",
      title: "Outlined",
      previewLabel: "surface=outlined",
      group: "Surface",
      props: { surface: "outlined" },
      html: "<n-tooltip surface=\"outlined\" label=\"Outlined\"><span>Outlined tooltip</span></n-tooltip>",
      webComponentHtml: "<n-tooltip surface=\"outlined\" label=\"Outlined\"><span>Outlined tooltip</span></n-tooltip>",
    },
    {
      id: "slot-start",
      title: "Start",
      previewLabel: "slot=start",
      group: "Slots",
      props: {},
      html: "<n-tooltip label=\"Favorite\"><span slot=\"start\" class=\"icon icon--symbol\" aria-hidden=\"true\">star</span><span>Starred shortcut</span></n-tooltip>",
      webComponentHtml: "<n-tooltip label=\"Favorite\"><span slot=\"start\" class=\"icon icon--symbol\" aria-hidden=\"true\">star</span><span>Starred shortcut</span></n-tooltip>",
    },
    {
      id: "slot-end",
      title: "End",
      previewLabel: "slot=end",
      group: "Slots",
      props: {},
      html: "<n-tooltip label=\"Search\"><span>Search commands</span><n-tag slot=\"end\" surface=\"filled\" size=\"14\" shape=\"rectangle\">⌘K</n-tag></n-tooltip>",
      webComponentHtml: "<n-tooltip label=\"Search\"><span>Search commands</span><n-tag slot=\"end\" surface=\"filled\" size=\"14\" shape=\"rectangle\">⌘K</n-tag></n-tooltip>",
    },
    {
      id: "command-list",
      title: "Command list",
      previewLabel: "tooltip__list",
      group: "Slots",
      props: {},
      html: "<n-tooltip label=\"Resize\" side=\"right\"><span class=\"tooltip__list\"><span class=\"tooltip__row\"><span class=\"tooltip__label\">Close</span><n-tag class=\"tooltip__tag\" surface=\"filled\" size=\"14\" shape=\"rectangle\">Click or ⌘\\</n-tag></span><span class=\"tooltip__row\"><span class=\"tooltip__label\">Resize</span><span class=\"tooltip__value\">Drag</span></span></span></n-tooltip>",
      webComponentHtml: "<n-tooltip label=\"Resize\" side=\"right\"><span class=\"tooltip__list\"><span class=\"tooltip__row\"><span class=\"tooltip__label\">Close</span><n-tag class=\"tooltip__tag\" surface=\"filled\" size=\"14\" shape=\"rectangle\">Click or ⌘\\</n-tag></span><span class=\"tooltip__row\"><span class=\"tooltip__label\">Resize</span><span class=\"tooltip__value\">Drag</span></span></span></n-tooltip>",
    },
    {
      id: "slot-trigger",
      title: "Custom trigger",
      previewLabel: "slot=trigger",
      group: "Slots",
      props: {},
      html: "<n-tooltip><span>Saved to your library</span><button slot=\"trigger\" class=\"button button--outlined button--14\" type=\"button\"><span class=\"button__label\">Saved</span></button></n-tooltip>",
      webComponentHtml: "<n-tooltip><span>Saved to your library</span><button slot=\"trigger\" class=\"button button--outlined button--14\" type=\"button\"><span class=\"button__label\">Saved</span></button></n-tooltip>",
    },
    {
      id: "slots-icon-shortcut",
      title: "Icon and shortcut",
      previewLabel: "label start-icon end-shortcut",
      previewCustomElement: true,
      group: "Slots",
      props: { slots: "label start-icon end-shortcut" },
      html: "<n-tooltip slots=\"label start-icon end-shortcut\" label=\"Save\" content=\"Save changes\"><span slot=\"start\" class=\"icon\" data-content-slot=\"start-icon\" aria-hidden=\"true\">save</span><n-tag slot=\"end\" data-content-slot=\"end-shortcut\" size=\"14\">⌘S</n-tag></n-tooltip>",
      webComponentHtml: "<n-tooltip slots=\"label start-icon end-shortcut\" label=\"Save\" content=\"Save changes\"><span slot=\"start\" class=\"icon\" data-content-slot=\"start-icon\" aria-hidden=\"true\">save</span><n-tag slot=\"end\" data-content-slot=\"end-shortcut\" size=\"14\">⌘S</n-tag></n-tooltip>",
    },
  ],
});

export class NTooltip extends NanaosElement {
  static readonly tag = "n-tooltip";

  @property({ reflect: true }) slots?: string;
  @property() label = "Hover me";
  @property() content = "Helpful context";
  @property({ reflect: true }) side: TooltipSide = "top";
  /** Omitted follows the nearest size context, else the documented 16. A removed attribute (null) reads as omitted. */
  @property({ reflect: true }) size?: TooltipSize;
  @property({ reflect: true }) shape: TooltipShape = "round";
  @property({ type: Boolean }) arrow = true;
  @property({ reflect: true }) surface: TooltipSurface = "base";
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ type: Number }) delay = 0;
  @property({ type: Number, attribute: "close-delay" }) closeDelay = 100;
  @property({ type: Boolean, attribute: "dismiss-on-press" }) dismissOnPress = false;

  @state() private phase: Phase = "closed";

  private popupId = `n-tooltip-${++tooltipIdCounter}`;
  private hasCustomTrigger = false;
  private hasDefaultContent = false;
  private openTimer: ReturnType<typeof setTimeout> | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private enterFrame: number | null = null;
  private exitTimer: number | null = null;
  private exitPreferenceObserver: { release(): void } | null = null;
  private contentVisibility = createContentSlotVisibility();
  private dismissedByPress = false;
  private positionFrame: number | null = null;
  private releaseAnchorLayout: (() => void) | null = null;
  private positionResizeObserver: ResizeObserver | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.syncContentVisibility();
    if (this.phase !== "closed") {
      this.syncPosition();
      this.startPositionTracking();
    }
  }

  private syncContentVisibility(): void {
    this.contentVisibility.update(this.popupCandidates(), resolveContentSlots(this.slots, TOOLTIP_CONTENT_SLOTS));
  }

  // Both slot probes read the light DOM once, before the first render. The
  // component renders into its light DOM, so from the second render on the
  // host also contains the rendered .tooltip wrapper — an element with no slot
  // attribute, which a render-time default-slot probe would mistake for author
  // content and then render empty content in place of the content prop.
  // The open watcher runs before the render it causes, never on the first one.
  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      this.phase = this.open ? "open" : "closed";
      this.hasCustomTrigger = Boolean(this.host.querySelector('[slot="trigger"]'));
      this.hasDefaultContent = this.readDefaultSlot();
    } else if (changed.has("open")) {
      this.openChanged(this.open);
    }
    this.syncContentVisibility();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncCustomTrigger();
    if (this.phase === "closed") this.stopPositionTracking();
    else {
      // While it holds its starting style it was placed a moment ago, and
      // placing draws it to measure it, which would restart its rise from
      // there: it is placed again as it opens.
      if (this.phase !== "opening") this.syncPosition();
      this.startPositionTracking();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.host.isConnected) return;
    this.contentVisibility.restore();
    this.clearTimers();
    this.clearMotionTimers();
    this.stopPositionTracking();
  }

  // Measure while hidden before presence opens. Cross-axis collisions shift
  // the hint along its preferred side; only a lack of room on that side flips
  // it. Visible bounds include ancestor overflow clips. Keeping this on the
  // positioner leaves Tooltip's semantic motion intact.
  private syncPosition(): void {
    const win = this.host.ownerDocument.defaultView;
    const anchor = this.host.querySelector<HTMLElement>(".tooltip");
    const positioner = this.host.querySelector<HTMLElement>(".tooltip__positioner");
    if (!win || !anchor || !positioner) return;

    const arrow = positioner.querySelector<HTMLElement>(".tooltip__arrow");
    const display = positioner.style.display;
    const visibility = positioner.style.visibility;
    const transform = positioner.style.transform;
    positioner.style.display = "block";
    positioner.style.visibility = "hidden";
    positioner.style.transform = "none";
    positioner.style.translate = "";
    arrow?.style.removeProperty("inset-inline-start");
    arrow?.style.removeProperty("top");
    positioner.dataset.side = this.side;

    const viewport = win.visualViewport;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? win.innerWidth;
    const height = viewport?.height ?? win.innerHeight;
    const token = win.getComputedStyle(this.host.ownerDocument.documentElement).getPropertyValue("--spacing-16");
    const padding = Number.parseFloat(token) || 0;
    const bounds = { left: left + padding, top: top + padding, right: left + width - padding, bottom: top + height - padding };
    for (const { element, x, y } of this.clippingAncestors(positioner)) {
      const box = element.getBoundingClientRect();
      const scaleX = element.offsetWidth ? box.width / element.offsetWidth : 1;
      const scaleY = element.offsetHeight ? box.height / element.offsetHeight : 1;
      const clientLeft = box.left + element.clientLeft * scaleX;
      const clientTop = box.top + element.clientTop * scaleY;
      if (x) {
        bounds.left = Math.max(bounds.left, clientLeft);
        bounds.right = Math.min(bounds.right, clientLeft + element.clientWidth * scaleX);
      }
      if (y) {
        bounds.top = Math.max(bounds.top, clientTop);
        bounds.bottom = Math.min(bounds.bottom, clientTop + element.clientHeight * scaleY);
      }
    }
    const anchorRect = anchor.getBoundingClientRect();
    // While its enter or exit runs, the positioner's box still carries the
    // transition's current transform, though the style above says none: that
    // much is taken off what is measured.
    const measure = (): DOMRect => {
      const box = positioner.getBoundingClientRect();
      const moved = transitionOffset(win.getComputedStyle(positioner).transform);
      return new DOMRect(box.x - moved.x, box.y - moved.y, box.width, box.height);
    };
    let rect = measure();
    const horizontal = this.side === "top" || this.side === "bottom";
    const rtl = win.getComputedStyle(positioner).direction === "rtl";
    const available = {
      top: anchorRect.top - bounds.top,
      bottom: bounds.bottom - anchorRect.bottom,
      left: anchorRect.left - bounds.left,
      right: bounds.right - anchorRect.right,
    };
    const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
    // right and left are the trigger's inline end and start, so right to left
    // a right popup stands at the trigger's left edge: a side's room is the
    // room at the edge it is drawn at.
    const room = (drawn: TooltipSide): number => available[rtl && !horizontal ? opposite[drawn] : drawn];
    const required = horizontal ? rect.height : rect.width;
    const side = room(this.side) < required && room(this.side) < room(opposite[this.side])
      ? opposite[this.side] : this.side;
    if (side !== this.side) {
      positioner.dataset.side = side;
      rect = measure();
    }

    const crossStart = horizontal ? rect.left : rect.top;
    const crossSize = horizontal ? rect.width : rect.height;
    const visibleStart = horizontal ? bounds.left : bounds.top;
    const visibleEnd = horizontal ? bounds.right : bounds.bottom;
    const anchorVisible = horizontal
      ? anchorRect.right > bounds.left && anchorRect.left < bounds.right
      : anchorRect.bottom > bounds.top && anchorRect.top < bounds.bottom;
    const offset = !anchorVisible ? 0 : crossStart < visibleStart
      ? visibleStart - crossStart
      : crossStart + crossSize > visibleEnd ? visibleEnd - crossStart - crossSize : 0;

    if (offset !== 0) {
      // The stylesheet centres a top or bottom popup with translate -50% from
      // its inline start, which is +50% from its right edge right to left.
      const translate = (horizontal && rtl ? crossSize / 2 : crossSize / -2) + offset;
      positioner.style.translate = horizontal ? `${translate}px 0px` : `0px ${translate}px`;
      if (arrow) {
        const center = horizontal ? anchorRect.left + anchorRect.width / 2 : anchorRect.top + anchorRect.height / 2;
        const arrowOffset = center - crossStart - offset;
        if (horizontal) {
          const inlineOffset = rtl ? crossSize - arrowOffset : arrowOffset;
          arrow.style.insetInlineStart = `${inlineOffset}px`;
        } else arrow.style.top = `${arrowOffset}px`;
      }
    }

    positioner.style.display = display;
    positioner.style.visibility = visibility;
    positioner.style.transform = transform;
  }

  private clippingAncestors(positioner: HTMLElement): { element: HTMLElement; x: boolean; y: boolean }[] {
    const win = this.host.ownerDocument.defaultView;
    if (!win) return [];
    const ancestors: { element: HTMLElement; x: boolean; y: boolean }[] = [];
    for (let element = positioner.parentElement; element; element = element.parentElement) {
      const style = win.getComputedStyle(element);
      const x = /^(auto|scroll|hidden|clip)$/.test(style.overflowX);
      const y = /^(auto|scroll|hidden|clip)$/.test(style.overflowY);
      if (x || y) ancestors.push({ element, x, y });
    }
    return ancestors;
  }

  private requestPositionSync = (): void => {
    const win = this.host.ownerDocument.defaultView;
    if (!win || this.phase === "closed" || this.positionFrame !== null) return;
    this.positionFrame = win.requestAnimationFrame(() => {
      this.positionFrame = null;
      if (this.phase !== "closed" && this.phase !== "opening") this.syncPosition();
    });
  };

  private startPositionTracking(): void {
    const win = this.host.ownerDocument.defaultView;
    const anchor = this.host.querySelector<HTMLElement>(".tooltip");
    const positioner = this.host.querySelector<HTMLElement>(".tooltip__positioner");
    if (!win || !anchor || !positioner || this.releaseAnchorLayout) return;
    this.releaseAnchorLayout = observeAnchorLayout(anchor, this.requestPositionSync);
    win.addEventListener("resize", this.requestPositionSync);
    win.addEventListener("scroll", this.requestPositionSync, true);
    win.visualViewport?.addEventListener("resize", this.requestPositionSync);
    win.visualViewport?.addEventListener("scroll", this.requestPositionSync);
    const Observer = (win as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    this.positionResizeObserver = Observer ? new Observer(this.requestPositionSync) : null;
    this.positionResizeObserver?.observe(positioner);
    for (const { element } of this.clippingAncestors(positioner)) this.positionResizeObserver?.observe(element);
  }

  private stopPositionTracking(): void {
    const win = this.host.ownerDocument.defaultView;
    this.releaseAnchorLayout?.();
    this.releaseAnchorLayout = null;
    this.positionResizeObserver?.disconnect();
    this.positionResizeObserver = null;
    win?.removeEventListener("resize", this.requestPositionSync);
    win?.removeEventListener("scroll", this.requestPositionSync, true);
    win?.visualViewport?.removeEventListener("resize", this.requestPositionSync);
    win?.visualViewport?.removeEventListener("scroll", this.requestPositionSync);
    if (this.positionFrame !== null) win?.cancelAnimationFrame(this.positionFrame);
    this.positionFrame = null;
  }

  // A slotted [slot="trigger"] element replaces the built-in button; it stays
  // owned by its author/framework. The wrapper's hover/focus listeners cover it
  // automatically — we only mirror aria-describedby while the popup is visible.
  private syncCustomTrigger(): void {
    if (!this.hasCustomTrigger) return;
    const el = this.host.querySelector<HTMLElement>('[slot="trigger"]');
    if (!el) return;
    const button = el.matches("button") ? el : el.querySelector<HTMLElement>("button");
    const targets = button && button !== el ? [el, button] : [el];
    for (const target of targets) {
      if (this.phase !== "closed") target.setAttribute("aria-describedby", this.popupId);
      else target.removeAttribute("aria-describedby");
    }
  }

  openChanged(next: boolean): void {
    if (next) this.enterMotion();
    else this.exitMotion();
  }

  private setOpen(next: boolean): void {
    if (this.open === next) return;
    this.open = next;
    this.emit<TooltipChangeDetail>("tooltip-change", { open: next });
  }

  private clearTimers(): void {
    if (this.openTimer) clearTimeout(this.openTimer);
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.openTimer = null;
    this.closeTimer = null;
  }

  private clearMotionTimers(): void {
    this.exitPreferenceObserver?.release();
    this.exitPreferenceObserver = null;
    const win = this.host.ownerDocument.defaultView;
    if (this.enterFrame !== null) win?.cancelAnimationFrame(this.enterFrame);
    if (this.exitTimer) win?.clearTimeout(this.exitTimer);
    this.enterFrame = null;
    this.exitTimer = null;
  }

  private prefersReducedMotion(): boolean {
    const win = this.host.ownerDocument.defaultView;
    return !win || prefersReducedMotion(win, this.host);
  }

  private enterMotion(): void {
    this.clearMotionTimers();
    this.syncPosition();
    // Placing drew the positioner, hidden, to measure it. Its style is read
    // again now that it is not drawn, so the enter starts from not drawn and
    // runs from data-starting-style. Left as it was measured, the browser
    // transitions from that drawn box: the hint appears at full opacity.
    const positioner = this.host.querySelector<HTMLElement>(".tooltip__positioner");
    if (positioner) void positioner.ownerDocument.defaultView?.getComputedStyle(positioner).display;
    if (this.prefersReducedMotion()) {
      this.phase = "open";
      return;
    }
    this.phase = "opening";
    const win = this.host.ownerDocument.defaultView!;
    this.enterFrame = win.requestAnimationFrame(() => {
      this.enterFrame = win.requestAnimationFrame(() => {
        this.enterFrame = null;
        if (this.open) this.phase = "open";
      });
    });
  }

  private exitMotion(): void {
    this.clearMotionTimers();
    if (this.phase === "closed") return;
    if (this.prefersReducedMotion()) {
      this.phase = "closed";
      return;
    }
    this.phase = "closing";
    const win = this.host.ownerDocument.defaultView!;
    const finish = (): void => {
      this.clearMotionTimers();
      if (!this.open) this.phase = "closed";
    };
    // The exit transition rides the positioner (_tooltip.scss), so it holds
    // data-ending-style for as long as that lasts.
    this.enterFrame = win.requestAnimationFrame(() => {
      this.enterFrame = null;
      const positioner = this.host.querySelector<HTMLElement>(".tooltip__positioner");
      const duration = positioner ? getTransitionDurationMs(positioner) : 0;
      if (duration === 0) finish();
      else this.exitTimer = win.setTimeout(finish, duration);
    });
    this.exitPreferenceObserver = observeReducedMotion(this.host, (reduced) => {
      if (reduced) finish();
    });
  }

  private scheduleOpen = (): void => {
    this.clearTimers();
    const trigger = this.host.querySelector<HTMLElement>('[slot="trigger"]');
    // A hint must not compete with a menu opened by the same trigger.
    if (this.dismissedByPress || trigger?.matches('[aria-expanded="true"]')
      || trigger?.querySelector('[aria-expanded="true"]')) return;
    this.openTimer = setTimeout(() => this.setOpen(true), Math.max(0, this.delay));
  };

  private scheduleClose = (): void => {
    this.clearTimers();
    this.closeTimer = setTimeout(() => this.setOpen(false), Math.max(0, this.closeDelay));
  };

  // A touch has no hover to leave: a tap's emulated mouseenter would open the
  // hint and nothing would close it. Mouse and pen hover open as before.
  private handlePointerEnter = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    this.scheduleOpen();
  };

  private handlePointerLeave = (): void => {
    this.dismissedByPress = false;
    this.scheduleClose();
  };

  // Focus opens a hint for the keyboard. Focus that a pointer placed (a click
  // or a tap, html[data-focus-source="pointer"] from the focus-source
  // capability) already has the pointer's own path: hover for a mouse, nothing
  // for a touch. Without the capability the attribute is absent and focus opens.
  private handleFocusIn = (): void => {
    if (this.host.ownerDocument.documentElement.dataset.focusSource === "pointer") return;
    this.scheduleOpen();
  };

  private handleFocusOut = (event: FocusEvent): void => {
    // Focus entering a slotted Popover is still the same activation. Only a
    // fresh visit from outside the Tooltip restores focus-triggered hints.
    if (event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget)) return;
    this.dismissedByPress = false;
    this.scheduleClose();
  };

  private dismissForPress = (): void => {
    if (!this.dismissOnPress) return;
    this.dismissedByPress = true;
    this.clearTimers();
    this.setOpen(false);
    this.clearMotionTimers();
    // Press feedback is immediate, so an opening menu never shares a frame
    // with a fading hint. Ordinary hover exits retain semantic motion.
    this.phase = "closed";
    this.syncCustomTrigger();
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      this.clearTimers();
      this.setOpen(false);
    } else if (event.key === "Enter" || event.key === " ") this.dismissForPress();
  };

  private readDefaultSlot(): boolean {
    // This probe runs before initial projection, while the host still holds
    // only authored nodes, so inspect the authored DOM through Node.
    return snapshotAuthoredChildNodes(this.host).some((node) => {
      if (node.nodeType === 3) return Boolean(node.textContent?.trim());
      if (node.nodeType !== 1) return false;
      return !(node as Element).hasAttribute("slot");
    });
  }

  // Rendering nothing when a slot is empty keeps the popup's flex gap clean.
  private renderPopupSlot(position: "start" | "end") {
    const selected = resolveContentSlots(this.slots, TOOLTIP_CONTENT_SLOTS);
    if (!this.popupCandidates().some(({ element, slot }) => element.getAttribute("slot") === position && !element.hidden && (!selected || selected.includes(slot)))) {
      // The wrapper leaves with its children, so hand the authored nodes back
      // to the host first: they stay candidates for a later selection.
      const wrapper = this.host.querySelector(`:scope > .tooltip > .tooltip__positioner > .tooltip__popup > .tooltip__${position}`);
      const before = this.host.firstChild;
      for (const node of this.authoredSlot(position)) if (wrapper && node.parentNode === wrapper) this.host.insertBefore(node, before);
      return nothing;
    }
    return html`<span class=${`tooltip__${position}`}>${this.slotted(position)}</span>`;
  }

  private popupCandidates(): ContentSlotElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>('[slot="start"], [slot="end"]'))
      .filter((element) => element.parentElement === this.host || (element.parentElement?.matches(".tooltip__start, .tooltip__end") && element.parentElement.parentElement?.matches(".tooltip__popup") && element.closest("n-tooltip") === (this.host as HTMLElement)))
      .map((element) => {
        const position = element.getAttribute("slot") === "end" ? "end" : "start";
        const explicit = element.getAttribute("data-content-slot");
        const slot = explicit && (TOOLTIP_CONTENT_SLOTS.values as readonly string[]).includes(explicit)
          ? explicit
          : position === "end" && !element.matches(".icon, n-icon") ? "end-shortcut" : `${position}-icon`;
        return { element, slot };
      });
  }

  private renderPopupContent() {
    return html`<div class="tooltip__content">${this.hasDefaultContent ? this.slotted() : this.content}</div>`;
  }

  private normalizedSize(): TooltipSize | undefined {
    if (this.size == null) return undefined;
    return TOOLTIP_SIZES.includes(this.size) ? this.size : "16";
  }

  private normalizedSurface(): TooltipSurface {
    return TOOLTIP_SURFACES.includes(this.surface) ? this.surface : "base";
  }

  render() {
    const slots = resolveContentSlots(this.slots, TOOLTIP_CONTENT_SLOTS);
    const visible = this.phase !== "closed";
    const surface = this.normalizedSurface();
    const usesNeutralSurface = surface === "base" || surface === "elevated";
    const size = this.normalizedSize();
    // An omitted size writes no size class: the popup reads --size-context, else 16.
    const popupClassName = [
      "tooltip__popup",
      ...(size === undefined ? [] : [`tooltip__popup--size-${size}`]),
      `tooltip__popup--shape-${this.shape}`,
      `tooltip__popup--surface-${surface}`,
    ].join(" ");
    const neutralSurface = usesNeutralSurface ? "" : undefined;
    const dataOpen = visible ? "" : undefined;

    return html`<div class="tooltip" data-open=${ifDefined(dataOpen)} @pointerenter=${this.handlePointerEnter} @pointerleave=${this.handlePointerLeave} @focusin=${this.handleFocusIn} @focusout=${this.handleFocusOut} @pointerdown=${this.dismissForPress} @click=${this.dismissForPress} @keydown=${this.handleKeyDown}>${this.hasCustomTrigger
      ? this.slotted("trigger")
      : html`<button class="tooltip__trigger" type="button" data-popup-open=${ifDefined(dataOpen)} aria-describedby=${ifDefined(visible ? this.popupId : undefined)}>${this.label}</button>`}<div class="tooltip__positioner" data-open=${ifDefined(dataOpen)} data-side=${this.side} data-starting-style=${ifDefined(this.phase === "opening" ? "" : undefined)} data-ending-style=${ifDefined(this.phase === "closing" ? "" : undefined)}><div class=${popupClassName} id=${this.popupId} role="tooltip" data-surface=${ifDefined(neutralSurface)} data-slots=${ifDefined(slots?.join(" "))}>${this.renderPopupSlot("start")}${this.renderPopupContent()}${this.renderPopupSlot("end")}</div>${this.arrow ? html`<span class=${`tooltip__arrow tooltip__arrow--surface-${surface}`} data-surface=${ifDefined(neutralSurface)} aria-hidden="true"></span>` : nothing}</div></div>`;
  }
}
