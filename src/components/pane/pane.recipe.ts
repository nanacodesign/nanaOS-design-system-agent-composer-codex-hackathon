import { html, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";

// The Pane's regions. `slots` selects which of the head row's heading, heading
// actions, panel actions, Pane Trigger region and close, the description, the
// tabs, the pinned content and the footer render. Blank renders every region
// that has authored content.
const PANE_REGION_SLOTS = {
  values: ["heading", "heading-actions", "actions", "pane-trigger", "close", "description", "tabs", "pinned", "footer"],
  defaults: ["heading", "heading-actions", "actions", "pane-trigger", "footer"],
} as const;

const PANE_KINDS = ["navigation", "configuration"] as const;
export type PaneKind = (typeof PANE_KINDS)[number];

// =============================================================================
// Showcase fragments. One vocabulary feeds the examples and the Playground:
// a navigation Pane (projects) and a configuration Pane (a Button's settings).
// Every part is an existing nanaOS host; the Pane owns only its regions. The
// build reads these top-level const string literals statically.
// =============================================================================
const PANE_HEADING = `<h2 slot="heading">Projects</h2>`;
const PANE_HEADING_CONFIGURATION = `<h2 slot="heading">Button</h2>`;
const PANE_HEADING_ACTIONS = `<n-button slot="heading-actions" slots="icon-only" icon="open_in_new" surface="transparent" size="14" aria-label="Open in catalog"></n-button>`;
const PANE_ACTIONS = `<n-button slot="actions" slots="icon-only" icon="search" surface="transparent" size="14" aria-label="Search"></n-button>`;
const PANE_TRIGGER = `<n-pane-trigger slot="pane-trigger" label="Toggle pane" open></n-pane-trigger>`;
const PANE_CLOSE = `<n-button slot="close" slots="icon-only" icon="close" surface="transparent" size="14" aria-label="Close"></n-button>`;
const PANE_DESCRIPTION = `<p slot="description">Design workspace</p>`;
const PANE_DESCRIPTION_CONFIGURATION = `<p slot="description">Choose how the Button reads, then copy its code.</p>`;
const PANE_TABS = `<n-tabs slot="tabs" size="14" items="Projects,Recent" value="main,second" active="main" label="Pane tabs"></n-tabs>`;
const PANE_TABS_CONFIGURATION = `<n-tabs slot="tabs" size="14" items="Tune,Notes" value="main,second" active="main" label="Pane tabs"></n-tabs>`;

// Rows are the Navigation List, whose rows own the Pane's content line: the
// row box carries the gutter, so its label sits on the head row's line.
const PANE_ROW = `<li class="navigation-list__item"><a class="navigation-list__row" href="#`;
const PANE_FOLDER = `"><span class="icon" aria-hidden="true">folder</span><span class="navigation-list__label">`;
const PANE_ROW_END = `</span></a></li>`;
const PANE_PROJECT_ROWS = `${PANE_ROW}nanaos" aria-current="page${PANE_FOLDER}Nanaos${PANE_ROW_END}${PANE_ROW}site${PANE_FOLDER}nanacodesign.com${PANE_ROW_END}${PANE_ROW}experiments${PANE_FOLDER}UI Experiments${PANE_ROW_END}${PANE_ROW}adr${PANE_FOLDER}Design System ADR${PANE_ROW_END}${PANE_ROW}rulebook${PANE_FOLDER}Rulebook${PANE_ROW_END}${PANE_ROW}infographic${PANE_FOLDER}Infographic recipe${PANE_ROW_END}${PANE_ROW}portal${PANE_FOLDER}Portal${PANE_ROW_END}${PANE_ROW}archive${PANE_FOLDER}Archive${PANE_ROW_END}${PANE_ROW}brand${PANE_FOLDER}Brand engine${PANE_ROW_END}${PANE_ROW}catalog${PANE_FOLDER}Catalog${PANE_ROW_END}${PANE_ROW}scene${PANE_FOLDER}Scene${PANE_ROW_END}${PANE_ROW}notes${PANE_FOLDER}Notes${PANE_ROW_END}`;
const PANE_HISTORY = `"><span class="icon" aria-hidden="true">history</span><span class="navigation-list__label">`;
const PANE_RECENT_ROWS = `${PANE_ROW}recent-1${PANE_HISTORY}Pane anatomy${PANE_ROW_END}${PANE_ROW}recent-2${PANE_HISTORY}Scroll axis${PANE_ROW_END}${PANE_ROW}recent-3${PANE_HISTORY}Title rungs${PANE_ROW_END}`;
const PANE_PINNED_ROWS = `${PANE_ROW}new"><span class="icon" aria-hidden="true">edit_square</span><span class="navigation-list__label">New chat${PANE_ROW_END}${PANE_ROW}starred"><span class="icon" aria-hidden="true">star</span><span class="navigation-list__label">Starred${PANE_ROW_END}`;
const PANE_USER_ROWS = `<li class="navigation-list__item"><button class="navigation-list__row" type="button"><n-avatar data-content-slot="avatar" size="24" fallback="NA" alt=""></n-avatar><span class="navigation-list__label">nana</span><span class="icon navigation-list__end-icon" aria-hidden="true">unfold_more</span></button></li>`;

const PANE_NAV_LIST = `<n-navigation-list label="Projects"><section class="navigation-list__group"><ul class="navigation-list__list">${PANE_PROJECT_ROWS}</ul></section></n-navigation-list>`;
const PANE_RECENT_LIST = `<n-navigation-list label="Recent"><section class="navigation-list__group"><ul class="navigation-list__list">${PANE_RECENT_ROWS}</ul></section></n-navigation-list>`;
const PANE_PINNED_LIST = `<n-navigation-list slot="pinned" label="Actions"><ul class="navigation-list__list">${PANE_PINNED_ROWS}</ul></n-navigation-list>`;
const PANE_FOOTER = `<n-navigation-list slot="footer" slots="label avatar end-icon"><ul class="navigation-list__list">${PANE_USER_ROWS}</ul></n-navigation-list>`;
const PANE_CONFIGURATION = `<n-configuration label="Button configuration"><n-field label="Label" size="14"><n-input size="14" label="" show-label="false" value="Save changes"></n-input></n-field><n-field label="Size" size="14"><n-select size="14" label="" items="14:14|16:16|18:18" value="16"></n-select></n-field><n-field class="configuration__field" size="14" label="Disabled" orientation="horizontal"><span slot="label" class="configuration__label">Disabled</span><n-switch size="14" label></n-switch></n-field></n-configuration>`;
const PANE_NOTES = `<div class="typography-composition" data-gap="14" data-composition-id="g14/title:16/body:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Outcome</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Filled surface at size 16 keeps the label readable on both themes.</span></div>`;

// Static class markup of the composed parts, for the copyable Code.
const BUTTON_OPEN_HTML = `<button class="button button--transparent button--14 button--icon-only" type="button" aria-label="Open in catalog"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">open_in_new</span></span></button>`;
const BUTTON_SEARCH_HTML = `<button class="button button--transparent button--14 button--icon-only" type="button" aria-label="Search"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">search</span></span></button>`;
const BUTTON_CLOSE_HTML = `<button class="button button--transparent button--14 button--icon-only" type="button" aria-label="Close"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">close</span></span></button>`;
const TRIGGER_HTML = `<button class="pane-trigger" type="button" aria-label="Toggle pane" aria-expanded="true" data-side="start" data-size="32" data-shape="rectangle"><span class="animated-toggle-icon" aria-hidden="true"></span></button>`;
const NAV_LIST_HTML = `<nav class="navigation-list" aria-label="Projects" data-slots="label start-icon meta badge action"><section class="navigation-list__group"><ul class="navigation-list__list">${PANE_PROJECT_ROWS}</ul></section></nav>`;
const FOOTER_HTML = `<div class="navigation-list" data-slots="label avatar end-icon"><ul class="navigation-list__list">${PANE_USER_ROWS}</ul></div>`;
const HEAD_LEAD_HTML = `<div class="pane__header-lead"><div class="pane__heading"><h2>Projects</h2></div><div class="pane__heading-actions">${BUTTON_OPEN_HTML}</div></div>`;
const HEAD_ROW_HTML = `<div class="pane__header-row">${HEAD_LEAD_HTML}<div class="pane__actions">${BUTTON_SEARCH_HTML}</div><div class="pane__pane-trigger">${TRIGGER_HTML}</div></div>`;
const HEAD_ROW_CLOSE_HTML = `<div class="pane__header-row">${HEAD_LEAD_HTML}<div class="pane__actions">${BUTTON_SEARCH_HTML}</div><div class="pane__close">${BUTTON_CLOSE_HTML}</div></div>`;
const PANE_HTML = `<div class="pane-demo-frame"><div class="pane" data-kind="navigation" data-slots="heading heading-actions actions pane-trigger footer"><header class="pane__header"><div class="pane__header-intro">${HEAD_ROW_HTML}</div></header><div class="pane__body">${NAV_LIST_HTML}</div><footer class="pane__footer">${FOOTER_HTML}</footer></div></div>`;
const PANE_HTML_CLOSE = `<div class="pane-demo-frame"><div class="pane" data-kind="navigation" data-slots="heading heading-actions actions close footer"><header class="pane__header"><div class="pane__header-intro">${HEAD_ROW_CLOSE_HTML}</div></header><div class="pane__body">${NAV_LIST_HTML}</div><footer class="pane__footer">${FOOTER_HTML}</footer></div></div>`;
const PANE_HTML_DESCRIPTION = `<div class="pane-demo-frame"><div class="pane" data-kind="navigation" data-slots="heading heading-actions actions pane-trigger description footer"><header class="pane__header"><div class="pane__header-intro">${HEAD_ROW_HTML}<div class="pane__description"><p>Design workspace</p></div></div></header><div class="pane__body">${NAV_LIST_HTML}</div><footer class="pane__footer">${FOOTER_HTML}</footer></div></div>`;
const PANE_HTML_COLLAPSED = `<div class="pane-demo-frame pane-demo-frame--collapsed"><div class="pane" data-kind="navigation" data-slots="heading heading-actions actions pane-trigger footer" data-collapsed><header class="pane__header"><div class="pane__header-intro">${HEAD_ROW_HTML}</div></header><div class="pane__body">${NAV_LIST_HTML}</div><footer class="pane__footer">${FOOTER_HTML}</footer></div></div>`;
const PANE_HTML_CONFIGURATION = `<div class="pane-demo-frame"><div class="pane" data-kind="configuration" data-slots="heading heading-actions pane-trigger description"><header class="pane__header"><div class="pane__header-intro"><div class="pane__header-row"><div class="pane__header-lead"><div class="pane__heading"><h2>Button</h2></div><div class="pane__heading-actions">${BUTTON_OPEN_HTML}</div></div><div class="pane__pane-trigger">${TRIGGER_HTML}</div></div><div class="pane__description"><p>Choose how the Button reads, then copy its code.</p></div></div></header><div class="pane__body">${PANE_CONFIGURATION}</div></div></div>`;

// Web Component examples.
const PANE_WC_OPEN = `<div class="pane-demo-frame"><n-pane`;
const PANE_WC_DEFAULT = `${PANE_WC_OPEN}>${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_TRIGGER}${PANE_NAV_LIST}${PANE_FOOTER}</n-pane></div>`;
const PANE_WC_CLOSE = `${PANE_WC_OPEN} slots="heading heading-actions actions close footer">${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_CLOSE}${PANE_NAV_LIST}${PANE_FOOTER}</n-pane></div>`;
const PANE_WC_DESCRIPTION = `${PANE_WC_OPEN} slots="heading heading-actions actions pane-trigger description footer">${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_TRIGGER}${PANE_DESCRIPTION}${PANE_NAV_LIST}${PANE_FOOTER}</n-pane></div>`;
const PANE_WC_TABS = `${PANE_WC_OPEN} slots="heading heading-actions actions pane-trigger description tabs footer">${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_TRIGGER}${PANE_DESCRIPTION}${PANE_TABS}<div data-pane-tab="main">${PANE_NAV_LIST}</div><div data-pane-tab="second">${PANE_RECENT_LIST}</div>${PANE_FOOTER}</n-pane></div>`;
const PANE_WC_TABS_LEAD = `${PANE_WC_OPEN} slots="actions pane-trigger tabs footer">${PANE_ACTIONS}${PANE_TRIGGER}${PANE_TABS}<div data-pane-tab="main">${PANE_NAV_LIST}</div><div data-pane-tab="second">${PANE_RECENT_LIST}</div>${PANE_FOOTER}</n-pane></div>`;
const PANE_WC_PINNED = `${PANE_WC_OPEN}>${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_TRIGGER}${PANE_PINNED_LIST}${PANE_NAV_LIST}${PANE_FOOTER}</n-pane></div>`;
const PANE_WC_NO_FOOTER = `${PANE_WC_OPEN} slots="heading heading-actions actions pane-trigger">${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_TRIGGER}${PANE_NAV_LIST}</n-pane></div>`;
const PANE_WC_COLLAPSED = `<div class="pane-demo-frame pane-demo-frame--collapsed"><n-pane collapsed>${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_TRIGGER}${PANE_NAV_LIST}${PANE_FOOTER}</n-pane></div>`;
const PANE_WC_NEUTRAL = `${PANE_WC_OPEN} appearance="neutral">${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_TRIGGER}${PANE_NAV_LIST}${PANE_FOOTER}</n-pane></div>`;
const PANE_WC_BRAND = `${PANE_WC_OPEN} appearance="brand">${PANE_HEADING}${PANE_HEADING_ACTIONS}${PANE_ACTIONS}${PANE_TRIGGER}${PANE_NAV_LIST}${PANE_FOOTER}</n-pane></div>`;
const PANE_HTML_BRAND = `<div class="pane-demo-frame"><div class="pane" data-kind="navigation" data-appearance="brand" data-slots="heading heading-actions actions pane-trigger footer"><header class="pane__header"><div class="pane__header-intro">${HEAD_ROW_HTML}</div></header><div class="pane__body">${NAV_LIST_HTML}</div><footer class="pane__footer">${FOOTER_HTML}</footer></div></div>`;
const PANE_WC_CONFIGURATION = `${PANE_WC_OPEN} kind="configuration" slots="heading heading-actions pane-trigger description">${PANE_HEADING_CONFIGURATION}${PANE_HEADING_ACTIONS}${PANE_TRIGGER}${PANE_DESCRIPTION_CONFIGURATION}${PANE_CONFIGURATION}</n-pane></div>`;


export const paneRecipe = defineRecipe({
  name: "Pane",
  slug: "pane",
  reconciliation: {
    signals: ["pane", "panel-content", "sidebar-panel", "drawer-panel", "header-body-footer"],
  },
  tag: "n-pane",
  description: "The content column a panel holds: a pinned header, a scrolling body and a pinned footer, each region switched through slots.",
  version: "1.0.0",
  source: "src/components/pane/pane.recipe.ts",
  summary:
    "A Pane is what fills a Sidebar or a Drawer: the head row (heading, heading actions, panel actions, the Pane Trigger region, a close), a description, tabs, pinned content, the scrolling body (a Navigation List or a Configuration) and the footer. The host owns the surface, width and motion; the Pane owns its regions and their rhythm.",
  previewCss: `
/* A standalone Pane has no surface or width of its own; the demo frame stands
   in for the Sidebar panel (its dim1 rung) at a fixed size so the
   pinned header and footer and the scrolling body read. */
.pane-demo-frame {
  display: flex;
  flex-direction: column;
  inline-size: var(--container-320);
  max-inline-size: var(--container-full);
  block-size: var(--container-480);
  margin-inline: auto;
  border: var(--border-width-1) solid var(--border-a20);
  border-radius: var(--border-radius-16);
  overflow: hidden;
  background: var(--background-dim1);
}
.pane-demo-frame--collapsed {
  inline-size: var(--container-48);
}
`,
  props: [
    { name: "slots", type: "string", default: "heading heading-actions actions pane-trigger footer", description: "Visible Pane regions: heading, heading-actions, actions, pane-trigger, close, description, tabs, pinned, footer. heading and heading-actions lead the head row; actions, pane-trigger and close trail at its end. pinned is the pinned content under the head row. description sits under the row; tabs renders the authored Tabs under the description (or leads the row without a heading) and switches the body between its [data-pane-tab] panels (tab prop). A collapse keeps only the Pane Trigger region. Blank renders every region that has authored content." },
    { name: "kind", type: ["navigation", "configuration"], default: "navigation", description: "What the body holds. navigation: a Navigation List; the head row leads on the rows' 16px content line. configuration: a Configuration region of Fields and Field Sets; the head aligns to its 24px content line and the heading is a one-line title." },
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral keeps System feedback on the rows inside; brand gives the Navigation List rows Brand ink and the Brand hover, pressed and selected planes. The Pane's own chrome stays System. Omitted follows the Sidebar around the Pane; a value sets a boundary." },
    { name: "collapsed", type: "boolean", default: false, description: "The icon rail. The head row keeps only its Pane Trigger region, centred; the heading, heading actions, panel actions, description and tabs leave the rail, and every Navigation List inside collapses with it. The host (a Sidebar) sets it while it collapses the panel." },
    { name: "triggerOnly", type: "boolean", default: false, description: "The toggle strip. Only the Pane Trigger region stays, centred; every other region fades out and leaves the tab order while keeping its layout. A Sidebar sets it while an offcanvas or peek panel collapses behind its own toggle.", playgroundControl: false },
    { name: "divider", type: "boolean", default: false, description: "The head row as a bar beside a Top Bar: the Top Bar's 44, with the Top Bar's divider under it across the Pane (1px --border-a20), so the two lines meet (nana). Set it on the Pane of a Sidebar that stands beside a Top Bar with divider." },
    { name: "tab", type: "string", default: "", description: "Active panel while the tabs region is listed: the value of the slot='tabs' Tabs item whose body children with a matching data-pane-tab show; children without data-pane-tab always show. Blank follows the authored Tabs active value, then the first panel. The Pane keeps the Tabs and this prop in sync and emits pane-tab-change.", playgroundControl: false },
  ],
  variants: {
    kind: ["navigation", "configuration"],
    appearance: ["neutral", "brand"],
  },
  defaults: {
    slots: "heading heading-actions actions pane-trigger footer",
    kind: "navigation",
    appearance: "neutral",
    collapsed: false,
    triggerOnly: false,
    divider: false,
    tab: "",
  },
  contentSlots: PANE_REGION_SLOTS,
  slots: [
    { name: "heading", description: "The Pane's title: a wordmark, a product name, or the subject a configuration Pane edits. Leads the head row (heading region). Keeps the surface's heading level (h1 to h6); the region sets the type.", className: "pane__heading", element: "div" },
    { name: "heading-actions", description: "Actions on the heading's subject (open in catalog), inline right after the heading (heading-actions region). Hidden while collapsed.", className: "pane__heading-actions", element: "div" },
    { name: "actions", description: "Panel-wide actions (search) at the end of the head row, before the Pane Trigger region (actions region). Hidden while collapsed.", className: "pane__actions", element: "div" },
    { name: "pane-trigger", description: "The panel's own toggle at the end of the head row (pane-trigger region): the Pane Trigger a Sidebar places. The host places it; it stays through a collapse.", className: "pane__pane-trigger", element: "div" },
    { name: "close", description: "A close Button at the very end of the head row (close region), on any viewport: a Drawer places its own, with data-drawer-close, while show-close is on; a host that dismisses the panel another way authors one (n-button icon=\"close\"). Hidden while collapsed.", className: "pane__close", element: "div" },
    { name: "description", description: "A short lede under the head row (description region).", className: "pane__description", element: "div" },
    { name: "tabs", description: "One Tabs (n-tabs, size 14) that switches the body between its [data-pane-tab] panels (tabs region): under the description on the rows' line; without a heading region it leads the head row on the heading's line, centred with the Pane Trigger region. Hidden while collapsed.", className: "pane__tabs", element: "div" },
    { name: "pinned", description: "Further pinned content under the head row (pinned region): an action list, a search field. Stays above the scroll with the head.", className: "pane__pinned", element: "div" },
    { name: "default", description: "The body, the one region that scrolls: a Navigation List, or a Configuration for kind=configuration. Children with data-pane-tab are the tab panels.", className: "pane__body", element: "div" },
    { name: "footer", description: "Pinned below the body: a user row, settings, low-priority actions.", className: "pane__footer", element: "footer" },
  ],
  tokens: {},
  states: ["collapsed"],
  capabilities: {
    interaction: {
      runtime: "The Pane places its authored regions, hides the ones left out of slots or left empty, keeps the Tabs in the tabs region and the tab prop in sync with the [data-pane-tab] panels, and gives the authored heading an id a host can name itself by.",
    },
  },
  accessibility: {
    ariaRequirements: [
      "The heading region holds a real heading element at the surface's level (h1 on a page, h2 inside a Dialog); the Pane never changes its level.",
      "The authored heading gets an id when it has none, exposed as headingId, so a host (a Drawer) can point aria-labelledby at it.",
      "Hidden regions and inactive tab panels use the hidden attribute, so they leave the accessibility tree with the layout.",
      "The body is the only scroll region and scrolls on the block axis.",
      "A collapse keeps the Pane Trigger region reachable; the Navigation List inside surfaces its hidden labels as Tooltips.",
    ],
  },
  semantics: {
    root: { element: "div", class: "pane", purpose: "The content column of a panel: header, body, footer." },
  },
  constraints: [
    "The Pane paints no surface and sets no width: the host (Sidebar, Drawer) owns the panel's surface, width and collapse motion.",
    "Regions are direct children placed with the native slot attribute (slot=\"heading\", slot=\"footer\"); the body is the default slot. Never a placement attribute or slot=\"body\".",
    "A Sidebar places its Pane Trigger in the pane-trigger region; a Drawer places its close Button in the close region, with data-drawer-close, while show-close is on.",
    "Every part inside a Pane is an existing host: Button, Pane Trigger, Tabs, List, Configuration. The Pane never styles their anatomy.",
  ],
  events: [
    { name: "pane-tab-change", detail: "{ tab: string }", description: "Fires when the active tab panel changes, from the Tabs or the tab prop." },
  ],
  examples: [
    { id: "default", title: "Head row, body, footer", group: "Regions", props: {}, html: PANE_HTML, webComponentHtml: PANE_WC_DEFAULT },
    { id: "close", title: "With a close Button", group: "Regions", props: { slots: "heading heading-actions actions close footer" }, html: PANE_HTML_CLOSE, webComponentHtml: PANE_WC_CLOSE },
    { id: "description", title: "With a description", group: "Regions", props: { slots: "heading heading-actions actions pane-trigger description footer" }, html: PANE_HTML_DESCRIPTION, webComponentHtml: PANE_WC_DESCRIPTION },
    { id: "tabs", title: "Tabs under the description", group: "Regions", props: { slots: "heading heading-actions actions pane-trigger description tabs footer" }, html: PANE_HTML_DESCRIPTION, webComponentHtml: PANE_WC_TABS },
    { id: "tabs-lead", title: "Tabs leading the head row", group: "Regions", props: { slots: "actions pane-trigger tabs footer" }, html: PANE_HTML, webComponentHtml: PANE_WC_TABS_LEAD },
    { id: "pinned", title: "Pinned content under the head row", group: "Regions", props: {}, html: PANE_HTML, webComponentHtml: PANE_WC_PINNED },
    { id: "no-footer", title: "No footer", group: "Regions", props: { slots: "heading heading-actions actions pane-trigger" }, html: PANE_HTML, webComponentHtml: PANE_WC_NO_FOOTER },
    { id: "kind-navigation", title: "navigation", group: "Kind", props: { kind: "navigation" }, html: PANE_HTML, webComponentHtml: PANE_WC_DEFAULT },
    { id: "kind-configuration", title: "configuration", group: "Kind", props: { kind: "configuration", slots: "heading heading-actions pane-trigger description" }, html: PANE_HTML_CONFIGURATION, webComponentHtml: PANE_WC_CONFIGURATION },
    { id: "appearance-neutral", title: "neutral", group: "Appearance", props: { appearance: "neutral" }, html: PANE_HTML, webComponentHtml: PANE_WC_NEUTRAL },
    { id: "appearance-brand", title: "brand", group: "Appearance", props: { appearance: "brand" }, html: PANE_HTML_BRAND, webComponentHtml: PANE_WC_BRAND },
    { id: "collapsed", title: "collapsed", group: "State", props: { collapsed: "true" }, html: PANE_HTML_COLLAPSED, webComponentHtml: PANE_WC_COLLAPSED },
  ],
});

let paneIdCounter = 0;

export class NPane extends NanaosElement {
  static readonly tag = "n-pane";

  @property({ reflect: true }) slots?: string;
  @property({ reflect: true }) kind: PaneKind = "navigation";
  @property({ reflect: true }) appearance?: "neutral" | "brand";
  @property({ type: Boolean, reflect: true }) collapsed = false;
  @property({ type: Boolean, reflect: true, attribute: "trigger-only" }) triggerOnly = false;
  @property({ type: Boolean, reflect: true }) divider = false;
  @property({ reflect: true }) tab = "";

  private instanceId = `n-pane-${++paneIdCounter}`;
  private wired = false;
  private hasLoaded = false;

  /** The id of the authored heading, set when it has none, for a host's aria-labelledby. */
  get headingId(): string {
    return this.headingElement()?.id ?? "";
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.hasLoaded = true;
    this.wire();
  }

  // A Pane moves between hosts (a Sidebar hands it to its mobile Drawer): a
  // reconnected instance re-wires what disconnectedCallback released.
  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasLoaded) this.wire();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.wired = false;
    this.host.removeEventListener("tabs-change", this.handleTabsChange);
  }

  private wire(): void {
    if (this.wired) return;
    this.wired = true;
    this.host.addEventListener("tabs-change", this.handleTabsChange);
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.ensureHeadingId();
    this.syncCollapsedLists();
    this.syncTabPanels(changed.has("tab") && this.hasUpdated && changed.get("tab") !== undefined);
  }

  // The icon rail reaches the rows: every Navigation List the Pane owns
  // collapses with it, as a real child prop.
  private syncCollapsedLists(): void {
    this.host.querySelectorAll<HTMLElement & { collapsed?: boolean }>("n-navigation-list").forEach((list) => {
      if (list.closest("n-pane") !== this.host) return;
      if (list.collapsed !== this.collapsed) list.collapsed = this.collapsed;
    });
  }

  // slots names the regions; blank renders every region with authored content.
  private regionSlots(): Set<string> {
    const listed = resolveContentSlots(this.slots, PANE_REGION_SLOTS);
    if (listed) return new Set(listed);
    return new Set(PANE_REGION_SLOTS.values.filter((region) => this.authoredSlot(region).some(
      (node) => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()),
    )));
  }

  private normalizedKind(): PaneKind {
    return this.kind === "configuration" ? "configuration" : "navigation";
  }

  private headingElement(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(":scope > .pane > .pane__header .pane__heading > *");
  }

  private ensureHeadingId(): void {
    const heading = this.headingElement();
    if (heading && !heading.id) heading.id = `${this.instanceId}-heading`;
  }

  // The tabs region: the authored Tabs names the panels, the body children
  // with data-pane-tab are the panels. The host keeps tab, the Tabs' active
  // value and the panels' hidden state together.
  private tabsRegion(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(':scope .pane__tabs > n-tabs, :scope > [slot="tabs"]');
  }

  private tabPanels(): HTMLElement[] {
    return [...this.host.querySelectorAll<HTMLElement>("[data-pane-tab]")]
      .filter((panel) => panel.closest("n-pane") === this.host);
  }

  private syncTabPanels(announce: boolean): void {
    if (!this.regionSlots().has("tabs")) return;
    const tabs = this.tabsRegion();
    const panels = this.tabPanels();
    const active = this.tab || tabs?.getAttribute("active") || panels[0]?.dataset.paneTab || "";
    if (!active) return;
    if (this.tab !== active) { this.tab = active; return; }
    if (tabs && tabs.getAttribute("active") !== active) tabs.setAttribute("active", active);
    for (const panel of panels) panel.hidden = panel.dataset.paneTab !== active;
    if (announce) this.emit("pane-tab-change", { tab: active });
  }

  private handleTabsChange = (event: Event): void => {
    const target = event.target as HTMLElement | null;
    if (!target || target.closest("n-pane") !== this.host || !this.host.querySelector(".pane__tabs")?.contains(target)) return;
    const next = (event as CustomEvent<{ active?: string }>).detail?.active;
    if (typeof next === "string" && next !== this.tab) this.tab = next;
  };

  render() {
    const regions = this.regionSlots();
    const has = (region: string) => regions.has(region);
    const hasHead = PANE_REGION_SLOTS.values.some((region) => region !== "footer" && region !== "pinned" && has(region));
    // The tabs region sits under the description; without a heading region it
    // leads the head row instead, on the heading's line beside the Pane Trigger region.
    const tabsInRow = has("tabs") && !has("heading");
    const tabsRegion = html`<div class="pane__tabs" ?hidden=${!has("tabs")}>${this.slotted("tabs")}</div>`;
    // The lead keeps the heading actions against the heading and takes the
    // row's free space, so the panel actions and the Pane Trigger region trail at the end.
    // The intro holds the row and its description as one block.
    const head = hasHead
      ? html`<div class="pane__header-intro"><div class="pane__header-row"><div class="pane__header-lead">${tabsInRow ? tabsRegion : nothing}<div class="pane__heading" ?hidden=${!has("heading")}>${this.slotted("heading")}</div><div class="pane__heading-actions" ?hidden=${!has("heading-actions")}>${this.slotted("heading-actions")}</div></div><div class="pane__actions" ?hidden=${!has("actions")}>${this.slotted("actions")}</div><div class="pane__pane-trigger" ?hidden=${!has("pane-trigger")}>${this.slotted("pane-trigger")}</div><div class="pane__close" ?hidden=${!has("close")}>${this.slotted("close")}</div></div><div class="pane__description" ?hidden=${!has("description")}>${this.slotted("description")}</div></div>${tabsInRow ? nothing : tabsRegion}`
      : nothing;

    const appearance = this.appearance === "brand" ? "brand" : this.appearance === "neutral" ? "neutral" : undefined;
    return html`<div class="pane" data-kind=${this.normalizedKind()} data-appearance=${ifDefined(appearance)} data-slots=${[...regions].join(" ")} data-collapsed=${ifDefined(this.collapsed ? "" : undefined)} data-trigger-only=${ifDefined(this.triggerOnly ? "" : undefined)} data-divider=${ifDefined(this.divider ? "" : undefined)}><header class="pane__header">${head}<div class="pane__pinned" ?hidden=${!has("pinned")}>${this.slotted("pinned")}</div></header><div class="pane__body">${this.slotted()}</div><footer class="pane__footer" ?hidden=${!has("footer")}>${this.slotted("footer")}</footer></div>`;
  }
}
