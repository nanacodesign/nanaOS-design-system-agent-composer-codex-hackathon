// =============================================================================
// The Pane's Playground, shared by the Pane page and by the hosts that hold a
// Pane (Drawer, Sidebar): the Configuration sections as control descriptors in
// the pattern control schema, and the stage template their state renders.
//
// The Configuration reads top down the way the Pane is built: Pane Props
// (appearance, then the three regions header, body and footer), then one
// section per region. A region that is off disables its section and leaves
// its markup out of the code, so a reader copies exactly the Pane they see.
// A host page shows its own props first, a Divider, then these sections.
//
// The Pane recipe's examples mirror these fragments as literal strings: the
// recipe build reads a recipe without executing it, so the two cannot share a
// module. Keep them the same vocabulary.
// =============================================================================

export const PANE_REGIONS = ["header", "body", "footer"];
export const PANE_HEADER_REGIONS = ["heading", "heading-actions", "actions", "pane-trigger", "close", "description", "tabs", "pinned"];
export const PANE_HEADER_DEFAULTS = ["heading", "heading-actions", "actions", "pane-trigger"];
export const PANE_FOOTER_ROW_SLOTS = ["avatar", "start-icon", "label", "end-icon", "action"];
export const PANE_FOOTER_ROW_DEFAULTS = ["avatar", "label", "end-icon"];

const APPEARANCE_NOTE = "• neutral: System feedback on the rows inside.\n• brand: Brand ink and planes on the Navigation List rows; the Pane's chrome stays System.";
const REGIONS_NOTE = [
  "The Pane's three regions. A region off disables its section below and leaves its markup out of the code.",
  "• header: the pinned head (the head row, a description, Tabs, pinned rows).",
  "• body: the one region that scrolls.",
  "• footer: the pinned footer below the body.",
].join("\n");
const HEADER_NOTE = [
  "The header's regions, each a slots value:",
  "• heading: the title (Projects; the Button a configuration Pane edits).",
  "• heading-actions: the link action beside the heading (Open in catalog).",
  "• actions: the panel-wide action at the end of the row (Search).",
  "• pane-trigger: the Pane Trigger, the panel's own toggle; a Sidebar places it.",
  "• close: a close Button at the very end of the row; a Drawer places its own while show-close is on.",
  "• description: a lede under the head row.",
  "• tabs: Tabs that switch the body between its panels.",
  "• pinned: pinned rows under the head row (New chat, Starred).",
].join("\n");
const KIND_NOTE = [
  "• navigation: the body holds Navigation List rows; the head row leads on their 16px content line.",
  "• configuration: the body holds a Configuration of Fields; the heading is a one-line title on the 24px line.",
].join("\n");
const LEVELS_NOTE = "• 1: flat rows.\n• 2: group rows that disclose their sub rows.";
const FOOTER_NOTE = [
  "The footer is one Navigation List row; choose its slots.",
  "• avatar: the user's Avatar.",
  "• start-icon: the product mark in place of the Avatar; the two are exclusive and start-icon wins.",
  "• label: the name.",
  "• end-icon: a trailing glyph (unfold_more).",
  "• action: a trailing action Button (more_horiz).",
].join("\n");

const option = (value) => ({ value, label: value });

/**
 * The Pane's Configuration as control descriptors (pattern control schema).
 *
 * props: the Pane-wide props to offer, in the leading "Pane Props" section;
 *   a host that owns them passes []. collapsed and triggerOnly are never offered:
 *   the host (a Sidebar) sets them.
 * exclude: header regions the host places itself (a Sidebar places
 *   pane-trigger, a Drawer places close), so they are not offered.
 * section: maps a region section's title; a host page prefixes it ("Pane Header").
 *   The Pane Props section keeps its name on every page.
 * dividerBefore: the first section opens with a Divider, after the host's props.
 * internal: every control is omitted from the page's API Reference; a host
 *   page passes true, since these are the Pane's props, not the host's.
 *
 * A region section carries sectionNote (its legend's note) and enabledWhen
 * (disabled while its region is off); a control with hideLabel shows its
 * options directly under the section title.
 */
