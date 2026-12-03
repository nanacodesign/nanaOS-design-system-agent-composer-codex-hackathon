import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { hasEscapeLayerWithin, installDismiss, type DismissHandle, type DismissReason } from "../../capabilities/overlay/dismiss";
import { observeReducedMotion, prefersReducedMotion } from "../../capabilities/motion/reduced-motion";
import { getTransitionDurationMs } from "../../capabilities/motion/presence-style";
import { ResizeHandleController, normalizeResizeHandleSeparator, type ResizeHandleKey, type ResizeHandleSeparator } from "../../capabilities/interaction/resize-handle/resize-handle";

// =============================================================================
// Sidebar Pattern. The frame around one Pane: a docked rail with its
// surfaces (raised, inset, floating), the collapse runtime (offcanvas, icon,
// peek, none), the resize bar, the shortcut, the inset lane, and the mobile
// mode, where the same Pane moves into a Drawer. The Pane owns the header, the
// body and the footer; Navigation List and Configuration fill the body.
// =============================================================================

// Showcase composition. One Pane feeds every example and the Playground: the
// web shell (the Sidebar's own trigger in the Pane's pane-trigger region) and the desktop
// app shell (a Pane Trigger in the window titlebar). The build reads these
// top-level const string literals statically.
const SB_ROW = `<li class="navigation-list__item"><a class="navigation-list__row" href="#`;
const SB_ROW_END = `</span></a></li>`;
const SB_ACTION_ROWS = `${SB_ROW}new"><span class="icon" aria-hidden="true">edit_square</span><span class="navigation-list__label">New chat${SB_ROW_END}${SB_ROW}search"><span class="icon" aria-hidden="true">search</span><span class="navigation-list__label">Search${SB_ROW_END}${SB_ROW}automations"><span class="icon" aria-hidden="true">schedule</span><span class="navigation-list__label">Automations${SB_ROW_END}`;
const SB_THREADS = `<ul class="navigation-list__sub"><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#filter" aria-current="page"><span class="navigation-list__label">Filter pattern redesign</span><span class="navigation-list__meta">1w</span></a></li><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#table"><span class="navigation-list__label">Table preview corner fix</span><span class="navigation-list__meta">1w</span></a></li><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#select"><span class="navigation-list__label">Select click blocker</span><span class="navigation-list__meta">2w</span></a></li><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#more"><span class="navigation-list__label">Show more</span></a></li></ul>`;
const SB_FOLDERS = `<li class="navigation-list__item"><button class="navigation-list__row" type="button" aria-expanded="true"><span class="icon" aria-hidden="true">folder_open</span><span class="navigation-list__label">design-system</span><span class="icon navigation-list__chevron" aria-hidden="true">keyboard_arrow_down</span></button>${SB_THREADS}</li><li class="navigation-list__item"><button class="navigation-list__row" type="button" aria-expanded="false"><span class="icon" aria-hidden="true">folder</span><span class="navigation-list__label">agent-debate</span><span class="icon navigation-list__chevron" aria-hidden="true">chevron_right</span></button><ul class="navigation-list__sub" hidden><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#round-3"><span class="navigation-list__label">Round 3 transcript</span><span class="navigation-list__meta">3w</span></a></li></ul></li>`;
const SB_HEADING = `<h2 slot="heading">nanaOS</h2>`;
const SB_SEARCH = `<n-button slot="actions" slots="icon-only" icon="search" surface="transparent" size="14" aria-label="Search"></n-button>`;
const SB_ACTIONS = `<n-navigation-list slot="pinned" label="Actions"><ul class="navigation-list__list">${SB_ACTION_ROWS}</ul></n-navigation-list>`;
const SB_PROJECTS = `<n-navigation-list label="Projects"><section class="navigation-list__group"><div class="navigation-list__group-label">Projects</div><button class="navigation-list__group-action" type="button" aria-label="New project"><span class="icon" aria-hidden="true">add</span></button><div class="navigation-list__group-content"><ul class="navigation-list__list">${SB_FOLDERS}</ul></div></section></n-navigation-list>`;
const SB_FOOTER = `<n-navigation-list slot="footer"><ul class="navigation-list__list">${SB_ROW}settings"><span class="icon" aria-hidden="true">tune</span><span class="navigation-list__label">Settings${SB_ROW_END}</ul></n-navigation-list>`;
const SB_PANE = `<n-pane slots="heading actions pane-trigger pinned footer">${SB_HEADING}${SB_SEARCH}${SB_ACTIONS}${SB_PROJECTS}${SB_FOOTER}</n-pane>`;
const SB_PANE_NO_TRIGGER = `<n-pane slots="heading actions pinned footer">${SB_HEADING}${SB_SEARCH}${SB_ACTIONS}${SB_PROJECTS}${SB_FOOTER}</n-pane>`;
const SB_CONFIGURATION = `<n-configuration label="Button configuration"><n-field label="Label" size="14"><n-input size="14" label="" show-label="false" value="Save changes"></n-input></n-field><n-field label="Size" size="14"><n-select size="14" label="" items="14:14|16:16|18:18" value="16"></n-select></n-field><n-field class="configuration__field" size="14" label="Disabled" orientation="horizontal"><span slot="label" class="configuration__label">Disabled</span><n-switch size="14" label></n-switch></n-field></n-configuration>`;
const SB_PANE_CONFIGURATION = `<n-pane kind="configuration" slots="heading heading-actions pane-trigger description"><h2 slot="heading">Button</h2><n-button slot="heading-actions" slots="icon-only" icon="open_in_new" surface="transparent" size="14" aria-label="Open Button in catalog"></n-button><p slot="description">Choose how the Button reads, then copy its code.</p>${SB_CONFIGURATION}</n-pane>`;
const SB_CANVAS = `<div class="sidebar-demo-canvas typography-composition" data-gap="14" data-composition-id="g14/title:14/body:14"><strong class="typography-title-14" data-composition-role="title" data-composition-slot="title">On the web</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">No OS titlebar to anchor to, so the toggle sits in the Pane's pane-trigger region. Collapse it and the toggle strip stays put: the toggle is never stranded.</span></div>`;
const SB_APP_CANVAS = `<div class="sidebar-demo-canvas typography-composition" data-gap="14" data-composition-id="g14/title:14/body:14"><strong class="typography-title-14" data-composition-role="title" data-composition-slot="title">In a desktop app</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">The toggle is pinned in the window titlebar beside the traffic lights and never moves, even as the panel collapses beneath it.</span></div>`;
const SB_INSET = `<section slot="inset">${SB_CANVAS}</section>`;
const SB_APP_INSET = `<section slot="inset">${SB_APP_CANVAS}</section>`;
// A Pane Trigger outside the Sidebar names it through controls; the Sidebar
// listens for it on the document.
const SB_APP_CHROME = `<div class="sidebar-appchrome"><span class="sidebar-appchrome__lights" aria-hidden="true"><span class="sidebar-appchrome__light sidebar-appchrome__light--close"></span><span class="sidebar-appchrome__light sidebar-appchrome__light--min"></span><span class="sidebar-appchrome__light sidebar-appchrome__light--zoom"></span></span><n-pane-trigger label="Toggle sidebar" controls="sidebar-app-example" open></n-pane-trigger><span class="sidebar-appchrome__title">nanaOS</span></div>`;

