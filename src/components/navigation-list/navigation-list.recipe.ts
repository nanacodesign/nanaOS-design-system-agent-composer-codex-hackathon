import { html, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";
import { createContentSlotVisibility, type ContentSlotElement } from "../axes/content-slot-elements";

// Row parts, selected by `slots`. They keep the values and defaults of the
// Sidebar's former `itemSlots`.
const NAVIGATION_LIST_SLOTS = {
  values: ["label", "start-icon", "avatar", "end-icon", "end-shortcut", "meta", "badge", "action"],
  defaults: ["label", "start-icon", "meta", "badge", "action"],
  exclusive: [["start-icon", "avatar"]],
} as const;

export type NavigationListStatus = "complete" | "incomplete";

// =============================================================================
// Showcase fragments. One vocabulary feeds the examples and the Playground: a
// projects group with disclosure folders and dated threads, pinned actions, an
// inbox row with every trailing part, and leaf rows with completion bullets.
// Every part inside a row is an existing host (Avatar, Tag, Button, Icon); the
// list owns the rows, the groups and the rail. The build reads these top-level
// const string literals statically.
// =============================================================================
const NL_ROW_NEW = `<li class="navigation-list__item"><a class="navigation-list__row" href="#new"><span class="icon" aria-hidden="true">edit_square</span><span class="navigation-list__label">New chat</span></a></li>`;
const NL_ROW_SEARCH = `<li class="navigation-list__item"><a class="navigation-list__row" href="#search"><span class="icon" aria-hidden="true">search</span><span class="navigation-list__label">Search</span></a></li>`;
const NL_ROW_AUTOMATIONS = `<li class="navigation-list__item"><a class="navigation-list__row" href="#automations"><span class="icon" aria-hidden="true">schedule</span><span class="navigation-list__label">Automations</span></a></li>`;
const NL_ACTIONS = `<section class="navigation-list__group"><ul class="navigation-list__list">${NL_ROW_NEW}${NL_ROW_SEARCH}${NL_ROW_AUTOMATIONS}</ul></section>`;

const NL_SUB_THREADS = `<ul class="navigation-list__sub"><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#filter" aria-current="page"><span class="navigation-list__label">Filter pattern redesign</span><span class="navigation-list__meta">1w</span></a></li><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#table"><span class="navigation-list__label">Table preview corner fix</span><span class="navigation-list__meta">1w</span></a></li><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#select"><span class="navigation-list__label">Select click blocker</span><span class="navigation-list__meta">2w</span></a></li><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#more"><span class="navigation-list__label">Show more</span></a></li></ul>`;
const NL_FOLDER_OPEN = `<li class="navigation-list__item"><button class="navigation-list__row" type="button" aria-expanded="true"><span class="icon" aria-hidden="true">folder_open</span><span class="navigation-list__label">design-system</span><span class="icon navigation-list__chevron" aria-hidden="true">keyboard_arrow_down</span></button>${NL_SUB_THREADS}</li>`;
const NL_SUB_AGENT = `<ul class="navigation-list__sub" hidden><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#round-3"><span class="navigation-list__label">Round 3 transcript</span><span class="navigation-list__meta">3w</span></a></li><li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#judge"><span class="navigation-list__label">Judge prompt</span><span class="navigation-list__meta">3w</span></a></li></ul>`;
const NL_FOLDER_CLOSED = `<li class="navigation-list__item"><button class="navigation-list__row" type="button" aria-expanded="false"><span class="icon" aria-hidden="true">folder</span><span class="navigation-list__label">agent-debate</span><span class="icon navigation-list__chevron" aria-hidden="true">chevron_right</span></button>${NL_SUB_AGENT}</li>`;
const NL_PROJECTS = `<section class="navigation-list__group"><div class="navigation-list__group-label">Projects</div><button class="navigation-list__group-action" type="button" aria-label="New project"><span class="icon" aria-hidden="true">add</span></button><div class="navigation-list__group-content"><ul class="navigation-list__list">${NL_FOLDER_OPEN}${NL_FOLDER_CLOSED}</ul></div></section>`;

const NL_ROW_INBOX = `<li class="navigation-list__item"><a class="navigation-list__row" href="#inbox"><n-avatar data-content-slot="avatar" size="24" fallback="NA" alt="nana"></n-avatar><span class="navigation-list__label">Inbox</span><span class="navigation-list__badge">3</span><n-tag data-content-slot="end-shortcut" class="navigation-list__shortcut" size="14" aria-hidden="true">⌘I</n-tag></a><n-button class="navigation-list__action" slots="icon-only" icon="more_horiz" aria-label="Inbox actions" surface="transparent" size="14"></n-button></li>`;
const NL_ROW_DRAFTS = `<li class="navigation-list__item"><a class="navigation-list__row" href="#drafts"><span class="icon" aria-hidden="true">draft</span><span class="navigation-list__label">Drafts</span><span class="navigation-list__badge">12</span></a><n-button class="navigation-list__action" data-hover-only slots="icon-only" icon="more_horiz" aria-label="Drafts actions" surface="transparent" size="14"></n-button></li>`;
const NL_ROW_ARCHIVE = `<li class="navigation-list__item"><a class="navigation-list__row" href="#archive"><span class="icon" aria-hidden="true">inventory_2</span><span class="navigation-list__label">Archive</span><span class="icon navigation-list__end-icon" aria-hidden="true">open_in_new</span></a></li>`;
const NL_MAIL = `<section class="navigation-list__group"><div class="navigation-list__group-label">Mail</div><div class="navigation-list__group-content"><ul class="navigation-list__list">${NL_ROW_INBOX}${NL_ROW_DRAFTS}${NL_ROW_ARCHIVE}</ul></div></section>`;

const NL_STATUS_ROWS = `<section class="navigation-list__group"><div class="navigation-list__group-label">Components</div><div class="navigation-list__group-content"><ul class="navigation-list__list"><li class="navigation-list__item"><a class="navigation-list__row" href="#button" data-status="complete"><span class="navigation-list__label">Button</span></a></li><li class="navigation-list__item"><a class="navigation-list__row" href="#pane" data-status="complete" aria-current="page"><span class="navigation-list__label">Pane</span></a></li><li class="navigation-list__item"><a class="navigation-list__row" href="#navigation-list" data-status="incomplete"><span class="navigation-list__label">Navigation List</span></a></li><li class="navigation-list__item"><a class="navigation-list__row" href="#sidebar" data-status="incomplete" aria-disabled="true"><span class="navigation-list__label">Sidebar</span></a></li></ul></div></section>`;

const NL_ACCOUNT = `<section class="navigation-list__group"><ul class="navigation-list__list"><li class="navigation-list__item"><button class="navigation-list__row" type="button"><n-avatar data-content-slot="avatar" size="24" fallback="NA" alt=""></n-avatar><span class="navigation-list__label">nana</span><span class="icon navigation-list__end-icon" aria-hidden="true">unfold_more</span></button></li><li class="navigation-list__item"><a class="navigation-list__row" href="#settings"><span class="icon" aria-hidden="true">tune</span><span class="navigation-list__label">Settings</span></a></li></ul></section>`;

// Static class markup (copyable Code) and the live element share the inner
// markup; only the root differs.
const NL_HTML_OPEN = `<nav class="navigation-list" aria-label="Workspace"`;
const NL_HTML_DEFAULT = `<div class="navigation-list-demo-frame">${NL_HTML_OPEN} data-slots="label start-icon meta badge action">${NL_ACTIONS}${NL_PROJECTS}</nav></div>`;
const NL_HTML_SLOTS = `<div class="navigation-list-demo-frame">${NL_HTML_OPEN} data-slots="label avatar end-shortcut badge action">${NL_MAIL}</nav></div>`;
const NL_HTML_STATUS = `<div class="navigation-list-demo-frame">${NL_HTML_OPEN} data-slots="label start-icon meta badge action">${NL_STATUS_ROWS}</nav></div>`;
// A footer's account rows are not a landmark: blank label renders a plain region beside the named list.
const NL_HTML_ACCOUNT = `<div class="navigation-list-demo-frame"><div class="navigation-list" data-slots="label avatar end-icon">${NL_ACCOUNT}</div></div>`;
const NL_HTML_BRAND = `<div class="navigation-list-demo-frame">${NL_HTML_OPEN} data-appearance="brand" data-slots="label start-icon meta badge action">${NL_ACTIONS}${NL_PROJECTS}</nav></div>`;
const NL_HTML_COLLAPSED = `<div class="navigation-list-demo-frame navigation-list-demo-frame--collapsed">${NL_HTML_OPEN} data-collapsed data-slots="label start-icon meta badge action">${NL_ACTIONS}${NL_PROJECTS}</nav></div>`;

const NL_WC_OPEN = `<div class="navigation-list-demo-frame"><n-navigation-list label="Workspace"`;
const NL_WC_DEFAULT = `${NL_WC_OPEN}>${NL_ACTIONS}${NL_PROJECTS}</n-navigation-list></div>`;
const NL_WC_SLOTS = `${NL_WC_OPEN} slots="label avatar end-shortcut badge action">${NL_MAIL}</n-navigation-list></div>`;
const NL_WC_STATUS = `${NL_WC_OPEN}>${NL_STATUS_ROWS}</n-navigation-list></div>`;
const NL_WC_ACCOUNT = `<div class="navigation-list-demo-frame"><n-navigation-list slots="label avatar end-icon">${NL_ACCOUNT}</n-navigation-list></div>`;
const NL_WC_NEUTRAL = `${NL_WC_OPEN} appearance="neutral">${NL_ACTIONS}${NL_PROJECTS}</n-navigation-list></div>`;
const NL_WC_BRAND = `${NL_WC_OPEN} appearance="brand">${NL_ACTIONS}${NL_PROJECTS}</n-navigation-list></div>`;
const NL_WC_COLLAPSED = `<div class="navigation-list-demo-frame navigation-list-demo-frame--collapsed"><n-navigation-list label="Workspace" collapsed>${NL_ACTIONS}${NL_PROJECTS}</n-navigation-list></div>`;

// Playground stage: every row part is authored so the slots switches show and
// hide them live; the inbox row carries the avatar, badge, shortcut and action.
const NL_PG = `<div class="navigation-list-demo-frame{{#collapsed}} navigation-list-demo-frame--collapsed{{/collapsed}}"><n-navigation-list label="{{label}}" slots="{{slots}}" appearance="{{appearance}}"{{#collapsed}} collapsed{{/collapsed}}>${NL_ACTIONS}${NL_PROJECTS}${NL_MAIL}</n-navigation-list></div>`;

export const navigationListRecipe = defineRecipe({
  name: "Navigation List",
  slug: "navigation-list",
  reconciliation: {
    signals: ["navigation-list", "nav-list", "sidebar-menu", "sidebar-navigation", "tree-navigation"],
  },
  tag: "n-navigation-list",
  description: "Grouped navigation rows for a Pane: links and disclosure folders with nested rows, a leaf completion bullet, and an icon rail.",
  version: "1.0.0",
  source: "src/components/navigation-list/navigation-list.recipe.ts",
  summary:
    "The rows and groups of a Sidebar, as their own host on the Row Surface. Groups carry a label and an action; rows are links or disclosure buttons that open nested rows; slots selects the row parts; collapsed turns the list into the icon rail. The list owns row geometry, ink, disclosure and completion state; the Pane or Sidebar around it owns the surface and the scroll.",
  previewCss: `
/* A list has no surface of its own; the demo frame stands in for the Pane's
   panel (its dim1 rung). */
.navigation-list-demo-frame {
  inline-size: var(--container-320);
  max-inline-size: var(--container-full);
  margin-inline: auto;
  padding-block: var(--spacing-8);
  border: var(--border-width-1) solid var(--border-a20);
  border-radius: var(--border-radius-16);
  background: var(--background-dim1);
}
.navigation-list-demo-frame--collapsed {
  inline-size: var(--container-48);
}
`,
  props: [
    { name: "label", type: "string", default: "", description: "Accessible name of the navigation landmark. With a name the list renders a nav element; blank renders a plain region, for a footer's account rows beside a named list." },
    { name: "slots", type: "string", default: "label start-icon meta badge action", description: "Visible row parts: label, start-icon, avatar, end-icon, end-shortcut, meta, badge, action. start-icon and avatar are exclusive, the later one wins. Parts left out hide without leaving the DOM; a hidden label becomes the row's aria-label. Disclosure chevrons and completion bullets stay system-owned. Blank keeps the authored rows as they are." },
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System row feedback; brand uses Brand ink and the Brand hover, pressed and selected planes on enabled rows. Omitted follows the Pane or Sidebar around the list; a value sets a boundary." },
    { name: "collapsed", type: "boolean", default: false, description: "The icon rail. Labels, chevrons, metadata, badges, shortcuts, actions, group labels and nested rows leave; each row keeps its leading glyph, centred, and its name as aria-label. A Pane sets it while its host collapses." },
  ],
  variants: {
    appearance: ["neutral", "brand"],
  },
  playgroundStage: {
    web: NL_PG,
  },
  defaults: {
    label: "Workspace",
    slots: "label start-icon meta badge action",
    appearance: "neutral",
    collapsed: false,
  },
  contentSlots: NAVIGATION_LIST_SLOTS,
  slots: [
    { name: "default", description: "Groups (section.navigation-list__group with a group label, a group action and group content) holding ul.navigation-list__list rows; a bare list is accepted too.", className: "navigation-list", element: "nav" },
  ],
  tokens: {},
  states: ["hover", "active", "focus-visible", "current", "disabled", "collapsed"],
  capabilities: {
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
    interaction: {
      focus: ["focus-visible"],
      runtime: "Click toggles a disclosure row or group label (aria-expanded, data-open, the nested list's hidden state, the folder and chevron glyphs) and emits navigation-list-toggle; disabled rows swallow the press. The list watches its authored rows: slots hides parts, a hidden label becomes aria-label, data-status rows get the leaf completion bullet, and a row with an always-shown action gets its own cell.",
    },
  },
  accessibility: {
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "row.Enter": "Follows the link or toggles the disclosure.",
      "row.Space": "Toggles a disclosure button.",
    },
    ariaRequirements: [
      "Rows are native links or buttons; a disclosure row is a button with aria-expanded and, once synced, aria-controls naming its nested list. A button row that carries aria-haspopup is the trigger of a menu or a popover: its owner keeps its aria-expanded and the list never treats it as a disclosure row.",
      "The current row carries aria-current=\"page\", or aria-current=\"location\" for a link to a part of the page; aria-current is the only current-row state. A parent is current only when it is itself the destination.",
      "A hidden label (slots without label, or collapsed) is copied into the row's aria-label, so the icon rail keeps every name.",
      "Completion bullets are aria-hidden glyphs followed by a visually hidden 'Complete: ' or 'Incomplete: ' label.",
      "With a label the root is a nav landmark; group labels are plain text or native buttons.",
    ],
  },
  semantics: {
    root: { element: "nav", class: "navigation-list", purpose: "Grouped navigation rows." },
  },
  constraints: [
    "Rows are authored links or buttons with the navigation-list__row class; the list never creates rows from data.",
    "Row parts inside a row are existing hosts: .icon, n-avatar, n-tag, n-button. The list positions them and never restyles their anatomy.",
    "The list paints no surface and does not scroll: the Pane body around it does.",
    "Row text keeps its resting weight in every state; only the foreground changes.",
  ],
  events: [
    { name: "navigation-list-toggle", detail: "{ expanded: boolean; id: string }", description: "Fires when a disclosure row or group label toggles; id is the nested list's id." },
  ],
  examples: [
    { id: "default", title: "Groups, folders and threads", group: "Anatomy", props: {}, html: NL_HTML_DEFAULT, webComponentHtml: NL_WC_DEFAULT },
    { id: "slots", title: "Avatar, badge, shortcut, action", group: "Slots", props: { slots: "label avatar end-shortcut badge action" }, html: NL_HTML_SLOTS, webComponentHtml: NL_WC_SLOTS },
    { id: "status", title: "Completion bullets, current and disabled rows", group: "Rows", props: {}, html: NL_HTML_STATUS, webComponentHtml: NL_WC_STATUS },
    { id: "account", title: "Account rows for a Pane footer", group: "Rows", props: { slots: "label avatar end-icon" }, html: NL_HTML_ACCOUNT, webComponentHtml: NL_WC_ACCOUNT },
    { id: "appearance-neutral", title: "neutral", group: "Appearance", props: { appearance: "neutral" }, html: NL_HTML_DEFAULT, webComponentHtml: NL_WC_NEUTRAL },
    { id: "appearance-brand", title: "brand", group: "Appearance", props: { appearance: "brand" }, html: NL_HTML_BRAND, webComponentHtml: NL_WC_BRAND },
    { id: "collapsed", title: "collapsed", group: "State", props: { collapsed: "true" }, html: NL_HTML_COLLAPSED, webComponentHtml: NL_WC_COLLAPSED },
  ],
});

