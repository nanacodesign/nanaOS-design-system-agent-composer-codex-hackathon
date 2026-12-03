import { html, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { installScrollEdge, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";
import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_DEFAULT, CONTAINER_STYLE_TRANSPARENT_PROP, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";

const SCROLL_AREA_ORIENTATIONS = ["vertical", "horizontal", "both"] as const;
const SCROLL_AREA_PADDINGS = ["0", "10", "16"] as const;
const SCROLL_AREA_MAX_BLOCKS = ["240", "320", "400", "480", "600", "none"] as const;
const SCROLL_AREA_LIST_ROWS =
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Button</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Card</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Dialog</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Input</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">List</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Popover</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Scroll Area</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Select</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Table</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Tooltip</span></a>";
const SCROLL_AREA_VERTICAL_LIST =
  "<n-list label=\"Component directory\" size=\"16\" surface=\"transparent\" divider-style=\"solid\">" +
  SCROLL_AREA_LIST_ROWS +
  "</n-list>";
const SCROLL_AREA_HORIZONTAL_WORD_BLOCKS =
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Button</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Card</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Dialog</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Input</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">List</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Popover</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Scroll Area</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Select</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Table</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Tooltip</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Button</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Card</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Dialog</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Input</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">List</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Popover</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Scroll Area</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Select</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Table</span></div>" +
  "<div class=\"scroll-area__horizontal-item\" style=\"display: grid; place-items: center; flex: none; inline-size: 200px; block-size: 200px; border: var(--border-width-1) solid var(--border-a20); background: var(--background-default); color: var(--foreground-default)\"><span class=\"typography-body-16\">Tooltip</span></div>";
const SCROLL_AREA_HORIZONTAL_PLACEHOLDER_STRIP =
  "<div style=\"display: flex; gap: var(--spacing-64); inline-size: max-content\">" +
  SCROLL_AREA_HORIZONTAL_WORD_BLOCKS +
  "</div>";
const SCROLL_AREA_WIDE_LIST =
  "<n-list label=\"Wide component directory\" size=\"16\" surface=\"transparent\" divider-style=\"solid\" style=\"min-inline-size: var(--container-1200)\">" +
  SCROLL_AREA_LIST_ROWS +
  "</n-list>";

export type ScrollAreaOrientation = (typeof SCROLL_AREA_ORIENTATIONS)[number];
export type ScrollAreaPadding = (typeof SCROLL_AREA_PADDINGS)[number];
export type ScrollAreaMaxBlock = (typeof SCROLL_AREA_MAX_BLOCKS)[number];

const scrollAreaRecipe = defineRecipe({
  name: "Scroll Area",
  slug: "scroll-area",
  reconciliation: {
    signals: ["scroll-area", "scrollarea", "scroll-container", "scrollbox"],
  },
  tag: "n-scroll-area",
  description: "Scrollable viewport for bounded content regions.",
  version: "3.2.0",
  source: "src/components/scroll-area/scroll-area.recipe.ts",
  livePreview: { adapter: "scroll-area" },
  summary:
    "Native scroll container with vertical, horizontal, or two-axis presentation and optional edge fades that indicate remaining content. The documented --scroll-area-scroll-padding-block-start runtime custom property widens block-start focus clearance under content a host pins to the top, with or without edge fades, without changing the fade.",
  props: [
    CONTAINER_STYLE_TRANSPARENT_PROP,
    { name: "orientation", type: ["vertical", "horizontal", "both"], default: "vertical", description: "Scroll axis exposed by the viewport." },
    { name: "padding", type: ["0", "10", "16"], default: "0", description: "Optional viewport padding mapped to the spacing scale. Zero adds no outer spacing, including when edgeFade is enabled. Use 10 or 16 when slotted content does not provide its own inner spacing; 10 mirrors the Notion search scroller inline rhythm." },
    { name: "maxBlock", type: ["240", "320", "400", "480", "600", "none"], default: "240", description: "Maximum block size for the scroll viewport." },
    { name: "edgeFade", attribute: "edge-fade", type: "boolean", default: false, description: "Fade only edges with more content to scroll. Uses the shared Scroll Edge capability with a compact spacing-8 top fade, wider spacing-40 bottom fade, and dimension-24 horizontal fades. A spacing-4 focus safety gutter is added only for padding 10 or 16; padding 0 adds no outer spacing. Reached edges and content that fits remain fully visible. Frames, native scrollbars, and focused rows stay clear." },
    { name: "label", type: "string", default: "Scrollable content", description: "Accessible label for the scrollable region." },
  ],
  variants: {
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    orientation: ["vertical", "horizontal", "both"],
    padding: ["0", "10", "16"],
    maxBlock: ["240", "320", "400", "480", "600", "none"],
  },
  playgroundDefaults: { surface: CONTAINER_STYLE_DEFAULT },
  defaults: {
    surface: CONTAINER_STYLE_DEFAULT,
    orientation: "vertical",
    padding: "0",
    maxBlock: "240",
    edgeFade: false,
    label: "Scrollable content",
  },
  slots: [
    {
      name: "default",
      description: "Optional viewport content.",
      className: "scroll-area__viewport",
      element: "div",
    },
  ],
  packageTypes: [
    "ScrollAreaOrientation",
    "ScrollAreaPadding",
    "ScrollAreaMaxBlock",
  ],
  tokens: {},
  states: ["default", "focus-visible"],
  capabilities: {
    surface: { containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY },
    interaction: {
      nativeControl: "scroll container",
      scrollEdge: { runtime: "interaction/scroll-edge", enabledBy: "edgeFade" },
      focus: ["focus-visible"],
      stateSync: ["data-orientation", "data-container-surface", "data-padding", "data-max-block", "data-edge-fade", "data-scroll-edge-top", "data-scroll-edge-right", "data-scroll-edge-bottom", "data-scroll-edge-left"],
    },
  },
  accessibility: {
    ariaRequirements: [
      "Scrollable region is focusable with tabindex='0' while its content overflows, so a keyboard user can scroll it; a region whose content fits takes no tab stop. Static markup keeps tabindex='0'.",
      "Scrollable region has an accessible label.",
      "Content remains reachable through native keyboard and assistive technology scrolling.",
      "The focused row is revealed outside the fade; the frame focus ring and native scrollbar gutters remain unmasked. Forced colors disables masking.",
    ],
    requiresFocusVisible: true,
  },
  semantics: {
    root: { element: "div", class: "scroll-area", requiredAttributes: ["data-orientation", "data-container-surface", "data-padding", "data-max-block"] },
    scrollport: { element: "div", class: "scroll-area__scrollport", requiredAttributes: ["tabindex='0'", "role='region'", "aria-label"] },
    viewport: { element: "div", class: "scroll-area__viewport" },
  },
  constraints: [
    "Use Scroll Area only when the region needs a bounded scroll viewport.",
    "Use surface='transparent' when Scroll Area is embedded inside an existing surface such as Dialog.",
    "Slot List directly inside Scroll Area when the scrollable content is a selectable or navigational result list.",
    "Do not hide overflowing content without preserving keyboard access to the scroll container.",
    "Opt into edge-fade on Scroll Area, independently of Radio Group or List. Keep fixed headers and actions outside its default slot.",
    "Block-start focus clearance is consumer-set through the documented --scroll-area-scroll-padding-block-start runtime custom property, for example under sticky titles a host pins inside the viewport. Its fallback stays on the consuming declaration (auto, or the Scroll Edge top extent with edge-fade), so Scroll Area introduces no component token. Set it on the host — never override .scroll-area__scrollport or the Scroll Edge extents.",
    "Components reference semantic tokens only — never primitives.",
  ],
  examples: [
    {
      id: "default",
      title: "Vertical",
      previewLabel: "Long List child + max-block=240",
      group: "Scroll Area",
      props: { orientation: "vertical", surface: "outlined", padding: "0", maxBlock: "240" },
      html:
        "<n-scroll-area orientation=\"vertical\" surface=\"outlined\" padding=\"0\" max-block=\"240\" label=\"Component directory\">" +
        SCROLL_AREA_VERTICAL_LIST +
        "</n-scroll-area>",
      webComponentHtml:
        "<n-scroll-area orientation=\"vertical\" surface=\"outlined\" padding=\"0\" max-block=\"240\" label=\"Component directory\">" +
        SCROLL_AREA_VERTICAL_LIST +
        "</n-scroll-area>",
    },
    {
      id: "edge-fade",
      title: "Edge fade",
      previewLabel: "Scroll to reveal content; reached edges become clear",
      group: "Scroll Edge",
      props: { edgeFade: "true", surface: "outlined", maxBlock: "240" },
      html: "<n-scroll-area surface=\"outlined\" edge-fade label=\"Fading component directory\">" + SCROLL_AREA_VERTICAL_LIST + "</n-scroll-area>",
      webComponentHtml: "<n-scroll-area surface=\"outlined\" edge-fade label=\"Fading component directory\">" + SCROLL_AREA_VERTICAL_LIST + "</n-scroll-area>",
    },
    {
      id: "horizontal",
      title: "Horizontal",
      previewLabel: "Horizontal word blocks wider than its viewport",
      group: "Orientation",
      props: { orientation: "horizontal", surface: "outlined", padding: "16", maxBlock: "none" },
      html:
        "<n-scroll-area orientation=\"horizontal\" surface=\"outlined\" padding=\"16\" max-block=\"none\" label=\"CSS Grid reference gallery\">" +
        SCROLL_AREA_HORIZONTAL_PLACEHOLDER_STRIP +
        "</n-scroll-area>",
      webComponentHtml:
        "<n-scroll-area orientation=\"horizontal\" surface=\"outlined\" padding=\"16\" max-block=\"none\" label=\"CSS Grid reference gallery\">" +
        SCROLL_AREA_HORIZONTAL_PLACEHOLDER_STRIP +
        "</n-scroll-area>",
    },
    {
      id: "both",
      title: "Both axes",
      previewLabel: "Wide long List child + max-block=240",
      group: "Orientation",
      props: { orientation: "both", surface: "outlined", padding: "0", maxBlock: "240" },
      html:
        "<n-scroll-area orientation=\"both\" surface=\"outlined\" padding=\"0\" max-block=\"240\" label=\"Wide component directory\">" +
        SCROLL_AREA_WIDE_LIST +
        "</n-scroll-area>",
      webComponentHtml:
        "<n-scroll-area orientation=\"both\" surface=\"outlined\" padding=\"0\" max-block=\"240\" label=\"Wide component directory\">" +
        SCROLL_AREA_WIDE_LIST +
        "</n-scroll-area>",
    },
  ],
});

export class NScrollArea extends NanaosElement {
  static readonly tag = "n-scroll-area";

  @property({ reflect: true }) surface?: ContainerStyle;
  @property({ reflect: true }) orientation: ScrollAreaOrientation = "vertical";
  @property({ reflect: true }) padding: ScrollAreaPadding = "0";
  @property({ reflect: true, attribute: "max-block" }) maxBlock: ScrollAreaMaxBlock = "240";
  @property({ type: Boolean, reflect: true, attribute: "edge-fade" }) edgeFade = false;
  @property() label = "Scrollable content";

  private scrollport?: HTMLElement;
  private viewport?: HTMLElement;
  private scrollEdge?: ScrollEdgeHandle;
  // A tab stop only while the content overflows: until it is measured the
  // region stays focusable, as static markup is.
  @state() private overflowing = true;
  private overflowObserver?: ResizeObserver;

  override connectedCallback() { super.connectedCallback(); this.syncScrollEdge(); this.syncOverflow(); }
  protected override updated(changed: PropertyValues<this>) { super.updated(changed); this.syncScrollEdge(); this.syncOverflow(); }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.scrollEdge?.release();
    this.scrollEdge = undefined;
    this.overflowObserver?.disconnect();
    this.overflowObserver = undefined;
  }

  // The scrollport and its content both resize the overflow: a list that
  // grows past max-block becomes scrollable, and focusable, as it does.
  private syncOverflow() {
    const port = this.scrollport;
    if (!port?.isConnected || typeof ResizeObserver === "undefined") return;
    if (!this.overflowObserver) {
      this.overflowObserver = new ResizeObserver(() => this.measureOverflow());
      this.overflowObserver.observe(port);
      if (this.viewport) this.overflowObserver.observe(this.viewport);
    }
    this.measureOverflow();
  }

  private measureOverflow() {
    const port = this.scrollport;
    if (!port) return;
    const overflowing = port.scrollHeight > port.clientHeight + 1 || port.scrollWidth > port.clientWidth + 1;
    if (overflowing !== this.overflowing) this.overflowing = overflowing;
  }

  private syncScrollEdge() {
    if (this.edgeFade && this.scrollport?.isConnected && this.viewport) {
      this.scrollEdge ??= installScrollEdge(this.scrollport, { content: this.viewport });
      this.scrollEdge.refresh();
    } else {
      this.scrollEdge?.release();
      this.scrollEdge = undefined;
    }
  }

  private normalizeOption<T extends string>(value: string, values: readonly T[], fallback: T): T {
    return values.includes(value as T) ? (value as T) : fallback;
  }

  private normalizedOrientation(): ScrollAreaOrientation {
    return this.normalizeOption(this.orientation, SCROLL_AREA_ORIENTATIONS, scrollAreaRecipe.defaults.orientation as ScrollAreaOrientation);
  }

  private normalizedPadding(): ScrollAreaPadding {
    return this.normalizeOption(this.padding, SCROLL_AREA_PADDINGS, scrollAreaRecipe.defaults.padding as ScrollAreaPadding);
  }

  private normalizedMaxBlock(): ScrollAreaMaxBlock {
    return this.normalizeOption(this.maxBlock, SCROLL_AREA_MAX_BLOCKS, scrollAreaRecipe.defaults.maxBlock as ScrollAreaMaxBlock);
  }

  render() {
    const surface: Record<string, string | undefined> = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface);
    return html`<div class="scroll-area" data-container-surface=${ifDefined(surface["data-container-surface"])} data-surface=${ifDefined(surface["data-surface"])} data-orientation=${this.normalizedOrientation()} data-padding=${this.normalizedPadding()} data-max-block=${this.normalizedMaxBlock()} data-edge-fade=${ifDefined(this.edgeFade ? "" : undefined)}><div class="scroll-area__scrollport" tabindex=${ifDefined(this.overflowing ? "0" : undefined)} role="region" aria-label=${this.label} ${ref((element?: Element) => { this.scrollport = element as HTMLElement | undefined; })}><div class="scroll-area__viewport" ${ref((element?: Element) => { this.viewport = element as HTMLElement | undefined; })}>${this.slotted()}</div></div></div>`;
  }
}