export function panePlaygroundControls({
  props = ["appearance"],
  exclude = [],
  section = (title) => title,
  dividerBefore = false,
  internal = false,
} = {}) {
  const headerOptions = PANE_HEADER_REGIONS.filter((value) => !exclude.includes(value));
  const example = { internal: true };
  const api = internal ? { internal: true } : {};
  const controls = [];
  if (props.includes("appearance")) {
    controls.push({ name: "appearance", label: "appearance", type: "radio", default: "neutral", options: ["neutral", "brand"].map(option), group: "Pane Props", infoNote: APPEARANCE_NOTE, ...api });
  }
  controls.push(
    { name: "regions", label: "regions", type: "checkbox", default: [...PANE_REGIONS], options: PANE_REGIONS.map(option), group: "Pane Props", infoNote: REGIONS_NOTE, ...example },
    { name: "slots", label: "slots", hideLabel: true, type: "checkbox", separator: " ", default: PANE_HEADER_DEFAULTS.filter((value) => headerOptions.includes(value)), options: headerOptions.map(option), group: section("Header"), sectionNote: HEADER_NOTE, enabledWhen: "regions:header", ...api },
    { name: "kind", label: "kind", type: "radio", default: "navigation", options: ["navigation", "configuration"].map(option), group: section("Body"), infoNote: KIND_NOTE, enabledWhen: "regions:body", ...api },
    { name: "levels", label: "levels", type: "radio", default: "1", options: ["1", "2"].map(option), visibleWhen: "kind:navigation", group: section("Body"), infoNote: LEVELS_NOTE, enabledWhen: "regions:body", ...example },
    { name: "footerSlots", label: "Navigation List slots", hideLabel: true, type: "checkbox", separator: " ", default: [...PANE_FOOTER_ROW_DEFAULTS], options: PANE_FOOTER_ROW_SLOTS.map(option), group: section("Footer"), sectionNote: FOOTER_NOTE, enabledWhen: "regions:footer", ...example },
  );
  if (dividerBefore && controls.length) controls[0].dividerBefore = true;
  return controls;
}

// -----------------------------------------------------------------------------
// Stage fragments. Every part is an existing nanaOS host; the Pane owns only
// its regions. Rows are Navigation List rows, whose row box carries the gutter.
// -----------------------------------------------------------------------------
const ROW = `<li class="navigation-list__item"><a class="navigation-list__row" href="#`;
const ROW_END = `</span></a></li>`;
const folderRow = (id, label, current = false) => `${ROW}${id}"${current ? ' aria-current="page"' : ""}><span class="icon" aria-hidden="true">folder</span><span class="navigation-list__label">${label}${ROW_END}`;
const historyRow = (id, label) => `${ROW}${id}"><span class="icon" aria-hidden="true">history</span><span class="navigation-list__label">${label}${ROW_END}`;
const iconRow = (id, icon, label) => `${ROW}${id}"><span class="icon" aria-hidden="true">${icon}</span><span class="navigation-list__label">${label}${ROW_END}`;
const subRow = (id, label, meta, current = false) => `<li class="navigation-list__sub-item"><a class="navigation-list__sub-row" href="#${id}"${current ? ' aria-current="page"' : ""}><span class="navigation-list__label">${label}</span>${meta ? `<span class="navigation-list__meta">${meta}</span>` : ""}</a></li>`;

const HEADING = {
  navigation: `<h2 slot="heading">Projects</h2>`,
  configuration: `<h2 slot="heading">Button</h2>`,
};
const HEADING_ACTIONS = `<n-button slot="heading-actions" slots="icon-only" icon="open_in_new" surface="transparent" size="14" aria-label="Open in catalog"></n-button>`;
const ACTIONS = `<n-button slot="actions" slots="icon-only" icon="search" surface="transparent" size="14" aria-label="Search"></n-button>`;
const DESCRIPTION = {
  navigation: `<p slot="description">Design workspace</p>`,
  configuration: `<p slot="description">Choose how the Button reads, then copy its code.</p>`,
};
const TABS = {
  navigation: `<n-tabs slot="tabs" size="14" items="Projects,Recent" value="main,second" active="main" label="Pane tabs"></n-tabs>`,
  configuration: `<n-tabs slot="tabs" size="14" items="Tune,Notes" value="main,second" active="main" label="Pane tabs"></n-tabs>`,
};
const PINNED = `<n-navigation-list slot="pinned" label="Actions"><ul class="navigation-list__list">${iconRow("new", "edit_square", "New chat")}${iconRow("starred", "star", "Starred")}</ul></n-navigation-list>`;

