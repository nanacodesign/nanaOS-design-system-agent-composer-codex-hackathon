import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_DEFAULT, CONTAINER_STYLE_TRANSPARENT_PROP, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";
import {
  createAnchoredOverlayController,
  type AnchoredOverlayController,
} from "../../capabilities/overlay/anchored-overlay";
import {
  type AnchorPlacement,
  type OverlayPositionStyle,
} from "../../capabilities/overlay/positioning";
import { hasOverlayRegionContent, overlayHead } from "../../capabilities/overlay/content";
import { contentInlineSize } from "../../capabilities/overlay/fit-content";
import { anchorRectFrom, createFocusReturn, createVirtualAnchor, type OverlayAnchorRect } from "../../capabilities/overlay/rect-anchor";

export type PopoverSide = "top" | "right" | "bottom" | "left";
const POPOVER_WIDTHS = ["fixed", "content"] as const;
export type PopoverWidth = (typeof POPOVER_WIDTHS)[number];
const POPOVER_RADII = ["8", "10", "12", "14", "16", "20", "24"] as const;
export type PopoverBorderRadius = (typeof POPOVER_RADII)[number];

/** Viewport coordinates, as getBoundingClientRect() reports them. A caret has no width. */
export type PopoverAnchorRect = OverlayAnchorRect;

export type PopoverChangeDetail = {
  open: boolean;
};

let popoverIdCounter = 0;

// anchorRect: the catalog page plays the editor (page-scripts.mjs). The
// Popover stands beside the text and anchors to the rectangle the page gives it.
const PO_SELECTION = `<div class="popover-demo-editor" data-popover-demo="selection"><n-prompt-input label="Article body" value="Select a few words in this sentence, and a toolbar opens above them."></n-prompt-input><n-popover aria-label="Text formatting" side="top" width="content" border-radius="12" anchor-rect='{"x":0,"y":0,"width":0,"height":0}' style="--popover-padding: var(--spacing-6)"><n-toolbar size="14" label="Text formatting"><n-toggle slots="start-icon" surface="transparent" label="Bold" start-icon="format_bold"></n-toggle><n-toggle slots="start-icon" surface="transparent" label="Italic" start-icon="format_italic"></n-toggle><n-button slots="icon-only" icon="link" surface="transparent" shape="rectangle" label="Link"></n-button></n-toolbar></n-popover></div>`;

// Showcase: the account panel at the foot of a Pane. The build reads these
// top-level const string literals statically. Every part is an existing host:
// the Sidebar frames one Pane, the Navigation List owns the account row, and a
// transparent Selection List holds the account's email as its title and its commands.
const PO_ACCOUNT_LIST = `<n-selection-list surface="transparent" options='{"titleKind":"text","slots":[{"type":"single-selection","title":"you@example.com","items":[{"label":"My account","icon":"account_circle","attributes":{"as":"a","href":"#account"}},{"label":"Log out","icon":"logout"}]}]}'></n-selection-list>`;
const PO_ACCOUNT_ROW = `<button slot="trigger" class="navigation-list__row" type="button"><n-avatar data-content-slot="avatar" size="24" fallback="YN" alt=""></n-avatar><span class="navigation-list__label">Your name</span><span class="icon navigation-list__end-icon" aria-hidden="true">unfold_more</span></button>`;
const PO_ACCOUNT_FOOTER = `<n-navigation-list slot="footer" slots="label avatar end-icon"><ul class="navigation-list__list"><li class="navigation-list__item"><n-popover side="top" align="start" aria-label="Account">${PO_ACCOUNT_ROW}${PO_ACCOUNT_LIST}</n-popover></li></ul></n-navigation-list>`;
const PO_PANE_ROWS = `<n-navigation-list label="Content"><ul class="navigation-list__list"><li class="navigation-list__item"><a class="navigation-list__row" href="#articles" aria-current="page"><span class="icon" aria-hidden="true">article</span><span class="navigation-list__label">Articles</span></a></li><li class="navigation-list__item"><a class="navigation-list__row" href="#media"><span class="icon" aria-hidden="true">image</span><span class="navigation-list__label">Media</span></a></li><li class="navigation-list__item"><a class="navigation-list__row" href="#scheduled"><span class="icon" aria-hidden="true">schedule</span><span class="navigation-list__label">Scheduled</span></a></li></ul></n-navigation-list>`;
const PO_PANE_CANVAS = `<section slot="inset"><div class="sidebar-demo-canvas typography-composition" data-gap="14" data-composition-id="g14/title:14/body:14"><strong class="typography-title-14" data-composition-role="title" data-composition-slot="title">The account row opens the account panel</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Press the row at the foot of the Pane. Collapse the Sidebar with its toggle: the row shrinks to the avatar and the panel still opens beside it.</span></div></section>`;
const PO_ACCOUNT_PANE = `<div class="sidebar-demo-frame"><n-sidebar label="Admin navigation" collapsible="icon"><n-pane slots="heading pane-trigger footer"><h2 slot="heading">Admin</h2>${PO_PANE_ROWS}${PO_ACCOUNT_FOOTER}</n-pane>${PO_PANE_CANVAS}</n-sidebar></div>`;