let navigationListIdCounter = 0;

// The authored-row observer watches childList changes, so rewriting an
// unchanged text node would wake it again every frame. Write only on change.
function setTextIfChanged(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

const DISABLED = ":disabled, [disabled], [data-disabled], [aria-disabled='true']";
const ROW = ".navigation-list__row, .navigation-list__sub-row";
// A row that opens a popup (aria-haspopup: the trigger of a Dropdown Menu or a
// Popover) also carries aria-expanded. Its popup's owner toggles it; it is
// never a disclosure row.
const DISCLOSURE = "button.navigation-list__row[aria-expanded]:not([aria-haspopup]), button.navigation-list__sub-row[aria-expanded]:not([aria-haspopup]), button.navigation-list__group-label[aria-expanded]:not([aria-haspopup])";

export class NNavigationList extends NanaosElement {
  static readonly tag = "n-navigation-list";

  @property() label = "";
  @property({ reflect: true }) slots?: string;
  @property({ reflect: true }) appearance?: "neutral" | "brand";
  @property({ type: Boolean, reflect: true }) collapsed = false;

  private instanceId = `n-navigation-list-${++navigationListIdCounter}`;
  private panelIdCounter = 0;
  private observer: MutationObserver | null = null;
  private syncFrame: number | null = null;
  private disclosureState = new Map<string, boolean>();
  private contentSlotVisibility = createContentSlotVisibility();
  private inferredNames = new Map<HTMLElement, string>();
  private actionLayoutItems = new Set<HTMLElement>();
  private hasLoaded = false;
  private wired = false;

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.hasLoaded = true;
    this.wire();
  }

  // A list moves between hosts (a Sidebar hands its Pane to a Drawer): a
  // reconnected instance re-wires what disconnectedCallback released.
  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasLoaded) this.wire();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.wired = false;
    this.host.removeEventListener("click", this.handleClick);
    this.observer?.disconnect();
    this.observer = null;
    this.cancelSync();
  }

  private wire(): void {
    if (this.wired) return;
    this.wired = true;
    this.host.addEventListener("click", this.handleClick);
    const Observer = this.host.ownerDocument.defaultView?.MutationObserver;
    if (Observer) {
      // A nested list's own DOM churn is that instance's to sync.
      this.observer = new Observer((records) => {
        if (records.some((record) => record.target.nodeType !== 1 || this.ownsNode(record.target as Element))) this.queueSync();
      });
      this.observer.observe(this.host, { childList: true, subtree: true });
    }
    this.queueSync();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has("slots") || changed.has("collapsed")) this.queueSync();
  }

  private ownsNode(node: Element | null): boolean {
    return Boolean(node && this.host.contains(node) && node.closest<HTMLElement>("n-navigation-list") === this.host);
  }

  private queueSync(): void {
    if (this.syncFrame !== null) return;
    const win = this.host.ownerDocument.defaultView;
    this.syncFrame = (win?.requestAnimationFrame(() => {
      this.syncFrame = null;
      this.sync();
    }) ?? null) as number | null;
  }

  private cancelSync(): void {
    if (this.syncFrame === null) return;
    this.host.ownerDocument.defaultView?.cancelAnimationFrame(this.syncFrame);
    this.syncFrame = null;
  }

  private sync(): void {
    this.syncDisclosures();
    this.syncStatusIcons();
    this.syncContentSlots();
  }

  private handleClick = (event: MouseEvent): void => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target) return;
    const row = target.closest<HTMLElement>(`${ROW}, .navigation-list__group-label`);
    if (row && this.ownsNode(row) && row.matches(DISABLED)) {
      event.preventDefault();
      return;
    }
    const disclosure = target.closest<HTMLButtonElement>(DISCLOSURE);
    if (disclosure && this.ownsNode(disclosure)) {
      event.preventDefault();
      this.toggleDisclosure(disclosure);
    }
  };

  // Disclosures: a button row or group label with aria-expanded. Its panel is
  // the nested list or group content beside it, or the element aria-controls
  // names; a panel with no id gets one so aria-controls can name it.
  private disclosureButtons(): HTMLButtonElement[] {
    return [...this.host.querySelectorAll<HTMLButtonElement>(DISCLOSURE)].filter((button) => this.ownsNode(button));
  }

  private disclosurePanel(button: HTMLButtonElement): HTMLElement | null {
    const controls = button.getAttribute("aria-controls");
    if (controls) {
      const named = this.host.querySelector<HTMLElement>(`#${CSS.escape(controls)}`);
      if (named && this.ownsNode(named)) return named;
    }
    const panel = button.parentElement?.querySelector<HTMLElement>(":scope > .navigation-list__sub, :scope > .navigation-list__group-content") ?? null;
    if (!panel) return null;
    if (!panel.id) panel.id = `${this.instanceId}-panel-${++this.panelIdCounter}`;
    if (controls !== panel.id) button.setAttribute("aria-controls", panel.id);
    return panel;
  }

  private disclosureKey(button: HTMLButtonElement): string {
    return button.getAttribute("data-disclosure-id") || button.getAttribute("aria-controls") || "";
  }

  private syncDisclosureButton(button: HTMLButtonElement, expanded: boolean): void {
    button.setAttribute("aria-expanded", String(expanded));
    button.toggleAttribute("data-open", expanded);
    const panel = this.disclosurePanel(button);
    if (panel) panel.hidden = !expanded;
    if (!button.matches(ROW)) return;

    let icon = button.querySelector<HTMLElement>(":scope > .icon:not(.navigation-list__chevron):not(.navigation-list__status-icon)");
    if (!icon) {
      icon = this.host.ownerDocument.createElement("span");
      icon.className = "icon";
      icon.setAttribute("aria-hidden", "true");
      button.insertBefore(icon, button.querySelector(":scope > .navigation-list__label") ?? button.firstChild);
    }
    const glyph = icon.textContent?.trim();
    if (!glyph || glyph === "folder" || glyph === "folder_open") setTextIfChanged(icon, expanded ? "folder_open" : "folder");

    let chevron = button.querySelector<HTMLElement>(":scope > .navigation-list__chevron");
    if (!chevron) {
      chevron = this.host.ownerDocument.createElement("span");
      chevron.className = "icon navigation-list__chevron";
      chevron.setAttribute("aria-hidden", "true");
      (button.querySelector(":scope > .navigation-list__label") ?? button).after(chevron);
    }
    setTextIfChanged(chevron, expanded ? "keyboard_arrow_down" : "chevron_right");
  }

  private syncDisclosures(): void {
    for (const button of this.disclosureButtons()) {
      const key = this.disclosureKey(button);
      const expanded = key && this.disclosureState.has(key)
        ? this.disclosureState.get(key) === true
        : button.getAttribute("aria-expanded") === "true";
      this.syncDisclosureButton(button, expanded);
    }
  }

  private toggleDisclosure(button: HTMLButtonElement): void {
    const expanded = button.getAttribute("aria-expanded") !== "true";
    this.syncDisclosureButton(button, expanded);
    const key = this.disclosureKey(button);
    if (key) this.disclosureState.set(key, expanded);
    this.emit("navigation-list-toggle", { expanded, id: button.getAttribute("aria-controls") ?? "" });
  }

  // The completion bullet marks LEAF rows only: a disclosure row, or a row
  // whose item nests a sub-list, is a parent and never gets one.
  private normalizeStatus(status: string | null): NavigationListStatus {
    return status === "complete" ? "complete" : "incomplete";
  }

  private isLeafRow(row: HTMLElement): boolean {
    if (row.hasAttribute("aria-expanded")) return false;
    return !row.parentElement?.querySelector(":scope > .navigation-list__sub");
  }

  private syncStatusIcons(): void {
    this.host.querySelectorAll<HTMLElement>(".navigation-list__row[data-status], .navigation-list__sub-row[data-status]").forEach((row) => {
      if (!this.ownsNode(row)) return;
      if (!this.isLeafRow(row)) {
        row.querySelector(":scope > .navigation-list__status-icon")?.remove();
        row.querySelector(":scope > .navigation-list__status-label")?.remove();
        return;
      }
      const status = this.normalizeStatus(row.getAttribute("data-status"));
      let icon = row.querySelector<HTMLElement>(":scope > .navigation-list__status-icon");
      if (!icon) {
        icon = this.host.ownerDocument.createElement("span");
        row.insertBefore(icon, row.querySelector(":scope > .navigation-list__label") ?? row.firstChild);
      }
      icon.classList.add("icon", "navigation-list__status-icon");
      icon.dataset.status = status;
      icon.setAttribute("aria-hidden", "true");
      setTextIfChanged(icon, "circle");
      let label = row.querySelector<HTMLElement>(":scope > .navigation-list__status-label");
      if (!label) {
        label = this.host.ownerDocument.createElement("span");
        icon.after(label);
      }
      label.className = "navigation-list__status-label";
      setTextIfChanged(label, status === "complete" ? "Complete: " : "Incomplete: ");
    });
  }

  // slots: hide the parts left out, name a row whose label hides, and give an
  // always-shown sibling action its own cell.
  private syncContentSlots(): void {
    const slots = resolveContentSlots(this.slots, NAVIGATION_LIST_SLOTS);
    const collapsed = this.collapsed;
    const candidates: ContentSlotElement[] = [];
    const itemActions = new Map<HTMLElement, HTMLElement[]>();
    this.host.querySelectorAll<HTMLElement>(ROW).forEach((row) => {
      if (!this.ownsNode(row)) return;
      const children = Array.from(row.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
      const label = children.find((child) => child.matches(".navigation-list__label, [data-content-slot='label'], span:not([class])"));
      label?.toggleAttribute("data-content-slot-label-hidden", Boolean(slots && !slots.includes("label")));
      const hideLabel = Boolean(slots && !slots.includes("label")) || collapsed;
      const generated = this.inferredNames.get(row);
      const currentName = row.getAttribute("aria-label");
      if (generated && currentName !== generated) this.inferredNames.delete(row);
      if (hideLabel && label && (!currentName || currentName === generated)) {
        const status = children.find((child) => child.matches(".navigation-list__status-label"))?.textContent ?? "";
        const name = `${status}${label.textContent ?? ""}`.trim();
        if (name) {
          row.setAttribute("aria-label", name);
          this.inferredNames.set(row, name);
        }
      } else if (!hideLabel && generated && currentName === generated) {
        row.removeAttribute("aria-label");
        this.inferredNames.delete(row);
      }
      for (const child of children) {
        if (child === label || child.matches(".navigation-list__chevron, .navigation-list__status-icon, .navigation-list__status-label")) continue;
        let slot = child.getAttribute("data-content-slot") ?? "";
        if (!slot && child.matches("n-avatar, .avatar")) slot = "avatar";
        if (!slot && child.matches(".navigation-list__meta")) slot = "meta";
        if (!slot && child.matches(".navigation-list__badge")) slot = "badge";
        if (!slot && child.matches(".navigation-list__end-icon")) slot = "end-icon";
        if (!slot && child.matches(".navigation-list__shortcut")) slot = "end-shortcut";
        if (!slot && child.matches(".icon, n-icon") && !row.matches(DISCLOSURE)) slot = "start-icon";
        if ((NAVIGATION_LIST_SLOTS.values as readonly string[]).includes(slot) && slot !== "label") candidates.push({ element: child, slot });
      }
      const item = row.parentElement;
      if (item?.matches(".navigation-list__item, .navigation-list__sub-item")) {
        const actions: HTMLElement[] = [];
        for (const element of item.children) {
          if (element instanceof HTMLElement && element.matches(".navigation-list__action, [data-content-slot='action']")) {
            candidates.push({ element, slot: "action" });
            actions.push(element);
          }
        }
        itemActions.set(item, actions);
      }
    });
    this.contentSlotVisibility.update(candidates, slots && collapsed ? slots.filter((slot) => slot !== "action") : slots);
    const inlineActionItems = new Set<HTMLElement>();
    for (const [item, actions] of itemActions) {
      const inline = slots !== null && !collapsed && actions.some((action) => !action.matches("[data-hover-only], [hidden], [data-content-slot-hidden]"));
      item.toggleAttribute("data-content-slot-action-layout", inline);
      if (inline) inlineActionItems.add(item);
    }
    for (const item of this.actionLayoutItems) {
      if (!inlineActionItems.has(item)) item.removeAttribute("data-content-slot-action-layout");
    }
    this.actionLayoutItems = inlineActionItems;
  }

  render() {
    const slots = resolveContentSlots(this.slots, NAVIGATION_LIST_SLOTS)?.join(" ");
    const appearance = this.appearance === "brand" ? "brand" : this.appearance === "neutral" ? "neutral" : undefined;
    const collapsed = this.collapsed ? "" : undefined;
    return this.label
      ? html`<nav class="navigation-list" aria-label=${this.label} data-slots=${ifDefined(slots)} data-appearance=${ifDefined(appearance)} data-collapsed=${ifDefined(collapsed)}>${this.slotted()}</nav>`
      : html`<div class="navigation-list" data-slots=${ifDefined(slots)} data-appearance=${ifDefined(appearance)} data-collapsed=${ifDefined(collapsed)}>${this.slotted()}</div>`;
  }
}