const SB_WEB = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation">${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_APP = `<div class="sidebar-demo-frame sidebar-demo-frame--app">${SB_APP_CHROME}<n-sidebar id="sidebar-app-example" label="Project navigation" trigger="false">${SB_PANE_NO_TRIGGER}${SB_APP_INSET}</n-sidebar></div>`;
const SB_END = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" side="end">${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_FLOATING = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" floating>${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_INSET_EX = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" inset>${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_FLOATING_INSET = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" floating inset>${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_FLAT = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" raised="false">${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_ICON = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" collapsible="icon" open="false">${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_LANE = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" collapsible="offcanvas" open="false">${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_PEEK = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" collapsible="peek" open="false">${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_NONE = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" collapsible="none">${SB_PANE}${SB_INSET}</n-sidebar></div>`;
const SB_CONFIG = `<div class="sidebar-demo-frame"><n-sidebar label="Configuration" trigger-label="Toggle configuration" resize-label="Resize configuration">${SB_PANE_CONFIGURATION}${SB_INSET}</n-sidebar></div>`;
const SB_BRAND = `<div class="sidebar-demo-frame"><n-sidebar label="Project navigation" appearance="brand">${SB_PANE}${SB_INSET}</n-sidebar></div>`;

// The edge the rail docks to, in the reading direction: start is
// the left in a left-to-right page and the right in a right-to-left one.
export type SidebarSide = "start" | "end";
export type SidebarCollapsible = "offcanvas" | "icon" | "none" | "peek";
export type SidebarSeparator = ResizeHandleSeparator;
export type SidebarReason = "trigger" | "shortcut" | "backdrop" | "navigate" | "imperative" | "resize" | "drawer" | DismissReason;
export type SidebarChangeDetail = {
  open: boolean;
  mobileOpen: boolean;
  mode: "desktop" | "mobile";
  reason: SidebarReason;
  width?: number;
};

const SIDEBAR_SIDES = ["start", "end"];
const SIDEBAR_COLLAPSIBLE = ["offcanvas", "icon", "none", "peek"];

type PaneHost = HTMLElement & { kind?: string; slots?: string; collapsed?: boolean; triggerOnly?: boolean; headingId?: string };
type PaneTriggerHost = HTMLElement & { label?: string; open?: boolean; controls?: string; side?: string };

export const sidebarRecipe = defineRecipe({
  name: "Sidebar",
  slug: "sidebar",
  owner: "pattern",
  guideSource: "src/patterns/sidebar/sidebar.guide.json",
  reconciliation: {
    signals: ["sidebar", "app-shell", "navigation-rail", "side-panel", "collapsible-panel"],
  },
  tag: "n-sidebar",
  description: "The frame around one Pane: a docked rail with its surfaces, the collapse runtime, the resize bar, the inset lane, and a Drawer on mobile.",
  version: "4.1.0",
  source: "src/patterns/sidebar/sidebar.recipe.ts",
  livePreview: { adapter: "sidebar" },
  summary:
    "A Sidebar docks a Pane beside the page. It owns the rail (raised, inset, floating), collapsible offcanvas, icon, peek and none, the resize bar, the keyboard shortcut, the inset lane, and the mobile mode, where the same Pane moves into a Drawer. With trigger it places a Pane Trigger in the Pane's pane-trigger region; the Pane owns the header, body and footer, and Navigation List or Configuration fill the body.",
  props: [],
  variants: {},
  defaults: {},
  slots: [
    { name: "default", description: "One Pane (n-pane): the panel's header, body and footer. The Sidebar places its trigger in the Pane's pane-trigger region, sets collapsed in the icon rail and triggerOnly in the toggle strip, and moves the Pane into a Drawer on mobile, where the Drawer's close Button fills the Pane's close region.", className: "sidebar__inner", element: "div" },
    { name: "inset", description: "Main page content rendered beside the Sidebar. With workspace it is one full-bleed cell of the viewport's height that the content fills and scrolls inside.", className: "sidebar__inset", element: "main" },
    { name: "inset-actions", description: "Optional actions rendered beside the inset trigger while the mobile Drawer is closed.", className: "sidebar__inset-chrome", element: "div" },
  ],
  tokens: {
    "width": "min(100vw, var(--container-280))",
    "mobile-width": "min(var(--container-full), var(--container-320))",
    "icon-width": "var(--container-56)",
    "peek-block-start": "var(--container-72)",
    "peek-block-end": "var(--dimension-40)",
    "peek-inline": "var(--spacing-12)",
  },
  states: ["expanded", "collapsed", "mobile-open", "peek-preview", "peek-pinned", "resizing"],
  capabilities: {
    motion: {
      enter: { hook: "panel-dimension", semantic: "enter-300", dimension: "width" },
      exit: { hook: "panel-dimension", semantic: "exit-300", dimension: "width" },
      reducedMotion: "instant",
    },
    interaction: {
      runtime: "Owns desktop open state, the icon rail and toggle strip (set on the Pane as collapsed and triggerOnly), peek preview and pin, the resize bar, the Ctrl/Command shortcut, and the mobile Drawer's open state; emits sidebar-change.",
    },
  },
  accessibility: {
    ariaRequirements: [
      "The panel is an aside named by label; on mobile the Pane sits in a Drawer dialog named by the Pane's heading.",
      "The Pane Trigger the Sidebar places carries aria-expanded and aria-controls for the panel; a Pane Trigger elsewhere controls the Sidebar through its id.",
      "The resize bar is the resize handle capability Split View's separator shares: a role=separator with the panel's min, max and current width. The arrow keys step it 8px in the direction on screen, Home and End go to the minimum and maximum, Enter closes and opens the panel (focus moves to the Pane Trigger when an offcanvas panel closes), and a double press returns the default width. A single press does nothing.",
      "Its line and grip follow separator: auto hides them at rest where the device can hover and keeps them on a touch screen; visible keeps them. Under the pointer and while held the line brightens to --border-a60 (3:1, WCAG 1.4.11) and the grip keeps --foreground-dim3; keyboard focus paints both in the focus colour (WCAG 2.4.7), with no ring and no pressed fill on the strip.",
      "Escape closes the mobile Drawer and a pinned peek panel; an open Escape owner inside them keeps the key.",
    ],
  },
  semantics: {
    root: { element: "n-sidebar", class: "sidebar-shell", purpose: "The shell around a docked Pane and the page beside it." },
  },
  constraints: [
    "The Sidebar holds one Pane and never authors header, rows or a footer itself; Pane, Navigation List and Configuration do.",
    "The Sidebar styles only its own frame; it sets the Pane's collapsed and triggerOnly and never reaches into the Pane's anatomy.",
    "Mobile mode is the real n-drawer: the Sidebar owns no overlay, focus trap or scroll lock of its own.",
    "Width tokens are the only runtime-private tokens; colours, spacing and borders stay semantic.",
  ],
  events: [
    { name: "sidebar-change", detail: "{ open: boolean; mobileOpen: boolean; mode: 'desktop' | 'mobile'; reason: string; width?: number }", description: "Fires whenever the desktop open state, the mobile Drawer state or the resized width changes." },
  ],
  examples: [
    { id: "web", title: "Web shell", group: "Host", props: {}, html: SB_WEB, webComponentHtml: SB_WEB },
    { id: "app", title: "Desktop app shell", group: "Host", props: { trigger: "false" }, html: SB_APP, webComponentHtml: SB_APP },
    { id: "configuration", title: "A configuration Pane", group: "Host", props: {}, html: SB_CONFIG, webComponentHtml: SB_CONFIG },
    { id: "side-start", title: "start", group: "Side", props: { side: "start" }, html: SB_WEB, webComponentHtml: SB_WEB },
    { id: "side-end", title: "end", group: "Side", props: { side: "end" }, html: SB_END, webComponentHtml: SB_END },
    { id: "surface-raised", title: "raised", group: "Surface", props: {}, html: SB_WEB, webComponentHtml: SB_WEB },
    { id: "surface-flat", title: "raised=false", group: "Surface", props: { raised: "false" }, html: SB_FLAT, webComponentHtml: SB_FLAT },
    { id: "surface-floating", title: "floating", group: "Surface", props: { floating: "true" }, html: SB_FLOATING, webComponentHtml: SB_FLOATING },
    { id: "surface-inset", title: "inset", group: "Surface", props: { inset: "true" }, html: SB_INSET_EX, webComponentHtml: SB_INSET_EX },
    { id: "surface-floating-inset", title: "floating and inset", group: "Surface", props: { floating: "true", inset: "true" }, html: SB_FLOATING_INSET, webComponentHtml: SB_FLOATING_INSET },
    { id: "collapsible-offcanvas", title: "offcanvas, collapsed to the toggle strip", group: "Collapsible", props: { collapsible: "offcanvas", open: "false" }, html: SB_LANE, webComponentHtml: SB_LANE },
    { id: "collapsible-icon", title: "icon, collapsed to the rail", group: "Collapsible", props: { collapsible: "icon", open: "false" }, html: SB_ICON, webComponentHtml: SB_ICON },
    { id: "collapsible-peek", title: "peek", group: "Collapsible", props: { collapsible: "peek", open: "false" }, html: SB_PEEK, webComponentHtml: SB_PEEK },
    { id: "collapsible-none", title: "none", group: "Collapsible", props: { collapsible: "none" }, html: SB_NONE, webComponentHtml: SB_NONE },
    { id: "appearance-neutral", title: "neutral", group: "Appearance", props: { appearance: "neutral" }, html: SB_WEB, webComponentHtml: SB_WEB },
    { id: "appearance-brand", title: "brand", group: "Appearance", props: { appearance: "brand" }, html: SB_BRAND, webComponentHtml: SB_BRAND },
  ],
});

let sidebarIdCounter = 0;

export class NSidebar extends NanaosElement {
  static readonly tag = "n-sidebar";

  @property({ reflect: true }) appearance?: "neutral" | "brand";
  @property({ type: Boolean, reflect: true }) open = true;
  @property({ type: Boolean, attribute: "mobile-open", reflect: true }) mobileOpen = false;
  @property({ reflect: true }) side: SidebarSide = "start";
  @property({ type: Boolean, reflect: true }) floating = false;
  @property({ type: Boolean, reflect: true }) inset = false;
  @property({ type: Boolean, reflect: true }) raised = true;
  @property({ type: Boolean, reflect: true }) workspace = false;
  @property({ reflect: true }) collapsible: SidebarCollapsible = "offcanvas";
  @property({ type: Boolean, reflect: true }) trigger = true;
  @property({ type: Boolean, reflect: true }) resizable = true;
  /** When the resize bar's line and grip show: auto (on hover where the device can hover) or visible. */
  @property() separator: SidebarSeparator = "auto";
  @property() label = "Sidebar";
  @property({ attribute: "trigger-label" }) triggerLabel = "Toggle sidebar";
  @property({ attribute: "resize-label" }) resizeLabel = "Resize sidebar";
  @property({ attribute: "shortcut" }) shortcut = "";
  @property({ type: Boolean, attribute: "mobile-modal" }) mobileModal = true;
  @property({ type: Boolean, attribute: "dismiss-on-escape" }) dismissOnEscape = true;
  @property({ type: Boolean, attribute: "dismiss-on-backdrop" }) dismissOnBackdrop = true;
  @property({ type: Boolean, attribute: "close-on-navigate" }) closeOnNavigate = true;

  @state() isMobile = false;
  @state() private resizeWidth = 0;
  @state() private resizeDragging = false;
  @state() private resizeMin = 160;
  @state() private resizeMax = 400;
  @state() private resizeStep = 8;
  @state() private peekPreviewSuppressed = false;
  @state() private peekClosing = false;
  @state() private peekPreview = false;

  private instanceId = `n-sidebar-${++sidebarIdCounter}`;
  private mediaQuery: MediaQueryList | null = null;
  private peekDismissHandle: DismissHandle | null = null;
  private peekCloseTimer: number | null = null;
  private peekPreviewTimer: number | null = null;
  private resizeStartWidth = 0;
  private resizeStartOpen = false;
  private resizeDragCollapsed = false;
  private resizeSnapTimer: number | null = null;
  private resizeActiveBounds: { min: number; max: number; step: number } | null = null;
  private paneResizeObserver: ResizeObserver | null = null;
  private paneTrigger: PaneTriggerHost | null = null;
  private hasLoaded = false;
  private wired = false;

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.hasLoaded = true;
    this.wire();
  }

  // Hosts move after load (the catalog shell relocates the page into its own
  // Sidebar); a reconnected instance re-wires what disconnectedCallback released.
  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasLoaded) this.wire();
  }

  private wire(): void {
    if (this.wired) return;
    this.wired = true;
    this.installMediaQuery();
    this.installPaneResizeObserver();
    this.host.ownerDocument.addEventListener("keydown", this.handleDocumentKeydown);
    this.host.ownerDocument.addEventListener("pane-trigger-change", this.handleExternalTrigger);
    this.host.ownerDocument.addEventListener("pointerover", this.handleExternalPeekPointerOver);
    this.host.ownerDocument.addEventListener("pointerout", this.handlePeekPointerOut);
    this.host.ownerDocument.addEventListener("click", this.handleShellClick);
    this.host.addEventListener("drawer-change", this.handleDrawerChange);
    this.host.addEventListener("pointerover", this.handlePeekPointerOver);
    this.host.addEventListener("pointerout", this.handlePeekPointerOut);
    this.syncResizeMetrics();
    this.syncPeekDismiss();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.wired = false;
    this.host.ownerDocument.removeEventListener("keydown", this.handleDocumentKeydown);
    this.host.ownerDocument.removeEventListener("pane-trigger-change", this.handleExternalTrigger);
    this.host.ownerDocument.removeEventListener("pointerover", this.handleExternalPeekPointerOver);
    this.host.ownerDocument.removeEventListener("pointerout", this.handlePeekPointerOut);
    this.host.ownerDocument.removeEventListener("click", this.handleShellClick);
    this.host.removeEventListener("drawer-change", this.handleDrawerChange);
    this.host.removeEventListener("pointerover", this.handlePeekPointerOver);
    this.host.removeEventListener("pointerout", this.handlePeekPointerOut);
    this.releaseMediaQuery();
    this.paneResizeObserver?.disconnect();
    this.paneResizeObserver = null;
    this.releasePeekDismiss();
    this.clearPeekCloseTimer();
    this.clearPeekPreviewTimer();
    this.resizeHandle.disconnect();
    this.releaseResize();
    if (this.resizeSnapTimer !== null) clearTimeout(this.resizeSnapTimer);
    this.resizeSnapTimer = null;
    this.host.removeAttribute("data-resize-snapping");
  }

  // Watchers run on change after load, never initially.
  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) return;
    if (changed.has("open")) this.onOpenChange(this.open, changed.get("open") as boolean);
    // The mobile Drawer closes itself (Escape, the backdrop, a swipe): every
    // Pane Trigger that names this Sidebar says so too (aria-expanded).
    if (changed.has("mobileOpen")) this.syncExternalTriggers();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncPane();
  }

  // ---------------------------------------------------------------------------
  // The Pane: the one child the Sidebar frames.
  private pane(): PaneHost | null {
    return (this.authoredSlot().find((node) => node instanceof HTMLElement && node.localName === "n-pane") as PaneHost | undefined) ?? null;
  }

  // A panel at the inline end keeps the order the product authored: a Pane
  // written after the inset (a supporting pane, such as the Editor template's
  // properties) follows the page in the reading and focus order, as it stands
  // after it on the screen (WCAG 1.3.2, 2.4.3). A Pane written first (a
  // navigation rail) stays first. The desktop tracks place both explicitly,
  // so the layout does not change.
  private paneFollowsInset(): boolean {
    if (this.normalizedSide() !== "end") return false;
    const authored = this.authoredChildNodes;
    const pane = this.pane();
    const inset = authored.find((node) => node instanceof HTMLElement && node.getAttribute("slot") === "inset");
    return Boolean(pane && inset && authored.indexOf(pane) > authored.indexOf(inset));
  }

  private paneKind(): "navigation" | "configuration" {
    return this.pane()?.kind === "configuration" || this.pane()?.getAttribute("kind") === "configuration" ? "configuration" : "navigation";
  }

  private ownsNode(node: Element | null): boolean {
    return Boolean(node && this.host.contains(node) && node.closest<HTMLElement>("n-sidebar") === this.host);
  }

  private showDocked(): boolean {
    const collapsible = this.normalizedCollapsible();
    const peekClosing = collapsible === "peek" && !this.isMobile && this.peekClosing;
    return collapsible === "none" || this.open || peekClosing;
  }

  private hasPaneTrigger(): boolean {
    return this.trigger && Boolean(this.pane()) && (this.isMobile || this.normalizedCollapsible() !== "none");
  }

  // The Sidebar places its toggle in the Pane's pane-trigger region and tells the Pane how
  // the panel stands: collapsed in the icon rail, triggerOnly in the toggle strip.
  private syncPane(): void {
    const pane = this.pane();
    if (!pane) {
      this.paneTrigger?.remove();
      return;
    }
    const collapsible = this.normalizedCollapsible();
    const docked = this.showDocked();
    // On a phone the Pane sits in the Drawer, whose close Button fills the
    // Pane's close region: a reader closes a menu with an X, not a rail toggle.
    // The Sidebar's own trigger stays in the inset chrome to open it.
    const wantsTrigger = this.hasPaneTrigger() && !this.isMobile;
    if (wantsTrigger) {
      const trigger = this.ensurePaneTrigger(pane);
      // One trigger per Pane: a stale one left by an earlier render or
      // instance leaves rather than doubling the trigger.
      for (const stale of pane.querySelectorAll<HTMLElement>("n-pane-trigger[data-sidebar-trigger]")) {
        if (stale !== trigger && stale.closest("n-pane") === pane) stale.remove();
      }
      // The Pane projects the trigger into its pane-trigger region, so "inside the
      // Pane" is the test, not "a direct child".
      if (trigger.closest("n-pane") !== pane) {
        const slots = String(pane.getAttribute("slots") ?? "").trim();
        if (slots && !slots.split(/[\s,]+/).includes("pane-trigger")) pane.setAttribute("slots", `${slots} pane-trigger`);
        pane.appendChild(trigger);
      }
      const triggerOpen = this.isMobile ? this.mobileOpen : docked;
      trigger.label = this.triggerLabel;
      trigger.controls = this.panelId();
      trigger.side = this.normalizedSide();
      if (trigger.open !== triggerOpen) trigger.open = triggerOpen;
      const peek = collapsible === "peek" && !this.isMobile;
      trigger.toggleAttribute("data-sidebar-peek-preview-trigger", peek && !docked);
      trigger.toggleAttribute("data-sidebar-peek-open-trigger", peek && docked);
      if (peek) trigger.style.setProperty("anchor-name", `--sb-${this.instanceId}`);
      else trigger.style.removeProperty("anchor-name");
    } else if (this.paneTrigger?.parentElement) {
      this.paneTrigger.remove();
    }
    const collapsed = !this.isMobile && !this.open && collapsible === "icon";
    const triggerOnly = !this.isMobile && !this.open && wantsTrigger
      && (collapsible === "offcanvas" || (collapsible === "peek" && !this.peekPreview));
    if (pane.collapsed !== collapsed) pane.collapsed = collapsed;
    if (pane.triggerOnly !== triggerOnly) pane.triggerOnly = triggerOnly;
  }

  private ensurePaneTrigger(pane: PaneHost): PaneTriggerHost {
    if (!this.paneTrigger) {
      // A trigger a previous instance left in the Pane (the catalog shell
      // re-mounts its Sidebar) is adopted, never doubled.
      const existing = pane.querySelector<PaneTriggerHost>("n-pane-trigger[data-sidebar-trigger]");
      if (existing && existing.closest("n-pane") === pane) this.paneTrigger = existing;
    }
    if (!this.paneTrigger) {
      const trigger = this.host.ownerDocument.createElement("n-pane-trigger") as PaneTriggerHost;
      trigger.className = "sidebar__trigger";
      trigger.setAttribute("slot", "pane-trigger");
      trigger.setAttribute("data-sidebar-trigger", "");
      this.paneTrigger = trigger;
    }
    return this.paneTrigger;
  }

  // Every Pane Trigger that names this Sidebar toggles it: the one the Sidebar
  // placed in the Pane's pane-trigger region and the one in its inset chrome (both name
  // the panel), and one elsewhere naming the host's id (an app titlebar). The
  // listener sits on the document because the mobile Drawer portals the Pane,
  // and its trigger with it, out of the host.
  private handleExternalTrigger = (event: Event): void => {
    const target = event.target as PaneTriggerHost | null;
    if (!target || target.localName !== "n-pane-trigger") return;
    const controls = target.controls ?? "";
    const own = controls === this.panelId() && (target === this.paneTrigger || this.ownsNode(target));
    // A trigger that names the host's id controls it wherever it stands: an
    // app titlebar, or the page's own bar inside the inset (the Editor
    // template's properties control). The Sidebar's own triggers name the
    // panel, so none is counted twice.
    const external = Boolean(this.host.id) && controls === this.host.id;
    if (!own && !external) return;
    this.toggleOpen("trigger");
    // The trigger flipped itself on click; the Sidebar's state is the truth.
    target.open = this.isMobile ? this.mobileOpen : this.showDocked();
  };

  private syncExternalTriggers(): void {
    if (!this.host.id) return;
    const open = this.isMobile ? this.mobileOpen : this.showDocked();
    this.host.ownerDocument.querySelectorAll<PaneTriggerHost>(`n-pane-trigger[controls="${this.host.id}"]`).forEach((trigger) => {
      if (trigger.open !== open) trigger.open = open;
    });
  }

  // The mobile Drawer reports its own dismissals (backdrop, Escape, swipe).
  private handleDrawerChange = (event: Event): void => {
    const drawer = event.target as HTMLElement | null;
    if (!drawer || !drawer.matches(".sidebar__drawer") || !this.ownsNode(drawer)) return;
    const detail = (event as CustomEvent<{ open?: boolean; reason?: string }>).detail;
    if (typeof detail?.open !== "boolean" || detail.open === this.mobileOpen) return;
    this.mobileOpen = detail.open;
    this.emitChange("mobile", "drawer");
  };

  // A link followed inside the Pane closes the mobile Drawer. The Drawer
  // portals the Pane out of the host, so the Pane node, not the host, is the
  // scope.
  private handleShellClick = (event: MouseEvent): void => {
    if (!this.isMobile || !this.closeOnNavigate) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    const link = target?.closest<HTMLElement>("a[href], [data-sidebar-link]") ?? null;
    const pane = this.pane();
    if (!link || !pane || !pane.contains(link)) return;
    this.closeMobile("navigate");
  };

  private handleDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || !this.shortcut) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
    if (event.key.toLowerCase() !== this.shortcut.toLowerCase()) return;
    if (!event.metaKey && !event.ctrlKey) return;
    if (this.yieldsKeyTo(event, this.claimsShortcut)) return;
    event.preventDefault();
    this.toggleOpen("shortcut");
  };

  // Nested Sidebars: a document-level key belongs to the innermost Sidebar
  // around the event target that handles it.
  private yieldsKeyTo(event: Event, claims: (sidebar: HTMLElement) => boolean): boolean {
    const target = event.target instanceof HTMLElement ? event.target : null;
    for (let node = target?.closest<HTMLElement>("n-sidebar") ?? null; node; node = node.parentElement?.closest<HTMLElement>("n-sidebar") ?? null) {
      if (node === this.host) return false;
      if (claims(node)) return true;
    }
    return false;
  }

  private claimsShortcut = (sidebar: HTMLElement): boolean => {
    const shortcut = (sidebar as HTMLElement & { shortcut?: string }).shortcut;
    return Boolean(shortcut) && String(shortcut).toLowerCase() === this.shortcut.toLowerCase();
  };

  private claimsEscape = (sidebar: HTMLElement): boolean => {
    if ((sidebar as HTMLElement & { dismissOnEscape?: boolean }).dismissOnEscape === false) return false;
    const shell = sidebar.querySelector(":scope > .sidebar-shell");
    return Boolean(shell?.matches("[data-collapsible='peek'][data-open]:not([data-mobile])"));
  };

  onOpenChange(open: boolean, previousOpen: boolean): void {
    this.syncPeekClose(open, previousOpen);
    this.syncPeekPreviewSuppression(open, previousOpen);
    this.syncPeekDismiss();
    this.syncResizeMetrics();
    this.syncExternalTriggers();
  }

  private normalizedSide(): SidebarSide {
    return (SIDEBAR_SIDES.includes(this.side) ? this.side : "start") as SidebarSide;
  }

  // Whether the rail stands at the left edge on screen: a start rail in a
  // left-to-right page, an end rail in a right-to-left one. Pointer and arrow
  // movement and the mobile Drawer's edge are on screen.
  private atLeftEdge(): boolean {
    const rtl = this.host.ownerDocument.defaultView?.getComputedStyle(this.host).direction === "rtl";
    return (this.normalizedSide() === "start") !== rtl;
  }

  // A configuration Pane holds Fields, which have no icon form, so it has no
  // icon rail: icon collapses it to the toggle strip, as offcanvas does.
  private normalizedCollapsible(): SidebarCollapsible {
    const collapsible = (SIDEBAR_COLLAPSIBLE.includes(this.collapsible) ? this.collapsible : "offcanvas") as SidebarCollapsible;
    return collapsible === "icon" && this.paneKind() === "configuration" ? "offcanvas" : collapsible;
  }

  private installMediaQuery(): void {
    const view = this.host.ownerDocument.defaultView;
    if (!view?.matchMedia) return;
    this.mediaQuery = view.matchMedia("(max-width: 599px)");
    this.isMobile = this.mediaQuery.matches;
    this.mediaQuery.addEventListener?.("change", this.handleMediaChange);
  }

  private releaseMediaQuery(): void {
    this.mediaQuery?.removeEventListener?.("change", this.handleMediaChange);
    this.mediaQuery = null;
  }

  private handleMediaChange = (event: MediaQueryListEvent): void => {
    this.isMobile = event.matches;
    if (!this.isMobile && this.mobileOpen) this.mobileOpen = false;
    this.syncResizeMetrics();
  };

  private panelId(): string {
    return `${this.instanceId}-panel`;
  }

  // The Pane's head row sets the resize floor; its hydration reports through
  // this observer so the floor follows fonts and controls.
  private installPaneResizeObserver(): void {
    const Observer = this.host.ownerDocument.defaultView?.ResizeObserver;
    const pane = this.pane();
    if (!Observer || !pane) return;
    this.paneResizeObserver = new Observer(() => {
      if (!this.resizeHandle.dragging) this.syncResizeMetrics();
    });
    this.paneResizeObserver.observe(pane);
  }

  private emitChange(mode: "desktop" | "mobile", reason: SidebarReason, width?: number): void {
    this.emit<SidebarChangeDetail>("sidebar-change", {
      open: this.collapsible === "none" ? true : this.open,
      mobileOpen: this.mobileOpen,
      mode,
      reason,
      ...(typeof width === "number" ? { width } : {}),
    });
  }

  // ---------------------------------------------------------------------------
  // Peek: a shell-contained hover preview that a click pins into the rail.
  private handlePeekPointerOver = (event: PointerEvent): void => {
    if (this.normalizedCollapsible() !== "peek" || this.isMobile || this.open || this.peekPreviewSuppressed) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    const source = target?.closest<HTMLElement>("[data-sidebar-peek-preview-trigger], .sidebar__panel");
    if (!source || !this.ownsNode(source)) return;
    this.clearPeekPreviewTimer();
    if (!this.peekPreview) this.peekPreview = true;
  };

  // An app titlebar's Pane Trigger previews the card too: it names the Sidebar
  // through controls, so its hover reaches the document listener.
  private handleExternalPeekPointerOver = (event: PointerEvent): void => {
    if (this.normalizedCollapsible() !== "peek" || this.isMobile || this.open || this.peekPreviewSuppressed || !this.host.id) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    const trigger = target?.closest<HTMLElement>(`n-pane-trigger[controls="${this.host.id}"]`);
    if (!trigger || this.host.contains(trigger)) return;
    this.clearPeekPreviewTimer();
    if (!this.peekPreview) this.peekPreview = true;
  };

  private isPeekPreviewSource(node: HTMLElement | null): boolean {
    if (!node) return false;
    if (this.ownsNode(node) && node.closest("[data-sidebar-peek-preview-trigger], .sidebar__panel")) return true;
    return Boolean(this.host.id && node.closest(`n-pane-trigger[controls="${this.host.id}"]`));
  }

  private handlePeekPointerOut = (event: PointerEvent): void => {
    if (!this.peekPreview) return;
    const from = event.target instanceof HTMLElement ? event.target : null;
    if (!this.isPeekPreviewSource(from)) return;
    const next = event.relatedTarget instanceof HTMLElement ? event.relatedTarget : null;
    if (this.isPeekPreviewSource(next)) return;
    // A short grace bridges the gap between the trigger and the card.
    this.clearPeekPreviewTimer();
    const view = this.host.ownerDocument.defaultView;
    this.peekPreviewTimer = (view?.setTimeout ?? setTimeout)(() => {
      this.peekPreviewTimer = null;
      this.peekPreview = false;
    }, 120) as unknown as number;
  };

  private clearPeekPreviewTimer(): void {
    if (this.peekPreviewTimer === null) return;
    (this.host.ownerDocument.defaultView?.clearTimeout ?? clearTimeout)(this.peekPreviewTimer);
    this.peekPreviewTimer = null;
  }

  private syncPeekDismiss(): void {
    const pinned = this.normalizedCollapsible() === "peek" && this.open && !this.isMobile;
    if (pinned && !this.peekDismissHandle) {
      this.peekDismissHandle = installDismiss(
        this.host,
        (reason, event) => {
          if (!this.open || this.yieldsKeyTo(event, this.claimsEscape) || this.yieldsEscapeToNested(this.host)) return;
          this.setDesktopOpen(false, reason);
        },
        { escapeKey: this.dismissOnEscape, outsidePress: false },
      );
      this.host.addEventListener("keydown", this.handlePeekEscape);
    } else if (!pinned) {
      this.releasePeekDismiss();
    }
  }

  private handlePeekEscape = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || event.defaultPrevented || !this.dismissOnEscape) return;
    if (this.normalizedCollapsible() !== "peek" || this.isMobile || !this.open) return;
    if (this.yieldsEscapeToNested(this.host)) return;
    event.preventDefault();
    this.setDesktopOpen(false, "escape-key");
  };

  private yieldsEscapeToNested(scope: HTMLElement | null): boolean {
    return Boolean(scope) && hasEscapeLayerWithin(scope as HTMLElement);
  }

  private releasePeekDismiss(): void {
    this.host.removeEventListener("keydown", this.handlePeekEscape);
    this.peekDismissHandle?.release();
    this.peekDismissHandle = null;
  }

  private prefersReducedMotion(): boolean {
    const win = this.host.ownerDocument.defaultView;
    return !win || prefersReducedMotion(win, this.host);
  }

  // Peek closes like an offcanvas drawer: the pinned rail slides out to its
  // edge. [data-open] stays through the slide and [data-peek-closing] carries
  // it; both drop once the --exit-300 transition settles.
  private syncPeekClose(open: boolean, previousOpen: boolean): void {
    const peekDesktop = this.normalizedCollapsible() === "peek" && !this.isMobile;
    if (!(peekDesktop && previousOpen && !open) || this.prefersReducedMotion()) {
      this.endPeekClose();
      return;
    }
    this.beginPeekClose();
  }

  private peekCloseRun = 0;
  private peekCloseFrame: number | null = null;
  private peekCloseObserver: { release(): void } | null = null;

  private beginPeekClose(): void {
    this.clearPeekCloseTimer();
    const run = this.peekCloseRun;
    this.peekClosing = true;
    const win = this.host.ownerDocument.defaultView;
    const panel = this.host.querySelector<HTMLElement>(".sidebar__panel");
    const finish = (): void => {
      if (run !== this.peekCloseRun) return;
      this.clearPeekCloseTimer();
      this.peekClosing = false;
    };
    if (!win) { finish(); return; }
    this.peekCloseFrame = win.requestAnimationFrame(() => {
      this.peekCloseFrame = null;
      if (!this.peekClosing || run !== this.peekCloseRun) return;
      const duration = panel ? getTransitionDurationMs(panel) : 0;
      if (duration === 0) finish();
      else this.peekCloseTimer = win.setTimeout(finish, duration);
    });
    this.peekCloseObserver = observeReducedMotion(this.host, (reduced) => {
      if (reduced) finish();
    });
  }

  private endPeekClose(): void {
    this.clearPeekCloseTimer();
    if (this.peekClosing) this.peekClosing = false;
  }

  private clearPeekCloseTimer(): void {
    this.peekCloseRun += 1;
    this.peekCloseObserver?.release();
    this.peekCloseObserver = null;
    if (this.peekCloseFrame !== null) {
      this.host.ownerDocument.defaultView?.cancelAnimationFrame(this.peekCloseFrame);
      this.peekCloseFrame = null;
    }
    if (this.peekCloseTimer !== null) {
      this.host.ownerDocument.defaultView?.clearTimeout(this.peekCloseTimer);
      this.peekCloseTimer = null;
    }
  }

  private syncPeekPreviewSuppression(open = this.open, previousOpen = this.open): void {
    const peekDesktop = this.normalizedCollapsible() === "peek" && !this.isMobile;
    if (!peekDesktop || open) {
      if (this.peekPreviewSuppressed) this.peekPreviewSuppressed = false;
      return;
    }
    if (previousOpen) {
      this.peekPreviewSuppressed = true;
      this.clearPeekPreviewTimer();
      this.peekPreview = false;
    }
  }

  private clearPeekPreviewSuppression = (): void => {
    if (this.peekPreviewSuppressed) this.peekPreviewSuppressed = false;
  };

  private setDesktopOpen(open: boolean, reason: SidebarReason): void {
    const previousOpen = this.open;
    this.syncPeekPreviewSuppression(open, previousOpen);
    this.open = open;
    this.emitChange("desktop", reason);
  }

  private toggleOpen(reason: SidebarReason): void {
    if (this.isMobile) {
      this.mobileOpen = !this.mobileOpen;
      this.emitChange("mobile", reason);
      return;
    }
    if (this.normalizedCollapsible() === "none") return;
    this.setDesktopOpen(!this.open, reason);
  }

  private closeMobile(reason: SidebarReason): void {
    if (!this.mobileOpen) return;
    this.mobileOpen = false;
    this.emitChange("mobile", reason);
  }

  // ---------------------------------------------------------------------------
  // Resize.
  private canResize(): boolean {
    if (!this.resizable || this.isMobile) return false;
    const collapsible = this.normalizedCollapsible();
    return this.resizeDragging || collapsible === "none" || this.open || collapsible === "icon" || collapsible === "peek";
  }

  // Layout width, not the painted box: an ancestor's transform must never
  // become the panel's width.
  private layoutWidth(element: HTMLElement): number {
    const style = element.ownerDocument?.defaultView?.getComputedStyle?.(element);
    const width = parseFloat(style?.width ?? "");
    if (style && Number.isFinite(width) && width > 0) {
      if (style.boxSizing !== "content-box") return width;
      return width
        + (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
        + (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.borderRightWidth) || 0);
    }
    return element.getBoundingClientRect().width;
  }

  // The registered --sidebar-resolved-length computes a token to pixels on the
  // host; a probe is only the fallback for a percentage token.
  private resolvedLength(tokenName: string, fallback: number): number {
    const style = this.host.style;
    const hadStyle = this.host.hasAttribute("style");
    const authored = style.getPropertyValue("--sidebar-resolved-length");
    style.setProperty("--sidebar-resolved-length", `var(${tokenName})`);
    const resolved = this.host.ownerDocument.defaultView?.getComputedStyle(this.host).getPropertyValue("--sidebar-resolved-length").trim() ?? "";
    if (authored) style.setProperty("--sidebar-resolved-length", authored);
    else style.removeProperty("--sidebar-resolved-length");
    if (!hadStyle && !this.host.getAttribute("style")) this.host.removeAttribute("style");
    const length = resolved.endsWith("px") ? parseFloat(resolved) : NaN;
    if (Number.isFinite(length) && length > 0) return length;

    const probe = this.host.ownerDocument.createElement("div");
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    probe.style.pointerEvents = "none";
    probe.style.inlineSize = `var(${tokenName})`;
    this.host.append(probe);
    const value = this.layoutWidth(probe);
    probe.remove();
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }

  private resizeBounds(): { min: number; max: number; step: number } {
    const shellWidth = this.layoutWidth(this.host);
    const min = Math.max(this.resolvedLength("--container-280", 280), this.intrinsicHeadWidth());
    // A configuration Pane opens at its widest useful width (container-480, where
    // every eligible Configuration choice is a Toggle Group), so its default is
    // also its ceiling; navigation grows to container-400.
    const tokenMax = this.paneKind() === "configuration"
      ? this.resolvedLength("--container-480", 480)
      : this.resolvedLength("--container-400", 400);
    const step = this.resolvedLength("--spacing-8", 8);
    const maxFromShell = shellWidth > min ? shellWidth - this.resolvedLength("--sidebar-icon-width", 56) : tokenMax;
    const max = Math.max(min, Math.min(tokenMax, maxFromShell));
    return { min, max, step };
  }

  // The Pane's head row sets the floor: its actions, Pane Trigger and gutter must
  // fit on one line. The heading ellipsizes, so it adds nothing.
  private intrinsicHeadWidth(): number {
    const view = this.host.ownerDocument.defaultView;
    const pane = this.pane();
    const row = pane?.querySelector<HTMLElement>(":scope > .pane > .pane__header > .pane__header-intro > .pane__header-row") ?? null;
    const panel = row?.closest<HTMLElement>(".sidebar__panel") ?? null;
    if (!view || !row || !panel || !row.getClientRects().length) return 0;
    const inlineSize = row.style.getPropertyValue("inline-size");
    const priority = row.style.getPropertyPriority("inline-size");
    const heading = row.querySelector<HTMLElement>(":scope > .pane__header-lead > .pane__heading") ?? undefined;
    const headingMax = heading?.style.getPropertyValue("max-inline-size") ?? "";
    const headingPriority = heading?.style.getPropertyPriority("max-inline-size") ?? "";
    let required = 0;
    try {
      row.style.setProperty("inline-size", "max-content", "important");
      heading?.style.setProperty("max-inline-size", "0px", "important");
      let width = this.layoutWidth(row);
      for (let node: HTMLElement | null = row; node; node = node.parentElement) {
        const style = view.getComputedStyle(node);
        width += (parseFloat(style.marginInlineStart) || 0) + (parseFloat(style.marginInlineEnd) || 0);
        if (node !== row) {
          width += (parseFloat(style.paddingInlineStart) || 0) + (parseFloat(style.paddingInlineEnd) || 0)
            + (parseFloat(style.borderInlineStartWidth) || 0) + (parseFloat(style.borderInlineEndWidth) || 0);
        }
        if (node === panel) break;
      }
      if (Number.isFinite(width)) required = Math.ceil(width);
    } finally {
      if (inlineSize) row.style.setProperty("inline-size", inlineSize, priority);
      else row.style.removeProperty("inline-size");
      if (heading) {
        if (headingMax) heading.style.setProperty("max-inline-size", headingMax, headingPriority);
        else heading.style.removeProperty("max-inline-size");
      }
    }
    return required;
  }

  private panelWidth(): number {
    const panel = this.host.querySelector<HTMLElement>(".sidebar__panel");
    return panel ? this.layoutWidth(panel) : 0;
  }

  private clampResizeWidth(value: number, bounds = this.resizeBounds()): number {
    return Math.round(Math.min(bounds.max, Math.max(bounds.min, value)));
  }

  private panelSettled(): boolean {
    const expanded = this.isMobile || this.open || this.normalizedCollapsible() === "none";
    if (!expanded) return false;
    const shell = this.host.querySelector<HTMLElement>(".sidebar-shell");
    const panel = shell?.querySelector<HTMLElement>(".sidebar__panel");
    return ![shell, panel].some((element) => element?.getAnimations?.().some((animation) => animation.playState === "running"));
  }

  private resizeBasisWidth(bounds: { min: number; max: number; step: number }): number {
    if (this.host.style.getPropertyValue("--sidebar-width")) {
      return this.resolvedLength("--sidebar-width", this.resizeWidth || bounds.min);
    }
    const panelWidth = this.panelSettled() ? this.panelWidth() : 0;
    if (panelWidth >= bounds.min) return panelWidth;
    if (this.resizeWidth >= bounds.min) return this.resizeWidth;
    return this.resolvedLength("--sidebar-width", this.resolvedLength("--container-280", 280));
  }

  private syncResizeMetrics(): void {
    if (this.isMobile) return;
    const bounds = this.resizeBounds();
    this.resizeMin = Math.round(bounds.min);
    this.resizeMax = Math.round(bounds.max);
    this.resizeStep = Math.round(bounds.step);
    this.resizeWidth = this.clampResizeWidth(this.resizeBasisWidth(bounds), bounds);
    const panelWidth = this.panelWidth();
    if (this.panelSettled() && panelWidth > 0 && panelWidth < bounds.min) this.applyResizeWidth(this.resizeWidth, false, bounds);
  }

  private applyResizeWidth(width: number, emit = false, bounds = this.resizeActiveBounds ?? this.resizeBounds()): void {
    const next = this.clampResizeWidth(width, bounds);
    this.resizeMin = Math.round(bounds.min);
    this.resizeMax = Math.round(bounds.max);
    this.resizeStep = Math.round(bounds.step);
    this.resizeWidth = next;
    this.host.style.setProperty("--sidebar-width", `${next}px`);
    this.host.querySelector<HTMLElement>(".sidebar-shell")?.style.setProperty("--sidebar-width", `${next}px`);
    if (emit) this.emitChange("desktop", "resize", next);
  }

  // The resize handle capability owns the gesture and the keys, as it does for
  // Split View's separator; Sidebar turns them into the panel's width. A single
  // press does nothing; Enter closes and opens the panel; a double press
  // returns the default width.
  private readonly resizeHandle = new ResizeHandleController({
    axis: () => "x",
    enabled: () => this.canResize(),
    start: (event) => {
      const bar = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
      const collapsible = this.normalizedCollapsible();
      this.resizeStartOpen = collapsible === "none" || this.open;
      if (bar) this.openForResize(bar);
      this.syncResizeMetrics();
      this.resizeActiveBounds = this.resizeBounds();
      this.resizeStartWidth = this.resizeWidth;
    },
    move: (delta) => this.resizeBy(delta),
    end: (moved, cancelled) => {
      const collapsedByDrag = this.resizeDragCollapsed;
      this.releaseResize();
      if (!cancelled && moved && !collapsedByDrag) this.emitChange("desktop", "resize", this.resizeWidth);
    },
    key: (intent) => this.resizeByKey(intent),
    toggle: () => this.toggleFromResizeBar(),
    reset: () => this.resetResizeWidth(),
    draggingChanged: (dragging) => {
      this.resizeDragging = dragging;
      this.host.toggleAttribute("data-resizing", dragging);
    },
  });

  private resizeBy(delta: number): void {
    // Moving away from the page widens the panel: right for a panel at the
    // left edge.
    const width = this.resizeStartWidth + (this.atLeftEdge() ? delta : -delta);
    if (this.normalizedCollapsible() !== "none") {
      const bounds = this.resizeActiveBounds ?? this.resizeBounds();
      const collapseLine = bounds.min / 2;
      if (!this.resizeDragCollapsed && width < collapseLine) {
        this.collapseFromDrag();
        return;
      }
      if (this.resizeDragCollapsed) {
        if (width < collapseLine + bounds.step) return;
        this.reopenFromDrag(width);
        return;
      }
    }
    this.applyResizeWidth(width);
  }

  private resizeByKey(intent: ResizeHandleKey): boolean {
    const bar = this.host.querySelector<HTMLElement>(".sidebar__resize-bar");
    if (bar) this.openForResize(bar);
    const bounds = this.resizeBounds();
    const width = this.resizeWidth || this.clampResizeWidth(this.resizeBasisWidth(bounds), bounds);
    let next: number;
    if ("to" in intent) {
      next = intent.to === "home" ? bounds.min : bounds.max;
    } else {
      // The arrow keys follow the direction on screen: away from the page widens.
      const wider = this.atLeftEdge() ? intent.step > 0 : intent.step < 0;
      next = width + (wider ? bounds.step : -bounds.step);
    }
    this.applyResizeWidth(next, true);
    return true;
  }

  // Enter: closes the panel, or opens it. An offcanvas panel takes its resize
  // bar with it, so focus goes to the Pane Trigger that opens it again.
  private toggleFromResizeBar(): boolean {
    if (this.normalizedCollapsible() === "none") return false;
    const closing = this.open;
    this.setDesktopOpen(!this.open, "trigger");
    if (closing) {
      void this.host.updateComplete.then(() => {
        if (!this.canResize()) this.paneTrigger?.querySelector<HTMLElement>("button")?.focus();
      });
    }
    return true;
  }

  // A double press: back to the width the stylesheet gives the panel.
  private resetResizeWidth(): void {
    this.host.style.removeProperty("--sidebar-width");
    this.host.querySelector<HTMLElement>(".sidebar-shell")?.style.removeProperty("--sidebar-width");
    const width = this.resolvedLength("--sidebar-width", this.resolvedLength("--container-280", 280));
    this.applyResizeWidth(width, true);
  }

  private openForResize(bar: HTMLElement): void {
    const collapsible = this.normalizedCollapsible();
    if (collapsible !== "icon" && collapsible !== "peek") return;
    if (!this.open) this.open = true;
    this.clearPeekPreviewSuppression();
    const shell = bar.closest<HTMLElement>(".sidebar-shell");
    shell?.setAttribute("data-open", "");
    shell?.removeAttribute("data-collapsed");
    shell?.removeAttribute("data-peek-suppressed");
  }

  private snapDuringResize(): void {
    this.host.setAttribute("data-resize-snapping", "");
    if (this.resizeSnapTimer !== null) clearTimeout(this.resizeSnapTimer);
    const view = this.host.ownerDocument.defaultView;
    view?.requestAnimationFrame?.(() => {
      const shell = this.host.querySelector<HTMLElement>(".sidebar-shell");
      const duration = shell ? getTransitionDurationMs(shell) : 0;
      this.resizeSnapTimer = (view?.setTimeout ?? setTimeout)(() => {
        this.resizeSnapTimer = null;
        this.host.removeAttribute("data-resize-snapping");
      }, duration) as unknown as number;
    });
  }

  private collapseFromDrag(): void {
    this.resizeDragCollapsed = true;
    this.applyResizeWidth(this.resizeStartWidth);
    this.snapDuringResize();
    this.setDesktopOpen(false, "resize");
  }

  private reopenFromDrag(width: number): void {
    this.resizeDragCollapsed = false;
    this.applyResizeWidth(width);
    this.snapDuringResize();
    this.setDesktopOpen(true, "resize");
  }

  private releaseResize(): void {
    this.resizeActiveBounds = null;
    this.resizeStartOpen = false;
    this.resizeDragCollapsed = false;
    this.resizeDragging = false;
    this.host.removeAttribute("data-resizing");
  }


  private renderResizeHandle(panelId: string) {
    const now = this.resizeWidth || this.panelWidth() || this.resizeMin;
    return html`<div class="sidebar__resize-bar" role="separator" tabindex="0" data-separator=${normalizeResizeHandleSeparator(this.separator)} data-dragging=${ifDefined(this.resizeDragging ? "" : undefined)} aria-label=${this.resizeLabel} aria-orientation="vertical" aria-controls=${panelId} aria-valuemin=${String(this.resizeMin)} aria-valuemax=${String(this.resizeMax)} aria-valuenow=${String(Math.round(now))} @pointerdown=${this.resizeHandle.pointerdown} @pointermove=${this.resizeHandle.pointermove} @pointerup=${this.resizeHandle.pointerend} @pointercancel=${this.resizeHandle.pointerend} @lostpointercapture=${this.resizeHandle.pointerend} @keydown=${this.resizeHandle.keydown} @dblclick=${this.resizeHandle.dblclick}><span class="sidebar__resize-handle" aria-hidden="true"></span></div>`;
  }


  // ---------------------------------------------------------------------------
  render() {
    const side = this.normalizedSide();
    const collapsible = this.normalizedCollapsible();
    const isPeek = collapsible === "peek";
    const docked = this.showDocked();
    const peekClosing = isPeek && !this.isMobile && this.peekClosing;
    const panelId = this.panelId();
    const anchorId = `--sb-${this.instanceId}`;
    const hasPane = Boolean(this.pane());
    // The inset chrome holds a toggle while the mobile Drawer is closed, and
    // for a host without a Pane that still asks for one.
    const insetTrigger = this.trigger && (this.isMobile || !hasPane);
    const triggerOpen = this.isMobile ? this.mobileOpen : docked;
    const renderInsetTrigger = () => html`<n-pane-trigger class="sidebar__trigger sidebar__inset-trigger" label=${this.triggerLabel} ?open=${triggerOpen} controls=${panelId} side=${side} data-sidebar-trigger="" data-sidebar-peek-preview-trigger=${ifDefined(isPeek && !this.isMobile && !docked ? "" : undefined)} data-sidebar-peek-open-trigger=${ifDefined(isPeek && !this.isMobile && docked ? "" : undefined)} style=${isPeek && !this.isMobile ? styleMap({ anchorName: anchorId }) : nothing}></n-pane-trigger>`;

    const insetContent = html`${insetTrigger ? html`<div class="sidebar__inset-chrome">${renderInsetTrigger()}${this.slotted("inset-actions")}</div>` : nothing}<div class="sidebar__inset-body">${this.slotted("inset")}</div>`;
    const insetRegion = this.host.parentElement?.closest("main, [role='main']")
      ? html`<div class="sidebar__inset">${insetContent}</div>`
      : html`<main class="sidebar__inset">${insetContent}</main>`;

    // Mobile: the same Pane moves into a Drawer, which owns the overlay, the
    // focus trap, the scroll lock and every dismissal.
    const panel = this.isMobile
      ? html`<n-drawer class="sidebar__drawer" side=${this.atLeftEdge() ? "left" : "right"} ?open=${this.mobileOpen} ?non-modal=${!this.mobileModal} ?dismiss-on-escape=${this.dismissOnEscape} ?disable-pointer-dismissal=${!this.dismissOnBackdrop} heading="">${this.slotted()}</n-drawer>`
      : html`<aside class="sidebar" aria-label=${this.label}><div class="sidebar__panel" id=${panelId} tabindex="-1" style=${isPeek ? styleMap({ positionAnchor: anchorId }) : nothing}><div class="sidebar__inner">${this.slotted()}</div>${this.canResize() ? this.renderResizeHandle(panelId) : nothing}</div></aside>`;

    const appearance = this.appearance === "brand" ? "brand" : this.appearance === "neutral" ? "neutral" : undefined;
    return html`<div class="sidebar-shell" data-appearance=${ifDefined(appearance)} data-open=${ifDefined(docked ? "" : undefined)} data-collapsed=${ifDefined(docked ? undefined : "")} data-mobile-open=${ifDefined(this.mobileOpen ? "" : undefined)} data-mobile=${ifDefined(this.isMobile ? "" : undefined)} data-side=${side} data-floating=${ifDefined(this.floating ? "" : undefined)} data-inset=${ifDefined(this.inset ? "" : undefined)} data-flat=${ifDefined(this.raised ? undefined : "")} data-workspace=${ifDefined(this.workspace ? "" : undefined)} data-collapsible=${collapsible} data-pane-trigger=${ifDefined(this.hasPaneTrigger() ? "" : undefined)} data-peek-preview=${ifDefined(isPeek && !this.isMobile && !docked && this.peekPreview ? "" : undefined)} data-peek-suppressed=${ifDefined(isPeek && !this.isMobile && this.peekPreviewSuppressed ? "" : undefined)} data-peek-closing=${ifDefined(peekClosing ? "" : undefined)} @pointerleave=${this.clearPeekPreviewSuppression}>${this.paneFollowsInset() ? html`${insetRegion}${panel}` : html`${panel}${insetRegion}`}</div>`;
  }
}