const popoverRecipe = defineRecipe({
  name: "Popover",
  slug: "popover",
  reconciliation: {
    signals: ["popover", "popup", "flyout", "overlay-panel"],
  },
  tag: "n-popover",
  description: "Non-modal floating surface opened by a button trigger.",
  version: "3.0.0",
  source: "src/components/popover/popover.recipe.ts",
  summary:
    "Recipe-backed click Popover with dialog semantics, a single side placement axis, and the shared overlay content anatomy (head, body, actions), [data-popup-open], [data-open], [data-side], [data-starting-style], [data-ending-style], Escape dismissal, and outside-press dismissal. Geometry, viewport collision correction, dismissal, and presence lifecycle consume the shared anchored-overlay capability. The documented --popover-inline-size, --popover-padding, --popover-max-block-size, and --popover-offset runtime custom properties configure popup geometry without overriding component selectors.",
  props: [
    CONTAINER_STYLE_TRANSPARENT_PROP,
    { name: "label", type: "string", default: "Click here", description: "Trigger button label." },
    { name: "heading", type: "string", default: "", description: "Optional popup title. A non-empty value labels the dialog and renders the shared overlay head, Text Composition g14/title:16/body:14:dim1: a title-14 caption in foreground-default, not a section heading." },
    { name: "description", type: "string", default: "", description: "Optional supporting copy below the title, body-14 in foreground-dim1. It also describes the dialog through aria-describedby." },
    { name: "ariaLabel", type: "string", default: "Popover", description: "Accessible dialog name used when heading is empty. Set with aria-label in HTML." },
    { name: "side", type: ["top", "right", "bottom", "left"], default: "bottom", description: "Preferred side of the trigger." },
    { name: "align", type: ["start", "center", "end"], default: "center", description: "Cross-axis alignment against the anchor. center centers the popup on the anchor; start and end line it up with the anchor's leading or trailing edge." },
    { name: "borderRadius", attribute: "border-radius", type: [...POPOVER_RADII], default: "16", description: "Popup corner radius from semantic border-radius tokens. The trigger keeps its own shape." },
    { name: "anchor", type: "string", default: "", description: "Optional ancestor selector resolved with closest(). The popup positions against that element instead of the trigger, e.g. an input group that contains the trigger." },
    { name: "anchorRect", attribute: "anchor-rect", type: "{ x: number; y: number; width?: number; height?: number }", default: "", systemIndex: true, playgroundControl: false, description: "Rectangle in viewport coordinates (x, y, width, height, as getBoundingClientRect() reports them) the popup anchors to instead of a trigger: a text selection or the caret inside an editor. Set it as a property (a DOMRect works) or as JSON in the anchor-rect attribute, and set it again while the popup is open when the text scrolls or the selection moves. While it is set no built-in trigger renders: the consumer sets open, and popover-change reports a dismissal. side, align, flipping and the top layer work as they do with a trigger. Focus stays where it was when the popup opens and returns there when the popup closes with focus inside it." },
    { name: "width", type: [...POPOVER_WIDTHS], default: "fixed", description: "Popup width. fixed is --popover-inline-size (320 by default). content ends at the content's longest line, even where text wraps, and --popover-inline-size is then the most it takes. Both stop 16px short of each viewport edge." },
    { name: "open", type: "boolean", default: false, description: "Whether the popover is open." },
  ],
  variants: {
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    side: ["top", "right", "bottom", "left"],
    align: ["start", "center", "end"],
    borderRadius: [...POPOVER_RADII],
  },
  playgroundDefaults: { surface: CONTAINER_STYLE_DEFAULT },
  defaults: {
    surface: CONTAINER_STYLE_DEFAULT,
    label: "Click here",
    heading: "",
    description: "",
    ariaLabel: "Popover",
    side: "bottom",
    align: "center",
    borderRadius: "16",
    open: "false",
  },
  slots: [
    {
      name: "trigger",
      description: "Optional custom trigger that replaces the built-in button. Must be a focusable, button-like element; the popover anchors to it and wires aria-haspopup/expanded/controls and toggle-on-activation. A Navigation List row can be the trigger, such as the account row at the foot of a Pane: it keeps its row box, and in a Sidebar collapsed to the icon rail it shrinks to its avatar.",
      className: "",
      element: "button",
    },
    {
      name: "default",
      description: "Body region after the head: what the person sets or reads, such as a Radio Group, a Field, or a sentence with a link. Commands that finish the popover go in actions.",
      className: "popover__body",
      element: "div",
    },
    {
      name: "actions",
      description: "Commands that finish the popover with the body's values, such as Reset / Apply: put slot=\"actions\" on each n-button. They render last, end-aligned.",
      className: "popover__actions",
      element: "div",
    },
  ],
  tokens: {},
  previewCss: `
.preview-table {
  overflow: visible;
}

.data-table__preview-items,
.data-table__preview-items {
  justify-content: center;
}

.popover-demo-editor {
  inline-size: var(--container-400);
  max-inline-size: var(--container-full);
}

.popover-demo-editor n-prompt-input {
  display: block;
}
  `,
  states: ["closed", "open", "focus-visible", "starting", "ending"],
  capabilities: {
    surface: { containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY },
    interaction: {
      nativeControl: "button",
      roles: ["dialog"],
      keyboard: ["Enter", "Space", "Escape"],
      event: "popover-change",
      stateSync: ["data-popup-open", "data-open", "data-side", "data-starting-style", "data-ending-style", "aria-expanded"],
    },
    overlay: {
      positioning: {
        strategy: "fixed",
        anchor: "trigger",
        placement: "bottom-center",
        matchWidth: false,
        firstFrame: "measure-before-open",
      },
      dismiss: { escapeKey: true, outsidePress: true },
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
      "Trigger is a native button with aria-haspopup='dialog' and aria-expanded.",
      "Trigger uses aria-controls while open to reference the popup dialog.",
      "Popup uses role='dialog' and is labelled by the optional visible title.",
      "When title is empty, aria-label names the popup dialog.",
      "Escape and outside press dismiss the popup. When the popup closes with focus inside it, focus returns to where it was when the popup opened: the trigger, for a person who opened it from the keyboard.",
      "Anchored to a rectangle (anchorRect) the popup has no trigger: focus stays in the text that had it, the popup follows it in the tab order where the host stands in the document, and focus returns to that text when the popup closes with focus inside it.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "trigger.Enter": "Toggle the popover.",
      "trigger.Space": "Toggle the popover.",
      "document.Escape": "Close the popover; focus inside it returns to the trigger.",
    },
  },
  packageTypes: ["PopoverChangeDetail", "PopoverSide", "PopoverWidth", "PopoverBorderRadius", "PopoverAnchorRect"],
  constraints: [
    "Popover is non-modal; use Dialog for blocking flows.",
    "Popover owns arbitrary compact panel content such as checkboxes, ranges, date fields, match-mode controls, and Apply / Reset actions.",
    "Heading and description are content inputs, not a visual axis. Empty values render no title or description rows; ariaLabel must still name the dialog.",
    "Content follows the shared overlay anatomy (src/capabilities/overlay/content): head, body, actions, in that order, the same regions Hover Card, Dialog, and Drawer use, so one body moves between them unchanged. Body holds what the person sets or reads; actions hold commands that finish the popover.",
    "The head is the shared overlay head, Text Composition g14/title:16/body:14:dim1. The title is a plain caption, not an h2/h3 section heading. Regions sit spacing-12 apart and the head adds spacing-4, so head → body measures the spacing-16 inset; body content keeps its spacing-8 cadence; actions sit last, end-aligned with spacing-8.",
    "Popup width, padding, and max-height are consumer-set through the documented --popover-inline-size / --popover-padding / --popover-max-block-size runtime custom properties, and the least distance from the viewport's edges through --popover-viewport-inset (16 by default, 8 for a row trigger). Their semantic fallbacks stay directly on the consuming CSS properties, so Popover introduces no pure-alias component tokens. Set overrides on the host — never override .popover__popup or .popover__positioner.",
    "The popup never grows past the viewport less the 16px collision inset on each side, the same cap Hover Card keeps, so a 320 popup on a 320 phone narrows instead of running off the screen. width=content measures where the content ends (every text line box and every empty leaf element, through the overlay fit capability) when the popup opens and when the viewport width changes, and ends the popup there: a wrapped description keeps its line breaks and loses the empty strip after its longest line. Content that fills its line, such as a full-width field or end-aligned actions, keeps the popup at --popover-inline-size.",
    "side (top | right | bottom | left) represents the preferred placement. align (start | center | end) composes with side and defaults to center, matching Hover Card; a field-anchored Popover such as a date picker sets align=\"start\" so the panel drops from the field's leading edge. Popups flip to the opposite side when the preferred axis cannot fit, and shift only along the alignment axis so they never cover the trigger.",
    "border-radius maps to --border-radius-{8,10,12,14,16,20,24} on the popup (10 and 14: the Rich Text Editor's block menu and selection menu, Notion's measured corners). The default is 16; set the public border-radius attribute instead of overriding the popup selector.",
    "Use Popover for complex filter panels. Use Select for a single closed value, Dropdown Menu for command/menu choices, and Combobox when typing filters predefined options.",
    "Popover may share anchored popup treatment with Combobox, Select, and Dropdown Menu, but its built-in trigger remains an outlined round Button and its popup keeps dialog semantics for arbitrary controls.",
    "The fixed popup measures its trigger and commits side-specific top/left before exposing [data-open], matching Combobox first-frame positioning without adopting listbox or menu semantics.",
    "Popover and Hover Card share the anchored-overlay capability for geometry, collision correction, dismissal, and presence motion; their activation and accessibility contracts remain separate.",
    "While visible, the positioner (popover=\"manual\") is promoted to the native top layer, so a Popover inside a contained, transformed, or scrolling ancestor (a container-type page column, a Drawer, a Dialog) anchors in viewport coordinates and is not clipped. It stays in place in the DOM, so events, focus order, outside-press containment, and inherited tokens are unchanged; z-index does not apply there.",
    "Expose boolean state through presence attributes.",
    "The built-in trigger reuses the outlined round Button presentation instead of picker-field styling.",
    "A custom trigger replaces the built-in button via slot='trigger'; the popover anchors to it and synchronizes aria-haspopup/expanded/controls. The slotted element must be focusable and button-like so Enter/Space activate it.",
    "A Navigation List row used as the trigger (the account row at the foot of a Pane) keeps its row box: the host and its root step out of the layout (display: contents), so the row fills its item and, in a Sidebar collapsed to the icon rail, shrinks to its avatar while the popup still opens beside it. Every other authored trigger keeps the inline-block host. The account panel holds one transparent Selection List: the account's email as its title, then the account's commands; the row already shows the avatar and the name, so the panel does not repeat them. Its popup lines up with the row: a row trigger shifts the popup only to the spacing-8 inset the Sidebar row keeps from the viewport edge, not to 16.",
    "anchorRect anchors the popup to a rectangle the consumer supplies in viewport coordinates, for a toolbar above a text selection or a link editor at the caret. The rectangle stands in for the trigger in the anchored-overlay capability, so placement, flipping, the viewport inset and the top layer are the same. The Popover does not watch the text: the consumer sets the rectangle again when the selection moves or the text scrolls, sets open, and listens for popover-change to learn about Escape and an outside press. The host takes no box while it has no trigger.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  events: [
    { name: "popover-change", detail: "{ open: boolean }", description: "Fires when the popover opens or closes." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Popover",
      props: {
        heading: "Popover",
        description: "Place supporting controls or compact content here.",
      },
      html: "<n-popover label=\"Click here\" heading=\"Popover\" description=\"Place supporting controls or compact content here.\"></n-popover>",
      webComponentHtml: "<n-popover label=\"Click here\" heading=\"Popover\" description=\"Place supporting controls or compact content here.\"></n-popover>",
    },
    {
      id: "filter-panel",
      title: "Filter panel",
      group: "Composition",
      props: { label: "Filters", heading: "Filters", description: "Refine visible results." },
      html: "<n-popover label=\"Filters\" heading=\"Filters\" description=\"Refine visible results.\" style=\"--popover-max-block-size: var(--container-480)\"><n-field-set kind=\"question\" size=\"14\" legend=\"Status\"><n-checkbox checked label=\"Ready\"></n-checkbox><n-checkbox label=\"In progress\"></n-checkbox><n-checkbox label=\"Needs review\"></n-checkbox></n-field-set><n-field size=\"14\" label=\"Due date\"><n-date-input size=\"14\" label=\"\" value=\"2026-06-12\"></n-date-input></n-field><n-field size=\"14\" label=\"Match score\"><n-slider size=\"14\" label=\"\" value=\"64\"></n-slider></n-field><n-button slot=\"actions\" size=\"14\" surface=\"outlined\"><span class=\"button__label\">Reset</span></n-button><n-button slot=\"actions\" size=\"14\" surface=\"filled\"><span class=\"button__label\">Apply</span></n-button></n-popover>",
      webComponentHtml: "<n-popover label=\"Filters\" heading=\"Filters\" description=\"Refine visible results.\" style=\"--popover-max-block-size: var(--container-480)\"><n-field-set kind=\"question\" size=\"14\" legend=\"Status\"><n-checkbox checked label=\"Ready\"></n-checkbox><n-checkbox label=\"In progress\"></n-checkbox><n-checkbox label=\"Needs review\"></n-checkbox></n-field-set><n-field size=\"14\" label=\"Due date\"><n-date-input size=\"14\" label=\"\" value=\"2026-06-12\"></n-date-input></n-field><n-field size=\"14\" label=\"Match score\"><n-slider size=\"14\" label=\"\" value=\"64\"></n-slider></n-field><n-button slot=\"actions\" size=\"14\" surface=\"outlined\"><span class=\"button__label\">Reset</span></n-button><n-button slot=\"actions\" size=\"14\" surface=\"filled\"><span class=\"button__label\">Apply</span></n-button></n-popover>",
    },
    {
      id: "container",
      title: "Content only",
      group: "Composition",
      props: { ariaLabel: "Task actions" },
      html: "<n-popover aria-label=\"Task actions\" label=\"Actions\" style=\"--popover-inline-size: var(--container-240); --popover-padding: var(--spacing-6)\"><n-button surface=\"transparent\" size=\"14\"><span class=\"button__label\">Edit task</span></n-button><n-button surface=\"transparent\" size=\"14\"><span class=\"button__label\">Duplicate</span></n-button><n-button surface=\"transparent\" size=\"14\" destructive><span class=\"button__label\">Delete</span></n-button></n-popover>",
      webComponentHtml: "<n-popover aria-label=\"Task actions\" label=\"Actions\" style=\"--popover-inline-size: var(--container-240); --popover-padding: var(--spacing-6)\"><n-button surface=\"transparent\" size=\"14\"><span class=\"button__label\">Edit task</span></n-button><n-button surface=\"transparent\" size=\"14\"><span class=\"button__label\">Duplicate</span></n-button><n-button surface=\"transparent\" size=\"14\" destructive><span class=\"button__label\">Delete</span></n-button></n-popover>",
    },
    {
      id: "custom-trigger",
      title: "Custom trigger",
      group: "Composition",
      props: {},
      html: "<n-popover heading=\"Upgrade to Pro\" description=\"Unlock shared workspaces and advanced filters.\"><button slot=\"trigger\" class=\"button button--filled button--16\" type=\"button\"><span class=\"button__label\">Get more</span></button></n-popover>",
      webComponentHtml: "<n-popover heading=\"Upgrade to Pro\" description=\"Unlock shared workspaces and advanced filters.\"><button slot=\"trigger\" class=\"button button--filled button--16\" type=\"button\"><span class=\"button__label\">Get more</span></button></n-popover>",
    },
    {
      id: "anchor-rect-selection",
      title: "Toolbar above a selection (anchorRect)",
      group: "Anchor",
      previewCustomElement: true,
      props: { side: "top", width: "content", ariaLabel: "Text formatting" },
      html: PO_SELECTION,
      webComponentHtml: PO_SELECTION,
    },
    {
      id: "sides",
      title: "Sides",
      group: "Variants",
      props: {},
      html: "<n-popover side=\"top\" label=\"Top\" heading=\"Top popover\" description=\"Placed above the trigger.\"></n-popover>",
      webComponentHtml: "<n-popover side=\"top\" label=\"Top\" heading=\"Top popover\" description=\"Placed above the trigger.\"></n-popover>",
    },
    {
      id: "account-panel-pane",
      title: "Account panel in a Pane",
      group: "Composition",
      previewCustomElement: true,
      props: { side: "top", align: "start" },
      html: PO_ACCOUNT_PANE,
      webComponentHtml: PO_ACCOUNT_PANE,
    },
  ],
});