const PROJECTS_FLAT = [
  ["nanaos", "nanaOS", true], ["site", "nanacodesign.com"], ["experiments", "UI Experiments"], ["adr", "Design System ADR"],
  ["rulebook", "Rulebook"], ["infographic", "Infographic recipe"], ["portal", "Portal"], ["archive", "Archive"],
  ["brand", "Brand engine"], ["catalog", "Catalog"], ["scene", "Scene"], ["notes", "Notes"],
].map(([id, label, current]) => folderRow(id, label, current)).join("");
const PROJECTS_NESTED = `<li class="navigation-list__item"><button class="navigation-list__row" type="button" aria-expanded="true"><span class="icon" aria-hidden="true">folder_open</span><span class="navigation-list__label">design-system</span><span class="icon navigation-list__chevron" aria-hidden="true">keyboard_arrow_down</span></button><ul class="navigation-list__sub">${subRow("filter", "Filter pattern redesign", "1w", true)}${subRow("table", "Table preview corner fix", "1w")}${subRow("select", "Select click blocker", "2w")}${subRow("more", "Show more", "")}</ul></li><li class="navigation-list__item"><button class="navigation-list__row" type="button" aria-expanded="false"><span class="icon" aria-hidden="true">folder</span><span class="navigation-list__label">agent-debate</span><span class="icon navigation-list__chevron" aria-hidden="true">chevron_right</span></button><ul class="navigation-list__sub" hidden>${subRow("round-3", "Round 3 transcript", "3w")}</ul></li>`;
const NAV_FLAT = `<n-navigation-list label="Projects"><section class="navigation-list__group"><ul class="navigation-list__list">${PROJECTS_FLAT}</ul></section></n-navigation-list>`;
const NAV_NESTED = `<n-navigation-list label="Projects"><section class="navigation-list__group"><div class="navigation-list__group-label">Projects</div><button class="navigation-list__group-action" type="button" aria-label="New project"><span class="icon" aria-hidden="true">add</span></button><div class="navigation-list__group-content"><ul class="navigation-list__list">${PROJECTS_NESTED}</ul></div></section></n-navigation-list>`;
const RECENT = `<n-navigation-list label="Recent"><section class="navigation-list__group"><ul class="navigation-list__list">${historyRow("recent-1", "Pane anatomy")}${historyRow("recent-2", "Scroll axis")}${historyRow("recent-3", "Title rungs")}</ul></section></n-navigation-list>`;
const CONFIGURATION = `<n-configuration label="Button configuration"><n-field label="Label" size="14"><n-input size="14" label="" show-label="false" value="Save changes"></n-input></n-field><n-field label="Size" size="14"><n-select size="14" label="" items="14:14|16:16|18:18" value="16"></n-select></n-field><n-field class="configuration__field" size="14" label="Disabled" orientation="horizontal"><span slot="label" class="configuration__label">Disabled</span><n-switch size="14" label></n-switch></n-field></n-configuration>`;
const NOTES = `<div class="typography-composition" data-gap="14" data-composition-id="g14/title:16/body:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Outcome</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Filled surface at size 16 keeps the label readable on both themes.</span></div>`;