export class NPopover extends NanaosElement {
  static readonly tag = "n-popover";

  @property({ reflect: true }) surface?: ContainerStyle;
  @property({ attribute: "label" }) label = "Click here";
  @property() heading = "";
  @property() description = "";
  @property({ attribute: "aria-label" }) ariaLabel: string | null = "Popover";
  @property({ reflect: true }) side: PopoverSide = "bottom";
  @property({ reflect: true }) align: "start" | "center" | "end" = "center";
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: PopoverBorderRadius;
  @property() anchor = "";
  @property({ attribute: "anchor-rect" }) anchorRect: PopoverAnchorRect | string | null = null;
  @property({ reflect: true }) width: PopoverWidth = "fixed";
  @property({ type: Boolean, reflect: true }) open = false;

  @state() private visible = false;
  // The viewport width the popup was last fitted at; 0 while it waits to fit.
  private fittedViewport = 0;
  @state() private positionStyle: OverlayPositionStyle = {};

  private headingId = `n-popover-heading-${++popoverIdCounter}`;
  private popupId = `n-popover-popup-${popoverIdCounter}`;
  private descriptionId = `n-popover-description-${popoverIdCounter}`;
  private overlay: AnchoredOverlayController | null = null;
  private triggerElement: HTMLElement | null = null;
  private customTrigger: HTMLElement | null = null;
  private hasCustomTrigger = false;

  // A Navigation List row trigger: the account row at the foot of a Pane.
  private rowTrigger(): boolean {
    return this.authoredTrigger()?.matches(".navigation-list__row") ?? false;
  }

  // The trigger is the Popover's own authored child with slot="trigger". A
  // slot="trigger" deeper inside the popup belongs to the host that holds it,
  // such as a Dropdown Menu in the popup, and never opens or closes this one.
  private authoredTrigger(): HTMLElement | null {
    return this.authoredSlot("trigger").find((node): node is HTMLElement => node instanceof HTMLElement) ?? null;
  }
  // anchorRect: the rectangle the popup anchors to instead of a trigger, the
  // stable stand-in the controller measures, and the focus to give back.
  private rect: DOMRect | null = null;
  private readonly rectAnchor = createVirtualAnchor(() => this.rect);
  private readonly focusReturn = createFocusReturn(() => this.host.ownerDocument);

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated || changed.has("anchorRect")) this.rect = anchorRectFrom(this.anchorRect);
    if (!this.hasUpdated) {
      this.visible = this.open;
      if (this.open && this.rect) this.focusReturn.capture();
      this.hasCustomTrigger = this.authoredTrigger() !== null;
      this.overlay = createAnchoredOverlayController({
        host: this.host,
        getAnchor: () =>
          (this.rect ? this.rectAnchor : null) ??
          (this.anchor ? this.host.parentElement?.closest<HTMLElement>(this.anchor) : null) ??
          this.triggerElement ??
          this.authoredTrigger() ??
          this.host.querySelector<HTMLElement>(".popover__trigger"),
        getPositioner: () =>
          this.host.querySelector<HTMLElement>(".popover__positioner"),
        getPopup: () => this.host.querySelector<HTMLElement>(".popover__popup"),
        getPlacement: () => this.anchorPlacement(),
        getOpen: () => this.open,
        onVisibleChange: (visible) => {
          this.visible = visible;
          this.syncCustomTrigger();
        },
        onPositionChange: (style) => {
          this.positionStyle = style;
        },
        onDismiss: () => this.setOpen(false),
        dismiss: { escapeKey: true, outsidePress: true },
        // A Sidebar row sits spacing-8 from the viewport edge, so the popup a
        // row opens lines up with it instead of shifting to the 16px inset.
        // A composition may set its own inset through --popover-viewport-inset
        // (the Rich Text Editor's block menu: 12).
        collisionPaddingProperty: () => (getComputedStyle(this.host).getPropertyValue("--popover-viewport-inset").trim() ? "--popover-viewport-inset" : this.rowTrigger() ? "--spacing-8" : "--spacing-16"),
      });
      return;
    }
    if (changed.has("open")) this.openChanged();
    if (changed.has("side") || changed.has("align")) this.placementChanged();
    // The rectangle moved while the popup is open: follow it on the next frame.
    if (changed.has("anchorRect") && !changed.has("open")) this.overlay?.requestPositionSync();
  }

  protected override updated(changed: PropertyValues<this>): void {
    const firstRender = !this.rendered;
    super.updated(changed);
    this.captureCustomTrigger();
    this.overlay?.afterRender();
    if (changed.has("width")) this.fittedViewport = 0;
    this.fitWidth();
    if (!firstRender) return;
    // First render only, after the per-render hook.
    this.captureCustomTrigger();
    this.overlay?.connect();
    // Re-read the anchor once after slotted trigger hydration. ResizeObserver
    // and the controller's resize/scroll listeners keep later geometry current.
    this.overlay?.requestPositionSync();
  }

  // A host moved after its first render (a Chip Group projecting its
  // children, a React reparent) was disconnected on the way, so its trigger
  // listener and overlay connect again.
  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.rendered) return;
    this.captureCustomTrigger();
    this.overlay?.connect();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.host.isConnected) return;
    this.overlay?.disconnect();
    this.customTrigger?.removeEventListener("click", this.handleCustomTriggerClick);
    // Forget the trigger, or the next capture sees the same element and skips
    // the listener this just removed.
    this.customTrigger = null;
  }

  openChanged(): void {
    // Focus goes back to whatever had it when the popup opened (the trigger,
    // for a person who opened it from the keyboard; the text, with anchorRect)
    // when the popup closes with focus inside it, so Escape never drops focus
    // on the page.
    if (this.open) {
      this.focusReturn.capture();
    } else {
      this.focusReturn.restore(this.host);
    }
    this.syncCustomTrigger();
    this.overlay?.syncOpen();
  }

  placementChanged(): void {
    this.overlay?.syncPlacement();
  }

  private setOpen(next: boolean): void {
    if (this.open === next) return;
    if (next) this.overlay?.prepareOpen();
    this.open = next;
    this.emit<PopoverChangeDetail>("popover-change", { open: next });
  }

  private setTriggerElement = (element?: Element): void => {
    this.triggerElement = (element as HTMLElement | undefined) ?? null;
  };

  // A slotted [slot="trigger"] element replaces the built-in button. It stays
  // owned by its author/framework (we only enhance it in place — attach a click
  // listener and mirror aria-state), so it is React-safe in the light DOM.
  private captureCustomTrigger(): void {
    if (!this.hasCustomTrigger) return;
    const el = this.authoredTrigger();
    if (!el) return;
    if (this.customTrigger === el) {
      this.triggerElement = el;
      this.syncCustomTrigger();
      return;
    }
    this.customTrigger?.removeEventListener("click", this.handleCustomTriggerClick);
    this.customTrigger = el;
    this.triggerElement = el;
    el.addEventListener("click", this.handleCustomTriggerClick);
    el.setAttribute("aria-haspopup", "dialog");
    this.syncCustomTrigger();
  }

  private handleCustomTriggerClick = (): void => {
    if (this.customTrigger?.matches(":disabled, [aria-disabled='true']")) return;
    this.setOpen(!this.open);
  };

  private syncCustomTrigger(): void {
    const el = this.customTrigger;
    if (!el) return;
    el.setAttribute("aria-expanded", String(this.open));
    if (this.open) el.setAttribute("aria-controls", this.popupId);
    else el.removeAttribute("aria-controls");
    if (this.visible) el.setAttribute("data-popup-open", "");
    else el.removeAttribute("data-popup-open");
  }

  // width=content: once the popup lays out (open, in the top layer), measure
  // where its content ends at the full width and end the popup there. It runs
  // in updated(), before the first visible frame paints, and again only when
  // the viewport width changes; the controller's resize sync re-renders then.
  private fitWidth(): void {
    const popup = this.host.querySelector<HTMLElement>(".popover__popup");
    if (!popup) return;
    if (this.width !== "content" || !this.visible) {
      popup.style.removeProperty("inline-size");
      this.fittedViewport = 0;
      return;
    }
    const viewport = this.host.ownerDocument.defaultView?.innerWidth ?? 0;
    if (viewport === this.fittedViewport) return;
    popup.style.removeProperty("inline-size");
    const full = popup.getBoundingClientRect().width;
    const size = contentInlineSize(popup);
    if (size === null || full === 0) return;
    if (size < full) popup.style.setProperty("inline-size", `${size}px`);
    this.fittedViewport = viewport;
  }

  private anchorPlacement(): AnchorPlacement {
    const side: PopoverSide = this.side === "top" || this.side === "right" || this.side === "left" ? this.side : "bottom";
    const align = this.align === "start" || this.align === "end" ? this.align : "center";
    return `${side}-${align}`;
  }

  render() {
    const showHeading = Boolean(this.heading);
    const showDescription = Boolean(this.description);
    const container = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface);
    const open = this.visible ? "" : undefined;
    const radius = POPOVER_RADII.includes(this.borderRadius as PopoverBorderRadius)
      ? this.borderRadius
      : "16";
    // An empty position style leaves the positioner without a style attribute.
    const positionStyle = Object.keys(this.positionStyle).length ? styleMap(this.positionStyle) : nothing;
    // Head, body, actions: the shared overlay content anatomy. A body with
    // nothing to draw keeps its whitespace in the popup grid, which ignores it,
    // so the head stays the last region and adds no inset below itself.
    const head = overlayHead({
      address: "g14/title:16/body:14:dim1",
      heading: this.heading,
      description: this.description,
      headingId: this.headingId,
      descriptionId: this.descriptionId,
      className: { head: "popover__head", title: "popover__title", description: "popover__description" },
    });
    const body = this.slotted();
    const actions = this.slotted("actions");
    const trigger = this.hasCustomTrigger
      ? this.slotted("trigger")
      : this.rect
      ? nothing
      : html`<button class="popover__trigger button button--outlined button--16 button--round" type="button" aria-haspopup="dialog" aria-expanded=${String(this.open)} aria-controls=${ifDefined(this.open ? this.popupId : undefined)} data-popup-open=${ifDefined(open)} ${ref(this.setTriggerElement)} @click=${() => this.setOpen(!this.open)}><span class="button__label popover__trigger-label">${this.label}</span></button>`;

    return html`<div class="popover" data-open=${ifDefined(open)} data-anchor=${ifDefined(this.rect ? "rect" : undefined)}>${trigger}<div class="popover__positioner" popover="manual" data-open=${ifDefined(open)} data-side=${this.side} data-width=${this.width === "content" ? "content" : "fixed"} style=${positionStyle}><div class="popover__popup" data-container-surface=${container["data-container-surface"]} data-surface=${ifDefined(container["data-surface"])} data-open=${ifDefined(open)} data-side=${this.side} data-radius=${ifDefined(radius)} id=${this.popupId} role="dialog" aria-labelledby=${ifDefined(showHeading ? this.headingId : undefined)} aria-label=${ifDefined(showHeading ? undefined : this.ariaLabel || undefined)} aria-describedby=${ifDefined(showDescription ? this.descriptionId : undefined)}>${head}${hasOverlayRegionContent(body) ? html`<div class="popover__body">${body}</div>` : body}${actions.length ? html`<div class="popover__actions">${actions}</div>` : nothing}</div></div></div>`;
  }
}