// The footer row's parts follow the footerSlots choice; start-icon and avatar
// are exclusive in Navigation List (the last listed wins), so the row shows
// the mark when both are chosen, as the list would.
const FOOTER = `<n-navigation-list slot="footer" slots="{{footerSlots}}"><ul class="navigation-list__list"><li class="navigation-list__item"><button class="navigation-list__row" type="button">{{#footerSlotsStartIcon}}<span class="icon" aria-hidden="true">deployed_code</span>{{/footerSlotsStartIcon}}{{^footerSlotsStartIcon}}{{#footerSlotsAvatar}}<n-avatar data-content-slot="avatar" size="24" fallback="NA" alt=""></n-avatar>{{/footerSlotsAvatar}}{{/footerSlotsStartIcon}}{{#footerSlotsLabel}}<span class="navigation-list__label">nana</span>{{/footerSlotsLabel}}{{#footerSlotsEndIcon}}<span class="icon navigation-list__end-icon" aria-hidden="true">unfold_more</span>{{/footerSlotsEndIcon}}</button>{{#footerSlotsAction}}<n-button class="navigation-list__action" slots="icon-only" icon="more_horiz" surface="transparent" size="14" aria-label="Account actions"></n-button>{{/footerSlotsAction}}</li></ul></n-navigation-list>`;

const byKind = (navigation, configuration) => `{{#kindConfiguration}}${configuration}{{/kindConfiguration}}{{^kindConfiguration}}${navigation}{{/kindConfiguration}}`;

// The slots attribute lists the header's regions while the header is on and
// footer while the footer is on; `always` names a region the host lists on
// every Pane (a Sidebar's pane-trigger). With nothing to list it is omitted.
function slotsAttribute(always = "") {
  const fixed = always.trim();
  if (fixed) {
    return ` slots="${fixed}{{#regionsHeader}}{{#slots}} {{slots}}{{/slots}}{{/regionsHeader}}{{#regionsFooter}} footer{{/regionsFooter}}"`;
  }
  return `{{#regionsHeader}} slots="{{slots}}{{#regionsFooter}}{{#slots}} {{/slots}}footer{{/regionsFooter}}"{{/regionsHeader}}{{^regionsHeader}}{{#regionsFooter}} slots="footer"{{/regionsFooter}}{{/regionsHeader}}`;
}

/**
 * The stage: one n-pane whose regions follow the regions and slots choices,
 * so the copied code holds exactly the regions the reader chose.
 *
 * trigger: the pane-trigger region's content on this page (the Pane page's
 *   Pane Trigger); blank for a host that places its own.
 * close: the close region's content on this page (the Pane page's close
 *   Button); blank for a host that places its own.
 * attributes: further attributes on the host tag (appearance).
 * always: a region the host lists on every Pane (a Sidebar's pane-trigger).
 */
export function panePlaygroundStage({ trigger = "", close = "", attributes = "", always = "" } = {}) {
  const head = [
    `{{#slotsHeading}}${byKind(HEADING.navigation, HEADING.configuration)}{{/slotsHeading}}`,
    `{{#slotsHeadingActions}}${HEADING_ACTIONS}{{/slotsHeadingActions}}`,
    `{{#slotsActions}}${ACTIONS}{{/slotsActions}}`,
    trigger ? `{{#slotsPaneTrigger}}${trigger}{{/slotsPaneTrigger}}` : "",
    close ? `{{#slotsClose}}${close}{{/slotsClose}}` : "",
    `{{#slotsDescription}}${byKind(DESCRIPTION.navigation, DESCRIPTION.configuration)}{{/slotsDescription}}`,
    `{{#slotsTabs}}${byKind(TABS.navigation, TABS.configuration)}{{/slotsTabs}}`,
    `{{#slotsPinned}}${PINNED}{{/slotsPinned}}`,
  ].join("");
  const body = `{{#slotsTabs}}<div data-pane-tab="main">{{/slotsTabs}}${byKind(`{{#levels2}}${NAV_NESTED}{{/levels2}}{{^levels2}}${NAV_FLAT}{{/levels2}}`, CONFIGURATION)}{{#slotsTabs}}</div><div data-pane-tab="second">${byKind(RECENT, NOTES)}</div>{{/slotsTabs}}`;
  return [
    `<n-pane kind="{{kind}}"${slotsAttribute(always)}${attributes}>`,
    `{{#regionsHeader}}${head}{{/regionsHeader}}`,
    `{{#regionsBody}}${body}{{/regionsBody}}`,
    `{{#regionsFooter}}${FOOTER}{{/regionsFooter}}`,
    `</n-pane>`,
  ].join("");
}
