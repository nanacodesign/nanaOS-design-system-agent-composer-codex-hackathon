import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";
import { MENU_CONTENT_SLOTS, menuContentOptions, menuItemContent, type MenuContentOption, type MenuShortcutSurface, type ResolvedMenuContentOption } from "../axes/menu-content";
import { installScrollEdge, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";
import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_DEFAULT, CONTAINER_STYLE_TRANSPARENT_PROP, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";
import {
  createAnchoredOverlayController,
  type AnchoredOverlayController,
} from "../../capabilities/overlay/anchored-overlay";
import {
  type AnchorPlacement,
  type OverlayPositionStyle,
} from "../../capabilities/overlay/positioning";
import { anchorRectFrom, createFocusReturn, createTextPointer, createVirtualAnchor, type OverlayAnchorRect } from "../../capabilities/overlay/rect-anchor";

let dropdownMenuIdCounter = 0;

export type DropdownMenuSide = "top" | "right" | "bottom" | "left";
/** content: the popup is as wide as its options. A number: it keeps that --container-* width whatever its options. */
export type DropdownMenuWidth = "content" | "190" | "220" | "324";

/** 1: the options in a list. 5: in a grid of five equal tracks, each option its swatch or start icon alone, named by its label (a notes app's colour panel). */
export type DropdownMenuColumns = "1" | "5";

/** popover: the options open in a popup. inline: they stand in place, with no trigger and no popup, driven by the field that has focus when the list is open. */
export type DropdownMenuLayout = "popover" | "inline";

/** filled: each option's shortcut is a filled Tag chip. transparent: plain text at the row's end, with no chip. */
export type DropdownMenuShortcutSurface = MenuShortcutSurface;

/** press: a press or the keys open the menu. hover: the pointer resting on the trigger opens it too. */
export type DropdownMenuOpenOn = "press" | "hover";

const dropdownMenuSides = ["top", "right", "bottom", "left"] as const;
// open-on hover: how long the pointer rests on the trigger before the menu
// opens, so a pointer that only passes along a rail opens nothing, and how
// long the menu waits after the pointer leaves the trigger and the menu, so
// it can cross the gap between them (Hover Card's close delay).
const HOVER_OPEN_DELAY = 300;
const HOVER_CLOSE_DELAY = 300;
// The menus whose options a field drives (anchorRect or layout inline), in
// the order they began to take its keys: of the menus one field drives, the
// last one answers its keys and names its option, as a submenu opened from
// an inline list does.
const drivenMenus: NDropdownMenu[] = [];

// =============================================================================
// Showcase fragments. The build reads these top-level const string literals
// statically. Every part is an existing host: the Table owns its actions cell.
// =============================================================================
const DM_ROW_OPTIONS = `[{"value":"edit","label":"Edit"},{"value":"duplicate","label":"Duplicate"},{"value":"delete","label":"Delete","destructive":true}]`;
const DM_ROW_MENU_OPEN = `<td class="data-table__actions"><n-dropdown-menu icon="more_horiz" options='${DM_ROW_OPTIONS}' label="Actions for `;
const DM_ROW_MENU_CLOSE = `"></n-dropdown-menu></td>`;
const DM_ICON_TABLE = `<n-table size="14"><table class="data-table" aria-label="Articles"><colgroup><col data-column="title"><col data-column="status" data-width="content"><col data-column="actions" data-width="content"></colgroup><thead><tr><th scope="col">Title</th><th scope="col">Status</th><th class="data-table__actions" scope="col" aria-label="Actions"></th></tr></thead><tbody><tr><th scope="row">Color tokens, start to finish</th><td>Published</td>${DM_ROW_MENU_OPEN}Color tokens, start to finish${DM_ROW_MENU_CLOSE}</tr><tr><th scope="row">Density without clutter</th><td>Draft</td>${DM_ROW_MENU_OPEN}Density without clutter${DM_ROW_MENU_CLOSE}</tr><tr><th scope="row">Motion that explains</th><td>Review</td>${DM_ROW_MENU_OPEN}Motion that explains${DM_ROW_MENU_CLOSE}</tr></tbody></table></n-table>`;

// anchorRect: the catalog page plays the editor (page-scripts.mjs). The menu
// stands beside the text and anchors to the rectangle the page gives it.
const DM_CARET_OPTIONS = `[{"value":"heading-2","label":"Heading 2","startIcon":"format_h2"},{"value":"bulleted-list","label":"Bulleted list","startIcon":"format_list_bulleted"},{"value":"quote","label":"Quote","startIcon":"format_quote"}]`;
const DM_CARET = `<div class="dropdown-menu-demo-editor" data-dropdown-menu-demo="caret"><n-prompt-input label="Article body" placeholder="Type / to choose a block"></n-prompt-input><n-dropdown-menu label="Blocks" slots="label start-icon" anchor-rect='{"x":0,"y":0,"width":0,"height":0}' options='${DM_CARET_OPTIONS}'></n-dropdown-menu></div>`;

// group and footer: options in a row with the same group stand under its
// heading; a footer option stays below the list while the list scrolls.
const DM_GROUPED_OPTIONS = `[{"value":"design-notes","label":"Design notes","startIcon":"description","group":"Recent"},{"value":"roadmap","label":"Roadmap","startIcon":"description","group":"Recent"},{"value":"drafts","label":"Drafts","startIcon":"folder","group":"All pages"},{"value":"archive","label":"Archive","startIcon":"folder","group":"All pages"},{"value":"handbook","label":"Handbook","startIcon":"folder","group":"All pages"},{"value":"meeting-notes","label":"Meeting notes","startIcon":"folder","group":"All pages"},{"value":"research","label":"Research","startIcon":"folder","group":"All pages"},{"value":"releases","label":"Releases","startIcon":"folder","group":"All pages"},{"value":"new-page","label":"New page","startIcon":"add","footer":true}]`;
const DM_GROUPED = `<n-dropdown-menu label="Move to" slots="label start-icon" open options='${DM_GROUPED_OPTIONS}'></n-dropdown-menu>`;

// swatch: an option that names a colour shows it where the start icon goes.
const DM_SWATCH_OPTIONS = `[{"value":"rose","label":"Rose","swatch":"var(--spectrum-rose)"},{"value":"butter","label":"Butter","swatch":"var(--spectrum-butter)"},{"value":"mint","label":"Mint","swatch":"var(--spectrum-mint)"},{"value":"sky","label":"Sky","swatch":"var(--spectrum-sky)"},{"value":"lilac","label":"Lilac","swatch":"var(--spectrum-lilac)"}]`;
const DM_SWATCH = `<n-dropdown-menu label="Label color" selection="single" selected="mint" open options='${DM_SWATCH_OPTIONS}'></n-dropdown-menu>`;

// columns 5: the options in a grid, each its swatch alone, named by its
// label; swatchText draws a text colour's sample, swatchEdge its hue's edge.
const DM_COLUMNS_OPTIONS = `[{"value":"gray","label":"Gray text","swatch":"var(--writing-gray)","swatchText":"A","swatchEdge":"var(--writing-gray)","group":"Text color"},{"value":"blue","label":"Blue text","swatch":"var(--writing-blue)","swatchText":"A","swatchEdge":"var(--writing-blue)","group":"Text color"},{"value":"green","label":"Green text","swatch":"var(--writing-green)","swatchText":"A","swatchEdge":"var(--writing-green)","group":"Text color"},{"value":"orange","label":"Orange text","swatch":"var(--writing-orange)","swatchText":"A","swatchEdge":"var(--writing-orange)","group":"Text color"},{"value":"red","label":"Red text","swatch":"var(--writing-red)","swatchText":"A","swatchEdge":"var(--writing-red)","group":"Text color"},{"value":"gray-background","label":"Gray background","swatch":"var(--writing-gray-container)","swatchEdge":"var(--writing-gray)","group":"Background color"},{"value":"blue-background","label":"Blue background","swatch":"var(--writing-blue-container)","swatchEdge":"var(--writing-blue)","group":"Background color"},{"value":"green-background","label":"Green background","swatch":"var(--writing-green-container)","swatchEdge":"var(--writing-green)","group":"Background color"}]`;
const DM_COLUMNS = `<n-dropdown-menu label="Color" columns="5" width="190" selection="single" selected="blue" open options='${DM_COLUMNS_OPTIONS}'></n-dropdown-menu>`;

// width: the same short options in a popup as wide as they are, and in one
// that keeps 320 whatever they are, as a command menu that filters does.
const DM_WIDTH_OPTIONS = `[{"value":"heading-2","label":"Heading 2","startIcon":"format_h2","shortcut":"##"},{"value":"bulleted-list","label":"Bulleted list","startIcon":"format_list_bulleted","shortcut":"-"}]`;
const DM_WIDTH_CONTENT = `<n-dropdown-menu label="Blocks" slots="label start-icon end-shortcut" open options='${DM_WIDTH_OPTIONS}'></n-dropdown-menu>`;
const DM_WIDTH_324 = `<n-dropdown-menu label="Blocks" slots="label start-icon end-shortcut" width="324" open options='${DM_WIDTH_OPTIONS}'></n-dropdown-menu>`;
// A shortcut hint as a filled Tag chip (the default) or as plain text.
const DM_SHORTCUT_FILLED = `<n-dropdown-menu label="Blocks" slots="label start-icon end-shortcut" open options='${DM_WIDTH_OPTIONS}'></n-dropdown-menu>`;
const DM_SHORTCUT_TRANSPARENT = `<n-dropdown-menu label="Blocks" slots="label start-icon end-shortcut" shortcut-surface="transparent" open options='${DM_WIDTH_OPTIONS}'></n-dropdown-menu>`;

const dropdownMenuRecipe = defineRecipe({
  name: "Dropdown Menu",
  slug: "dropdown-menu",
  reconciliation: {
    signals: ["dropdown", "menu-button", "action-menu", "kebab-menu"],
  },
  tag: "n-dropdown-menu",
  description: "Button-triggered menu for grouped actions and selections.",
  version: "2.0.0",
  source: "src/components/dropdown-menu/dropdown-menu.recipe.ts",
  summary:
    "Trigger menu with keyboard navigation and dismissal. Its items are commands; selection=\"single\" makes them one choice that keeps its check, and an option with href is a link. The trigger is the labelled button, an icon-only Button (icon), or an authored element in the trigger slot, such as a Button. The popup opens in the top layer, flips to the opposite side when its side has no room, and stays inside the viewport. Options can stand in groups under headings, and a footer option stays below the list while it scrolls.",
  props: [
    { name: "slots", type: "string", default: "", description: "Visible content inside every menu item; this does not configure the trigger. Labels are required and selection indicators remain system-owned. Omitted or blank shows every payload an item has." },
    { name: "options", type: "Array<{ value?: string; label: string; href?: string; startIcon?: string; endIcon?: string; shortcut?: string; description?: string; disabled?: boolean; destructive?: boolean; group?: string; footer?: boolean; separator?: boolean; swatch?: string; swatchText?: string; swatchEdge?: string }>", default: [], description: "Structured menu commands; React accepts an array and HTML a JSON string. Valid non-empty options take precedence over items. Values are stable command identifiers; duplicate values keep the first option. An option with href is a link: it renders as an anchor, Enter and a click follow the address (Cmd or Ctrl opens a new tab), and it is never a choice. group names the group an option stands in: options in a row with the same group stand under its heading, a group of the menu (role=group named by the heading), and a separator stands between groups. An option with footer stands below the list, after a separator, and stays in view while the list scrolls; the arrow keys reach it after the last option. With a group or a footer the list scrolls inside the popup, fades at the edge that has more, and keeps the highlighted option in view. swatch names a colour (a CSS colour or a token reference such as var(--spectrum-mint)) shown as a square where the start icon goes, filled with it; with swatchText the square shows those characters in the colour on no fill instead (a text colour's sample, such as A); swatchEdge colours the square's edge with a stronger shade of its hue (1px at --opacity-32 of it, and 2px at full strength on the chosen option of a grid), else the edge is the --border-a20 hairline. The label still names the colour (WCAG 1.4.1). separator: a separator stands before the option, which starts a section of its own, with or without a group heading." },
    CONTAINER_STYLE_TRANSPARENT_PROP,
    { name: "label", type: "string", default: "Open menu", description: "Trigger label and accessible name. With icon it is the accessible name of the icon-only trigger; an authored trigger names itself." },
    { name: "icon", type: "string", default: "", systemIndex: true, description: "Material Symbols name. A non-empty value replaces the labelled trigger with an icon-only Button (surface transparent, size 14: a 32px target) that shows this glyph and is named by label, for a row menu in a Table's actions cell. Empty keeps the labelled trigger. Ignored while an element sits in the trigger slot." },
    { name: "compactIcon", attribute: "compact-icon", type: "string", default: "", systemIndex: true, description: "Material Symbols name the labelled trigger shows alone where its words have no room: in a vertical Toolbar, the trigger is an icon-only Button (surface transparent, shape rectangle) sized by the Toolbar's size context, showing this glyph and named by label, and the menu opens beside the rail. Elsewhere the labelled trigger keeps its words. Empty keeps the words everywhere." },
    { name: "openOn", attribute: "open-on", type: ["press", "hover"], default: "press", systemIndex: true, description: "press (default): a press, Enter, Space and the arrow keys open the menu. hover: the pointer resting on the trigger for 300ms opens it too, without moving focus; it stays open while the pointer is over the trigger or the menu and closes 300ms after the pointer leaves both; Escape closes it; a press on the trigger keeps it open until the person closes it (WCAG 1.4.13). A touch opens it with a press only. Ignored with anchorRect and layout inline." },
    { name: "items", type: "string", default: "Profile,Settings,Sign out", description: "Comma-separated menu item labels." },
    { name: "selection", type: ["none", "single"], default: "none", systemIndex: true, description: "none (default): the items are commands; choosing one fires dropdown-menu-select and leaves no check. single: the items are one choice (role menuitemradio with aria-checked); choosing one sets selected and the chosen item keeps its check. A link item is never a choice." },
    { name: "selected", type: "string", default: "", description: "Value of the chosen item while selection is single. With none no item shows a check." },
    { name: "width", type: ["content", "190", "220", "324"], default: "content", systemIndex: true, description: "The popup's width. content (default): as wide as its options, at least 200. A number is that --container-* width whatever the options: 324 keeps a menu that filters as the person types at one width and place, as the Rich Text Editor's command menu does (Notion's measured width); 220 is the Rich Text Editor's block type list and Color list, and 190 its colour panel, Notion's measured widths. A long label ends in an ellipsis. Each stops short of the viewport's edges." },
    { name: "columns", type: ["1", "5"], default: "1", systemIndex: true, description: "How the options stand. 1 (default): in a list, one option a row. 5: in a grid of five equal tracks, each group starting a row of its own under its heading; each option shows its swatch or start icon alone, a square as tall as a row, and its label stays its accessible name (aria-label), as a notes app's colour panel draws its colours. The arrow keys move in two dimensions: ArrowRight and ArrowLeft to the next and previous option in reading order (mirrored right to left), ArrowDown and ArrowUp to the option in the same column one row below or above, across groups; Home and End to the first and last. The chosen option of a selection single menu shows a 2px inset edge on its swatch, since no check fits; aria-checked says it too." },
    { name: "side", type: ["top", "right", "bottom", "left"], default: "bottom", description: "Preferred side of the trigger. A menu at the right or left side opens as a submenu does: its top at its trigger's top (shifted to stay in the viewport), with the arrow key toward that side, and the opposite arrow closes it back to its trigger." },
    { name: "anchorRect", attribute: "anchor-rect", type: "{ x: number; y: number; width?: number; height?: number }", default: "", systemIndex: true, description: "Rectangle in viewport coordinates (x, y, width, height, as getBoundingClientRect() reports them) the menu anchors to instead of a trigger: the caret inside an editor, for a slash-command menu. Set it as a property (a DOMRect works) or as JSON in the anchor-rect attribute, and set it again while the menu is open when the text scrolls or the caret moves. While it is set no trigger renders: the consumer sets open, and dropdown-menu-change reports a dismissal. Focus stays in the text: ArrowDown and ArrowUp move the highlight, Enter chooses it, Escape and Tab close the menu, and every other key still reaches the text. The popup is then a listbox of options, and the text points at it and at the highlighted option (aria-controls, aria-activedescendant) while it is open, so a screen reader reads each option as it is highlighted. side, flipping and the top layer work as they do with a trigger." },
    { name: "layout", type: ["popover", "inline"], default: "popover", systemIndex: true, description: "Where the options stand. popover (default): in a popup that opens from the trigger or at anchorRect. inline: in place, where the menu stands, with no trigger and no popup, as a listbox a field drives: while open is set, the field that has focus names the listbox (aria-controls) and its highlighted option (aria-activedescendant), ArrowDown and ArrowUp move the highlight and keep it in view, Enter chooses it, and every other key stays the field's, so typing still filters. The first option is highlighted when the list opens and when its options change. Choosing an option fires dropdown-menu-select and leaves the list open; the composition decides what follows." },
    { name: "shortcutSurface", attribute: "shortcut-surface", type: ["filled", "transparent"], default: "filled", systemIndex: true, description: "How each option's shortcut hint is drawn. filled (default): a filled Tag chip at size 12, as Input and Button draw a shortcut. transparent: plain text at the row's end with no fill, no padding and no border, 12 on a 1.4 line in --foreground-dim3, lifted to --foreground-dim1 on a hovered, highlighted or selected row and to the row's own ink on a pressed one, so it keeps 4.5:1 in every state in both themes (WCAG 1.4.3); the Rich Text Editor's command and block menus draw their hints so, as Notion does. The hint is aria-hidden either way; the HTML attribute is shortcut-surface." },
    { name: "open", type: "boolean", default: false, description: "Whether the popup is open. With layout inline: whether the list takes the field's keys." },
    { name: "disabled", type: "boolean", default: false, description: "Disable the trigger: the menu does not open while it is set. An authored trigger that is disabled itself does not open the menu either." },
  ],
  variants: {
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    state: ["closed", "open"],
    side: ["top", "right", "bottom", "left"],
    selection: ["none", "single"],
    width: ["content", "190", "220", "324"],
    columns: ["1", "5"],
    layout: ["popover", "inline"],
    shortcutSurface: ["filled", "transparent"],
  },
  defaults: {
    surface: CONTAINER_STYLE_DEFAULT,
    label: "Open menu",
    items: "Profile,Settings,Sign out",
    side: "bottom",
    selection: "none",
    width: "content",
    columns: "1",
    layout: "popover",
    shortcutSurface: "filled",
    openOn: "press",
    open: "false",
  },
  contentSlots: MENU_CONTENT_SLOTS,
  playgroundDefaults: { surface: CONTAINER_STYLE_DEFAULT, options: "[{\"value\":\"profile\",\"label\":\"Profile\",\"startIcon\":\"person\",\"endIcon\":\"arrow_forward\",\"shortcut\":\"⌘P\",\"description\":\"Manage your account\"},{\"value\":\"settings\",\"label\":\"Settings\",\"startIcon\":\"tune\",\"endIcon\":\"arrow_forward\",\"shortcut\":\"⌘S\",\"description\":\"Configure preferences\"},{\"value\":\"help\",\"label\":\"Help\",\"startIcon\":\"help\",\"endIcon\":\"open_in_new\",\"shortcut\":\"⌘?\",\"description\":\"Read the documentation\"}]" },
  slots: [
    {
      name: "trigger",
      description: "Optional authored trigger that replaces the built-in one: put slot=\"trigger\" on a focusable, button-like element, such as a Button. The menu anchors to it, wires aria-haspopup, aria-expanded and aria-controls, and opens on click, Enter, Space, ArrowDown and ArrowUp. The element keeps its own box: the host adds no box around it.",
      className: "",
      element: "button",
    },
    {
      name: "item",
      description: "Menu item text is generated from the items prop in the Web Component; static markup can use .dropdown-menu__item directly, on a button for a command or on an a with href for a link. Apply [data-variant='destructive'] for destructive actions and [data-inset] when aligning items that follow a checked sibling.",
      className: "dropdown-menu__item",
      element: "button",
    },
    {
      name: "list",
      description: "The scrolling list of options while an option has a group or a footer: .dropdown-menu__list, role=presentation. It takes the Scroll Edge fade and keeps the highlighted option in view.",
      className: "dropdown-menu__list",
      element: "div",
    },
    {
      name: "group",
      description: "Options in a row with the same group: .dropdown-menu__group, role=group named by its heading (aria-labelledby). Rendered from options[].group.",
      className: "dropdown-menu__group",
      element: "div",
    },
    {
      name: "label",
      description: "Group heading rendered inside .dropdown-menu__label: the first child of a group, and its name.",
      className: "dropdown-menu__label",
      element: "div",
    },
    {
      name: "separator",
      description: "Visual divider between groups, and between the list and the footer, using .dropdown-menu__separator. Decorative (aria-hidden): the groups carry the structure.",
      className: "dropdown-menu__separator",
      element: "div",
    },
    {
      name: "footer",
      description: "The options with footer: .dropdown-menu__footer, role=presentation, below the list and its separator. It does not scroll.",
      className: "dropdown-menu__footer",
      element: "div",
    },
    {
      name: "swatch",
      description: "The colour an option names, from options[].swatch: a square where the start icon goes, filled with the colour, or with swatchText the characters in the colour on no fill; its inset edge is the --border-a20 hairline, or with swatchEdge that colour at --opacity-32 (2px at full strength on a grid's chosen option). It carries the colours as --dropdown-menu-swatch-color and --dropdown-menu-swatch-edge-color. Decorative (aria-hidden): the label names the colour.",
      className: "dropdown-menu__swatch",
      element: "span",
    },
    {
      name: "shortcut",
      description: "Trailing keyboard hint inside an item: a Tag chip, or with shortcutSurface transparent the menu's own plain text (.dropdown-menu__shortcut--transparent). .dropdown-menu__shortcut provides trailing alignment. Decorative; the actual key binding belongs in the menu item handler.",
      className: "dropdown-menu__shortcut",
      element: "span",
    },
    {
      name: "item-indicator",
      description: "Selected-state marker inside an item using .dropdown-menu__item-indicator. The Web Component renders it for the chosen item while selection is single.",
      className: "dropdown-menu__item-indicator",
      element: "span",
    },
    {
      name: "item-label",
      description: "Ellipsis-safe text wrapper inside icon-bearing menu items. Static markup only.",
      className: "dropdown-menu__item-label",
      element: "span",
    },
    {
      name: "end-icon",
      description: "Trailing icon inside a menu item, such as a chevron or external-link marker. Static markup only.",
      className: "dropdown-menu__end-icon",
      element: "span",
    },
  ],
  tokens: {},
  previewCss: `
.preview-table {
  overflow: visible;
}

.data-table__preview-items:has(.dropdown-menu[data-open]),
.data-table__preview-items:has(.dropdown-menu[data-open]) {
  align-items: flex-start;
  min-block-size: var(--container-400);
}

.dropdown-menu-demo-editor {
  inline-size: var(--container-400);
  max-inline-size: var(--container-full);
}

.dropdown-menu-demo-editor n-prompt-input {
  display: block;
}
  `,
  states: ["closed", "open", "highlighted", "selected", "focus-visible", "disabled", "destructive", "inset"],
  capabilities: {
    surface: {
      containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY,
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        states: ["selected-fill", "highlighted", "hover", "pressing", "disabled"],
        selection: "selection=single: the chosen item keeps its check (menuitemradio, aria-checked); commands and links keep none",
      },
    },
    interaction: {
      nativeControl: "button",
      roles: ["menu", "menuitem", "menuitemradio", "listbox", "option"],
      keyboard: ["Enter", "Space", "ArrowDown", "ArrowUp", "Home", "End", "Escape"],
      event: "dropdown-menu-select",
      events: ["dropdown-menu-select", "dropdown-menu-change"],
      stateSync: ["data-popup-open", "data-open", "data-side", "data-starting-style", "data-ending-style", "data-highlighted", "data-selected", "data-disabled", "data-sections", "aria-expanded", "aria-checked"],
      scrollEdge: { runtime: "interaction/scroll-edge", enabledBy: "options[].group or options[].footer: the list scrolls inside the popup" },
    },
    overlay: {
      positioning: {
        strategy: "fixed",
        anchor: "trigger",
        placement: "bottom-start",
        matchWidth: false,
        firstFrame: "measure-before-open",
      },
      dismiss: { escapeKey: true, outsidePress: true },
      modal: false,
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Trigger is a native button with aria-haspopup='menu' and aria-expanded mirroring [data-popup-open].",
      "An icon-only trigger is named by label: the Button keeps it as visually hidden text, so the glyph is never the name.",
      "With open-on hover the menu that the resting pointer opens meets WCAG 1.4.13: Escape dismisses it without moving the pointer, the pointer can move from the trigger onto the menu and it stays, and it stays until the pointer leaves both, focus moves into it, or the person closes it. Focus stays where it was; Enter, Space or an arrow key on the trigger moves it into the menu. A press and the keys still open it (WCAG 2.1.1).",
      "An authored trigger is a focusable, button-like element that names itself; the menu writes aria-haspopup='menu', aria-expanded and aria-controls on it.",
      "Anchored to a rectangle (anchorRect) the menu has no trigger and takes no focus, the way a combobox's list takes none: the popup is role='listbox' named by label, its items are role='option' with aria-selected='true' on the highlighted one, and while it is open the element that kept focus (the text) carries aria-controls naming the listbox and aria-activedescendant naming the highlighted option, so a screen reader reads each option as ArrowDown and ArrowUp reach it (WCAG 4.1.2). The menu puts back the two attributes the text had when it closes, and focus returns to the text when the menu closes with focus inside it.",
      "Popup uses role='menu' (role='listbox' when anchored to a rectangle).",
      "Items use role='menuitem' and roving tabindex. With selection='single' they use role='menuitemradio' and aria-checked, so the check a sighted person sees is also announced. Driven by a field (a listbox, where aria-selected marks the highlighted option), the chosen option carries aria-current='true' instead, so the check is announced there too (WCAG 4.1.2).",
      "An option with href is an a element with role='menuitem': Enter and a click follow the address natively, so Cmd or Ctrl opens it in a new tab, and Space activates it. A disabled link renders without href.",
      "Disabled items use aria-disabled='true' and [data-disabled].",
      "Options with a group stand in role='group' named by its heading (aria-labelledby), a group a menu and a listbox both allow, so a screen reader names the group as the highlight enters it. The separators are decorative (aria-hidden), since a listbox allows no separator. Footer options are options of the same menu or listbox, last in the arrow order.",
      "While the list scrolls, the highlighted option is kept clear of the faded edges: focus scrolls a focused item into view, and with anchorRect, where no item takes focus, the menu scrolls the highlighted option into view as the arrows move it (WCAG 2.4.11).",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "trigger.Enter": "Open the menu and focus the first item.",
      "trigger.Space": "Open the menu and focus the first item.",
      "trigger.ArrowDown": "Open the menu and focus the first item.",
      "trigger.ArrowUp": "Open the menu and focus the last item.",
      "trigger.ArrowRight / ArrowLeft": "With side right (ArrowRight) or left (ArrowLeft): open the menu and focus the first item, as a submenu opens.",
      "menu.ArrowDown": "Move to the next enabled item.",
      "menu.ArrowUp": "Move to the previous enabled item.",
      "menu.Home": "Move to the first enabled item.",
      "menu.End": "Move to the last enabled item.",
      "menu.Enter": "Execute the highlighted item; a link item follows its address.",
      "menu.Space": "Execute the highlighted item; a link item follows its address.",
      "menu.Escape": "Close the menu and return focus to the trigger.",
      "grid.ArrowRight / ArrowLeft": "With columns 5: move to the next or previous enabled option in reading order (mirrored right to left).",
      "grid.ArrowDown / ArrowUp": "With columns 5: move to the option in the same column one row below or above, across groups; at the last or first row the highlight stays.",
      "menu.ArrowLeft / ArrowRight": "With side right (ArrowLeft) or left (ArrowRight): close the menu and return focus to the trigger.",
      "anchorRect.ArrowDown": "Highlight the next enabled item; focus stays in the text. Only while focus is in the text that had it when the menu opened.",
      "anchorRect.ArrowUp": "Highlight the previous enabled item; focus stays in the text.",
      "anchorRect.Enter": "Execute the highlighted item.",
      "anchorRect.Escape": "Close the menu.",
      "anchorRect.Tab": "Close the menu and move on.",
    },
  },
  packageTypes: ["DropdownMenuSelectDetail", "DropdownMenuChangeDetail", "DropdownMenuSide", "DropdownMenuSelection", "DropdownMenuAnchorRect", "DropdownMenuWidth", "DropdownMenuColumns", "DropdownMenuLayout", "DropdownMenuShortcutSurface", "DropdownMenuOpenOn"],
  constraints: [
    "The default outlined trigger is transparent at rest, hover, focus, and while open. Disabled keeps its semantic fill; the floating menu retains its own surface.",
    "The labelled trigger follows the nearest size context as Select's trigger does: a 32, 40 or 44 frame, its text inset and corner, and Label words at 14, 16 or 18, else 16, so it stands as tall as the Buttons and Toggle Groups beside it in a Toolbar.",
    "Menu item fill reuses Surface State without adding row borders; highlighted is transient navigation. Items are commands by default (selection none): choosing one fires dropdown-menu-select and leaves no check. selection='single' makes the items one choice: role='menuitemradio' with aria-checked, and the chosen item keeps its check through highlight and pressing. A link item (href) is a command and never a choice. Use Select for a field value.",
    "Expose boolean state through presence attributes, not is-* classes.",
    "Dropdown Menu owns command/menu navigation: trigger activation, roving focus, disabled menu items, an optional single choice (selection), link items, and item select events.",
    "Use Dropdown Menu for actions or menu-like choices. Use Select when the control is a field value, Combobox when typing filters predefined options, and Popover when the panel contains arbitrary controls.",
    "Dropdown Menu shares the picker visual family with Combobox, Select, and Popover, but keeps menu/menuitem semantics.",
    "The fixed popup measures its trigger and commits side-specific top/left before exposing [data-open], matching Combobox first-frame positioning without matching trigger width.",
    "Geometry, viewport collision correction, dismissal and presence consume the shared anchored-overlay capability, as Popover does: side is the preferred side, the popup flips to the opposite side only when its side has no room, and shifts along the trigger to stay inside the viewport less an 8px collision inset (spacing-8, the inset of a Sidebar row, so a row at the viewport edge and its menu share one edge).",
    "While visible, the positioner (popover=\"manual\") is promoted to the native top layer, so a menu inside a clipping, transformed or scrolling ancestor (a Sidebar's panel, a Pane, a Table's scroll frame, a Drawer) anchors in viewport coordinates and is not clipped. It stays in place in the DOM, so events, focus order, outside-press containment and inherited tokens are unchanged; z-index does not apply there.",
    "icon turns the built-in trigger into the icon-only transparent Button at size 14 and label into its accessible name. Name a row menu for its row, for example Actions for Color tokens.",
    "An authored trigger replaces the built-in one through slot='trigger'. The host and its root step out of the layout (display: contents), so a Navigation List row used as the trigger keeps its row box, its ink and its collapsed form: in a Sidebar collapsed to the icon rail the row shrinks to its avatar and the menu opens beside it. A Navigation List treats a row with aria-haspopup as a menu trigger, never as a disclosure row.",
    "anchorRect anchors the menu to a rectangle the consumer supplies in viewport coordinates, for a slash-command menu at the caret. The rectangle stands in for the trigger in the anchored-overlay capability, so side, flipping, the viewport inset and the top layer are the same. The menu does not watch the text: the consumer sets the rectangle again when the caret moves or the text scrolls, sets open and options, and listens for dropdown-menu-select and dropdown-menu-change. Focus stays in the text while the menu is open, so typing can narrow options; the menu takes ArrowDown, ArrowUp, Enter, Escape and Tab from the document before the text sees them, never during text composition (IME, including the key that ends it, which Safari reports with keyCode 229) and never with a modifier key. The host takes no box while it has no trigger.",
    "Trigger indicator uses the Material Symbols 'chevron_right' ligature through .icon and rotates with CSS.",
    "Selected item indicator uses the Material Symbols 'check' ligature through .icon.",
    "Destructive items keep the neutral hover surface and tint only the foreground; a tinted destructive background is not part of the menu.",
    "Inset items pad the inline-start gutter with --spacing-32 so they align with checked / item-indicator siblings.",
    "A swatch is data, as a group is: options[].swatch shows the colour the option names in the start icon's place, a square with an edge so a pale colour shows on the popup, and the label names it (WCAG 1.4.1). swatchText makes it a text colour's sample (the characters in the colour, label-16 type, on no fill); swatchEdge gives the edge its hue. Its size and corner are inputs: --dropdown-menu-swatch-size (--dimension-16) and --dropdown-menu-swatch-border-radius (--border-radius-4).",
    "columns 5 lays the options in a grid of five equal tracks for options that are their swatch or icon alone (a colour panel): each option is a square --dropdown-menu-item-min-block-size wide and tall, a group's heading spans the row, and the rows and tracks are --dropdown-menu-gap apart. The label stays the option's accessible name and is not drawn; the check gives way to a 2px inset edge on the chosen option's swatch, with aria-checked. Use it only where the swatch or icon says the option plainly; a list (columns 1) shows the names.",
    "Groups and the footer are data, not slots: options in a row with the same group form one group under a .dropdown-menu__label heading, a separator stands between groups, and footer options stand below the list. A menu without either keeps the flat popup; with either, the popup holds a scrolling .dropdown-menu__list and an optional .dropdown-menu__footer, and its 320 height cap is unchanged. Group headings scroll with their options.",
    "The scrolling list adopts the Scroll Edge capability directly (its mask and runtime, not a copy): the edge that has more fades, and scroll-padding keeps the highlighted option clear of the fade.",
    "With anchorRect the menu takes ArrowDown, ArrowUp, Enter and Tab only while focus is in the element that had it when the menu opened, so two menus open at once never answer the same key.",
    "A numeric width keeps the popup at that --container-* width whatever its options, for a menu whose options change while it is open, such as a command menu filtered by what the person types: it neither grows nor shrinks, so it never jumps. Labels end in an ellipsis; shortcuts stay at the end of the row. The popup stops the collision inset short of each viewport edge. content (default) keeps the popup as wide as its options.",
    "A composition that draws its own menu geometry sets the documented inputs on the host or an ancestor, each with a semantic token: --dropdown-menu-offset (between the trigger and the popup, --spacing-6 by default), --dropdown-menu-viewport-inset (the least distance from the viewport's edges, --spacing-8), --dropdown-menu-max-block-size (the popup's most height, --container-320; a longer flat list scrolls), --dropdown-menu-border-radius (the popup's corner, --border-radius-8), --dropdown-menu-padding (the popup's inset, and its list's and footer's, --spacing-6), --dropdown-menu-gap (between rows, --spacing-2), --dropdown-menu-item-min-block-size (a row's least height, --target-size-32), --dropdown-menu-item-padding-block (--spacing-8), --dropdown-menu-item-inset (a row's inline-start padding and the check's distance from its end, --spacing-12), --dropdown-menu-item-padding-inline-end (the room a row keeps at its end for the check, --spacing-40), --dropdown-menu-item-font-size and --dropdown-menu-item-line-height (the label's type, --font-size-16 and --line-height-15) and --dropdown-menu-icon-size (the start icon, --dimension-16; the check and an end icon keep 16), and for a list in sections --dropdown-menu-section-gap (between sections and separators, the row gap by default), --dropdown-menu-list-padding-block-start and --dropdown-menu-list-padding-block-end (the list's top and bottom inset, the padding by default), --dropdown-menu-separator-margin-block-start, --dropdown-menu-separator-margin-block-end (--spacing-4 each) and --dropdown-menu-separator-margin-inline (--spacing-0), --dropdown-menu-label-padding-block-start (--spacing-8), --dropdown-menu-label-padding-block-end (--spacing-4), --dropdown-menu-label-padding-inline (--spacing-12), --dropdown-menu-label-margin-block-start and --dropdown-menu-label-margin-block-end (--spacing-0), --dropdown-menu-label-line-height (--line-height-15) and --dropdown-menu-footer-padding-block-start (the padding by default). An option with separator: true starts a section of its own after a separator, with or without a group heading. Their defaults stay as var() fallbacks on the consuming declarations, so a menu that sets none is unchanged. The Rich Text Editor sets them to draw its menus as Notion's.",
    "layout inline draws the options where the menu stands, with no trigger and no popup, for a list a field drives (a block menu's search): the same listbox, highlight and keys as anchorRect, one source. The field that has focus when open is set names the listbox and its highlighted option; ArrowDown, ArrowUp and Enter act on the list while focus stays in the field; the highlight follows the pointer and comes back to the first option when the options change; choosing fires dropdown-menu-select and leaves the list open. Of the lists one field drives, the one opened last answers (a submenu at anchorRect over an inline list). Each option carries its value in data-value, so a composition can tell which option the field names. The highlighted option shows the focus ring a focused item shows (WCAG 2.4.7), since focus is in a field the person types in, except while the pointer moved the highlight last (data-pointer), in either layout.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  events: [
    { name: "dropdown-menu-select", detail: "{ value: string; label: string }", description: "Fires when the person chooses an item. A link item fires it as the browser follows the address." },
    { name: "dropdown-menu-change", detail: "{ open: boolean }", description: "Fires when the person opens or closes the menu: through its trigger, the pointer resting on it or leaving it (open-on hover), Escape, Tab, an outside press, or by choosing an item. Setting open from outside fires nothing." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Menu",
      props: { label: "Account", items: "Profile,Settings,Sign out" },
      html: "<div class=\"dropdown-menu\"><button class=\"dropdown-menu__trigger\" type=\"button\" aria-haspopup=\"menu\" aria-expanded=\"false\"><span>Account</span><span class=\"icon dropdown-menu__indicator\" aria-hidden=\"true\">chevron_right</span></button></div>",
      webComponentHtml: "<n-dropdown-menu label=\"Account\" items=\"Profile,Settings,Sign out\"></n-dropdown-menu>",
    },
    {
      id: "open",
      title: "Open",
      group: "States",
      props: { label: "View", items: "List,Grid,Density", selection: "single", selected: "grid", open: "true" },
      html: "<div class=\"dropdown-menu\" data-open><button class=\"dropdown-menu__trigger\" type=\"button\" aria-haspopup=\"menu\" aria-expanded=\"true\" data-popup-open><span>View</span><span class=\"icon dropdown-menu__indicator\" aria-hidden=\"true\">chevron_right</span></button><div class=\"dropdown-menu__positioner\" data-open><div class=\"dropdown-menu__popup\" role=\"menu\"><button class=\"dropdown-menu__item\" type=\"button\" role=\"menuitemradio\" aria-checked=\"false\" tabindex=\"-1\">List</button><button class=\"dropdown-menu__item\" type=\"button\" role=\"menuitemradio\" aria-checked=\"true\" tabindex=\"-1\" data-selected>Grid<span class=\"icon dropdown-menu__item-indicator\" aria-hidden=\"true\">check</span></button><button class=\"dropdown-menu__item\" type=\"button\" role=\"menuitemradio\" aria-checked=\"false\" tabindex=\"-1\">Density</button></div></div></div>",
      webComponentHtml: "<n-dropdown-menu label=\"View\" items=\"List,Grid,Density\" selection=\"single\" selected=\"grid\" open></n-dropdown-menu>",
    },
    {
      id: "side-top",
      title: "Side: top",
      group: "Placement",
      props: { label: "More", items: "Rename,Duplicate,Archive", side: "top", open: "true" },
      html: "<div class=\"dropdown-menu\" data-open><button class=\"dropdown-menu__trigger\" type=\"button\" aria-haspopup=\"menu\" aria-expanded=\"true\" data-popup-open><span>More</span><span class=\"icon dropdown-menu__indicator\" aria-hidden=\"true\">chevron_right</span></button><div class=\"dropdown-menu__positioner\" data-open data-side=\"top\"><div class=\"dropdown-menu__popup\" role=\"menu\"><button class=\"dropdown-menu__item\" type=\"button\" role=\"menuitem\" tabindex=\"-1\">Rename</button><button class=\"dropdown-menu__item\" type=\"button\" role=\"menuitem\" tabindex=\"-1\" data-highlighted>Duplicate</button><button class=\"dropdown-menu__item\" type=\"button\" role=\"menuitem\" tabindex=\"-1\">Archive</button></div></div></div>",
      webComponentHtml: "<n-dropdown-menu label=\"More\" items=\"Rename,Duplicate,Archive\" side=\"top\" open></n-dropdown-menu>",
    },
    {
      id: "icon-trigger",
      title: "Icon-only trigger in a Table's actions cell",
      group: "Trigger",
      previewCustomElement: true,
      props: { icon: "more_horiz", label: "Actions for Color tokens, start to finish" },
      html: DM_ICON_TABLE,
      webComponentHtml: DM_ICON_TABLE,
    },
    {
      id: "anchor-rect-caret",
      title: "Slash menu at the caret (anchorRect)",
      group: "Anchor",
      previewCustomElement: true,
      props: { anchorRect: "{\"x\":0,\"y\":0,\"width\":0,\"height\":0}" },
      html: DM_CARET,
      webComponentHtml: DM_CARET,
    },
    {
      id: "groups-footer",
      title: "Groups and a footer",
      group: "Groups",
      previewCustomElement: true,
      props: { open: "true" },
      html: DM_GROUPED,
      webComponentHtml: DM_GROUPED,
    },
    {
      id: "swatch",
      title: "Colours to choose from",
      group: "Swatch",
      previewCustomElement: true,
      props: { selection: "single", open: "true" },
      html: DM_SWATCH,
      webComponentHtml: DM_SWATCH,
    },
    {
      id: "columns-5",
      title: "5: a colour panel",
      group: "columns",
      previewCustomElement: true,
      props: { columns: "5", width: "190", selection: "single", open: "true" },
      html: DM_COLUMNS,
      webComponentHtml: DM_COLUMNS,
    },
    {
      id: "width-content",
      title: "content",
      group: "width",
      previewCustomElement: true,
      props: { open: "true" },
      html: DM_WIDTH_CONTENT,
      webComponentHtml: DM_WIDTH_CONTENT,
    },
    {
      id: "width-324",
      title: "324",
      group: "width",
      previewCustomElement: true,
      props: { width: "324", open: "true" },
      html: DM_WIDTH_324,
      webComponentHtml: DM_WIDTH_324,
    },
    {
      id: "shortcut-surface-filled",
      title: "filled",
      group: "shortcutSurface",
      previewCustomElement: true,
      props: { open: "true" },
      html: DM_SHORTCUT_FILLED,
      webComponentHtml: DM_SHORTCUT_FILLED,
    },
    {
      id: "shortcut-surface-transparent",
      title: "transparent",
      group: "shortcutSurface",
      previewCustomElement: true,
      props: { shortcutSurface: "transparent", open: "true" },
      html: DM_SHORTCUT_TRANSPARENT,
      webComponentHtml: DM_SHORTCUT_TRANSPARENT,
    },
    {
      id: "slots-item-content",
      title: "Content slots",
      group: "Slots",
      previewCustomElement: true,
      props: {"slots":"label start-icon end-shortcut description","open":"true"},
      html: "<n-dropdown-menu slots=\"label start-icon end-shortcut description\" label=\"Commands\" open options='[{\"value\":\"profile\",\"label\":\"Profile\",\"startIcon\":\"person\",\"shortcut\":\"⌘P\",\"description\":\"Manage your account\"},{\"value\":\"sign-out\",\"label\":\"Sign out\",\"startIcon\":\"logout\",\"description\":\"End this session\",\"destructive\":true}]'></n-dropdown-menu>",
      webComponentHtml: "<n-dropdown-menu slots=\"label start-icon end-shortcut description\" label=\"Commands\" open options='[{\"value\":\"profile\",\"label\":\"Profile\",\"startIcon\":\"person\",\"shortcut\":\"⌘P\",\"description\":\"Manage your account\"},{\"value\":\"sign-out\",\"label\":\"Sign out\",\"startIcon\":\"logout\",\"description\":\"End this session\",\"destructive\":true}]'></n-dropdown-menu>",
    },
  ],
});

export type DropdownMenuSelectDetail = {
  value: string;
  label: string;
};

export type DropdownMenuChangeDetail = {
  open: boolean;
};

/** none: the items are commands. single: the items are one choice that keeps its check. */
export type DropdownMenuSelection = "none" | "single";

/** Viewport coordinates, as getBoundingClientRect() reports them. A caret has no width. */
export type DropdownMenuAnchorRect = OverlayAnchorRect;

const TRIGGER_CONTROL = "button, a[href], [tabindex]";

// The options in the order they render and the arrows reach them: the list,
// then the footer. A menu without a footer keeps its own order.
function orderedOptions(items: string, options: readonly MenuContentOption[] | string): ResolvedMenuContentOption[] {
  const all = menuContentOptions(items, options);
  return all.some((option) => option.footer) ? [...all.filter((option) => !option.footer), ...all.filter((option) => option.footer)] : all;
}

// Options in a row with the same group form one group; a row without a
// group stands on its own, with no heading.
function groupRuns(items: readonly ResolvedMenuContentOption[], indexes: readonly number[]): Array<{ group: string; indexes: number[] }> {
  const runs: Array<{ group: string; indexes: number[] }> = [];
  for (const index of indexes) {
    const group = items[index]?.group ?? "";
    const last = runs[runs.length - 1];
    // An option with separator starts a section of its own.
    if (last && last.group === group && !items[index]?.separator) last.indexes.push(index);
    else runs.push({ group, indexes: [index] });
  }
  return runs;
}

export class NDropdownMenu extends NanaosElement {
  static readonly tag = "n-dropdown-menu";

  @property({ reflect: true }) surface?: ContainerStyle;
  @property() label = "Open menu";
  @property() icon = "";
  /** The glyph the labelled trigger shows alone in a vertical Toolbar. */
  @property({ attribute: "compact-icon" }) compactIcon = "";
  /** press: a press or the keys open the menu. hover: resting the pointer on the trigger opens it too. */
  @property({ reflect: true, attribute: "open-on" }) openOn: DropdownMenuOpenOn = "press";
  @property({ reflect: true }) slots?: string;
  @property() options: MenuContentOption[] | string = [];
  @property() items = "Profile,Settings,Sign out";
  @property({ reflect: true }) selection: DropdownMenuSelection = "none";
  @property({ reflect: true }) selected = "";
  @property({ reflect: true }) side: DropdownMenuSide = "bottom";
  /** content: as wide as the options. A number: one width whatever the options. */
  @property({ reflect: true }) width: DropdownMenuWidth = "content";
  /** 1: the options in a list. 5: in a grid of five tracks, each its swatch or icon alone. */
  @property({ reflect: true }) columns: DropdownMenuColumns = "1";
  @property({ attribute: "anchor-rect" }) anchorRect: DropdownMenuAnchorRect | string | null = null;
  /** popover: the options in a popup. inline: in place, driven by a field. */
  @property({ reflect: true }) layout: DropdownMenuLayout = "popover";
  /** filled: each shortcut is a Tag chip. transparent: plain text with no chip. */
  @property({ reflect: true, attribute: "shortcut-surface" }) shortcutSurface: DropdownMenuShortcutSurface = "filled";
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ type: Boolean, reflect: true }) disabled = false;

  @state() highlightedIndex = 0;
  // A field drives the list: whether the pointer, not a key, moved the
  // highlight last. The option the keys reach shows the focus ring.
  @state() private pointerHighlight = false;
  @state() private visible = false;
  @state() private positionStyle: OverlayPositionStyle = {};

  private menuId = `n-dropdown-menu-${++dropdownMenuIdCounter}`;
  // open-on hover: the timer that opens or closes the menu, and whether the
  // pointer opened it (a press, the keys or focus in it make it stay).
  private hoverTimer: ReturnType<typeof setTimeout> | undefined;
  private openedByHover = false;
  private overlay: AnchoredOverlayController | null = null;
  // The element the popup anchors to: the built-in trigger (a native button,
  // or the n-button of an icon-only trigger) or the authored slot="trigger".
  private triggerElement: HTMLElement | null = null;
  private customTrigger: HTMLElement | null = null;
  // anchorRect: the rectangle the menu anchors to instead of a trigger, the
  // stable stand-in the controller measures, and the focus to give back.
  private rect: DOMRect | null = null;
  private readonly rectAnchor = createVirtualAnchor(() => this.rect);
  private readonly focusReturn = createFocusReturn(() => this.host.ownerDocument);
  // anchorRect: the text that kept focus points at the listbox and its
  // highlighted option while the menu is open.
  private readonly textPointer = createTextPointer();
  private keysBound = false;
  // group or footer: the list scrolls inside the popup, takes the Scroll Edge
  // fade, and keeps the option the arrows highlight in view.
  private scrollEdge: ScrollEdgeHandle | null = null;
  private scrollEdgeList: HTMLElement | null = null;
  private revealHighlight = false;
  // layout inline: the option values last rendered, to tell a new list from
  // the same list given again.
  private lastValues = "";

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated || changed.has("anchorRect")) this.rect = anchorRectFrom(this.anchorRect);
    if (!this.hasUpdated) {
      this.visible = this.open;
      if (this.open && this.driven()) this.focusReturn.capture();
      this.overlay = createAnchoredOverlayController({
        host: this.host,
        getAnchor: () => (this.rect ? this.rectAnchor : this.triggerElement),
        getPositioner: () => this.host.querySelector<HTMLElement>(".dropdown-menu__positioner"),
        getPopup: () => this.host.querySelector<HTMLElement>(".dropdown-menu__popup"),
        getPlacement: () => this.anchorPlacement(),
        // An inline list has no popup to place, show or dismiss.
        getOpen: () => this.open && !this.isInline(),
        onVisibleChange: (visible) => {
          this.visible = visible;
          // A list that scrolled the last time it was open starts at its
          // highlighted option again.
          if (visible) this.revealHighlight = true;
          this.syncCustomTrigger();
        },
        onPositionChange: (style) => {
          this.positionStyle = style;
        },
        onDismiss: () => this.setOpen(false),
        dismiss: { escapeKey: true, outsidePress: true },
        // A Sidebar row sits spacing-8 from the viewport edge, and its menu
        // lines up with it instead of shifting inward. A composition may set
        // its own inset through --dropdown-menu-viewport-inset.
        collisionPaddingProperty: () => (getComputedStyle(this.host).getPropertyValue("--dropdown-menu-viewport-inset").trim() ? "--dropdown-menu-viewport-inset" : "--spacing-8"),
      });
      return;
    }
    if (changed.has("open")) this.onOpenChange();
    if (changed.has("side")) this.sideChanged();
    if (changed.has("options")) this.onOptionsChange(this.options, changed.get("options") as MenuContentOption[] | string);
    if (changed.has("items")) this.onItemsChange(this.items, changed.get("items") as string);
    // The rectangle moved while the menu is open: follow it on the next frame.
    if (changed.has("anchorRect") && !changed.has("open")) this.overlay?.requestPositionSync();
  }

  protected override updated(changed: PropertyValues<this>): void {
    const firstRender = !this.rendered;
    super.updated(changed);
    this.captureCustomTrigger();
    this.syncDocumentKeys();
    this.syncTextPointer();
    this.syncScrollEdge();
    this.overlay?.afterRender();
    if (this.revealHighlight) this.revealHighlighted();
    if (!firstRender) return;
    this.overlay?.connect();
    // Re-read the anchor once after a slotted trigger hydrates; the
    // controller's resize and scroll listeners keep later geometry current.
    this.overlay?.requestPositionSync();
  }

  // A host moved after its first render (a Pane a Sidebar moves into its
  // Drawer, a React reparent) was disconnected on the way, so its trigger
  // listeners and overlay connect again.
  override connectedCallback(): void {
    super.connectedCallback();
    // The trigger and the popup are both inside the host, so the pointer
    // moving from one to the other never leaves it.
    this.addEventListener("pointerenter", this.handlePointerEnter);
    this.addEventListener("pointerleave", this.handlePointerLeave);
    if (!this.rendered) return;
    this.captureCustomTrigger();
    this.syncDocumentKeys();
    this.syncScrollEdge();
    this.overlay?.connect();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("pointerenter", this.handlePointerEnter);
    this.removeEventListener("pointerleave", this.handlePointerLeave);
    this.clearHoverTimer();
    if (this.host.isConnected) return;
    this.overlay?.disconnect();
    this.releaseCustomTrigger();
    this.syncDocumentKeys();
    this.syncTextPointer();
    this.syncScrollEdge();
  }

  // The scrolling list a grouped menu or one with a footer renders takes the
  // Scroll Edge capability; a flat menu has none.
  private syncScrollEdge(): void {
    const list = this.host.isConnected ? this.host.querySelector<HTMLElement>(".dropdown-menu__list") : null;
    if (list === this.scrollEdgeList) return;
    this.scrollEdge?.release();
    this.scrollEdge = list ? installScrollEdge(list, { content: list }) : null;
    this.scrollEdgeList = list;
  }

  // anchorRect: no option takes focus, so nothing scrolls it into view. The
  // highlighted option is scrolled into the list's view instead, clear of the
  // faded edges (scroll-padding), as focus would scroll a focused item.
  private revealHighlighted(): void {
    this.revealHighlight = false;
    const list = this.scrollEdgeList;
    const item = this.itemElement(this.highlightedIndex);
    if (this.isInline() && item) {
      if (this.open) item.scrollIntoView({ block: "nearest", inline: "nearest" });
      return;
    }
    if (!this.rect || !this.visible || !list || !item || !list.contains(item)) return;
    // The first option shows the heading above it too: the list starts at its top.
    if (this.highlightedIndex === this.enabledIndexes()[0]) list.scrollTop = 0;
    else item.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // A field drives the options: a rectangle stands in for the trigger, or the
  // list stands in place.
  private driven(): boolean {
    return Boolean(this.rect) || this.isInline();
  }

  private isInline(): boolean {
    return String(this.layout) === "inline";
  }

  // Of the menus one field drives, the last to bind its keys answers them.
  private answersFor(text: Element | null): boolean {
    const mine = drivenMenus.filter((menu) => menu.focusReturn.element() === text);
    return mine[mine.length - 1] === this;
  }

  // Where the pointer was at its last move over a row. A move event at the
  // same place is the browser updating hover after a scroll or a popup that
  // appeared under the pointer, not the person moving it; the first move after
  // the menu opens only records the place.
  private lastPointer: { x: number; y: number } | null = null;

  private pointerMoved(event: PointerEvent): boolean {
    const last = this.lastPointer;
    this.lastPointer = { x: event.clientX, y: event.clientY };
    return last !== null && (last.x !== event.clientX || last.y !== event.clientY);
  }

  onOpenChange(): void {
    this.pointerHighlight = false;
    this.lastPointer = null;
    // With no trigger, focus belongs to whatever had it when the menu opened.
    if (this.open) {
      if (this.driven()) {
        this.focusReturn.capture();
        this.highlightedIndex = this.enabledIndexes()[0] ?? 0;
      } else {
        this.focusReturn.clear();
      }
    } else {
      this.focusReturn.restore(this.host);
    }
    this.syncCustomTrigger();
    this.overlay?.syncOpen();
  }

  // anchorRect: focus stays in the text, so the menu's keys come from the
  // document, before the text sees them, while the menu is open.
  private syncDocumentKeys(): void {
    const want = this.open && this.driven() && this.host.isConnected;
    if (want === this.keysBound) return;
    this.keysBound = want;
    const index = drivenMenus.indexOf(this);
    if (index >= 0) drivenMenus.splice(index, 1);
    if (want) drivenMenus.push(this);
    const doc = this.host.ownerDocument;
    if (want) doc.addEventListener("keydown", this.handleDocumentKeyDown, true);
    else doc.removeEventListener("keydown", this.handleDocumentKeyDown, true);
  }

  // anchorRect: while the menu is open, the text that kept focus names the
  // listbox (aria-controls) and the highlighted option (aria-activedescendant),
  // as a combobox does; closing gives the text back what it had.
  private syncTextPointer(): void {
    const text = this.open && this.driven() && this.host.isConnected ? this.focusReturn.element() : null;
    if (!text) {
      this.textPointer.release();
      return;
    }
    // A menu opened later from the same field (a submenu) names its option.
    if (!this.answersFor(text)) return;
    const item = this.itemElement(this.highlightedIndex);
    const active = item && item.id && item.getAttribute("aria-disabled") !== "true" ? item.id : null;
    this.textPointer.point(text, this.menuId, active);
  }

  private handleDocumentKeyDown = (event: KeyboardEvent): void => {
    if (!this.open || !this.driven()) return;
    // Text being composed (an IME choosing a syllable) keeps its keys, and so
    // does a shortcut; keys pressed inside the menu go to its own handler.
    // Safari ends the composition before the keydown of the key that commits
    // it, so that keydown has isComposing false and keyCode 229.
    const composing = event.isComposing || event.keyCode === 229;
    if (event.defaultPrevented || composing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof Node && this.host.contains(event.target)) return;
    // The keys belong to the text the menu opened from: a key pressed while
    // focus is elsewhere (another editor, another open menu's text) is not this
    // menu's.
    const text = this.focusReturn.element();
    const active = this.host.ownerDocument.activeElement;
    if (!text || !active || (active !== text && !text.contains(active))) return;
    if (!this.answersFor(text)) return;
    // An inline list stays where it stands: Tab moves on and the list stays.
    if (event.key === "Tab") {
      if (!this.isInline()) this.setOpen(false);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter") return;
    if (!this.enabledIndexes().length) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter") this.activateItem(this.highlightedIndex);
    else this.moveHighlight(event.key === "ArrowDown" ? 1 : -1, false);
  };

  sideChanged(): void {
    this.overlay?.syncPlacement();
  }

  private menuItems() {
    return orderedOptions(this.items, this.options);
  }

  onOptionsChange(_next: MenuContentOption[] | string, previous: MenuContentOption[] | string): void {
    this.syncHighlightedValue(orderedOptions(this.items, previous ?? [])[this.highlightedIndex]?.value);
  }

  onItemsChange(_next: string, previous: string): void {
    this.syncHighlightedValue(orderedOptions(previous ?? "", this.options)[this.highlightedIndex]?.value);
  }

  private syncHighlightedValue(value?: string): void {
    // New options come from typing: the keys' highlight again.
    this.pointerHighlight = false;
    const items = this.menuItems();
    const enabled = this.enabledIndexes();
    // An inline list whose options changed (a new query) highlights its first.
    if (this.isInline()) {
      const before = this.lastValues;
      this.lastValues = items.map((item) => item.value).join("\n");
      if (before !== this.lastValues) {
        this.highlightedIndex = enabled[0] ?? 0;
        this.revealHighlight = true;
        return;
      }
    }
    // A footer option (Close menu) keeps no highlight when the list changes:
    // the highlight goes back to the first option of the new list.
    const retained = items.findIndex((item) => item.value === value && !item.footer);
    this.highlightedIndex = enabled.includes(retained) ? retained : enabled[0] ?? 0;
    this.revealHighlight = true;
    // Anchored to a rectangle, focus stays in the text unless it is already here.
    if (this.open && (!this.driven() || this.focusInside())) this.focusItem(this.highlightedIndex);
  }

  private focusInside(): boolean {
    const active = this.host.ownerDocument.activeElement;
    return Boolean(active && this.host.contains(active));
  }

  private enabledIndexes(): number[] {
    return this.menuItems()
      .map((item, index) => (item.disabled ? -1 : index))
      .filter((index) => index >= 0);
  }

  private setOpen(next: boolean): void {
    if (this.disabled || this.open === next) return;
    this.clearHoverTimer();
    this.openedByHover = false;
    if (next) {
      this.overlay?.prepareOpen();
      this.highlightedIndex = this.enabledIndexes()[0] ?? 0;
    }
    this.open = next;
    this.emit<DropdownMenuChangeDetail>("dropdown-menu-change", { open: next });
  }

  private setTriggerElement = (element?: Element): void => {
    if (this.customTrigger) return;
    this.triggerElement = (element as HTMLElement | undefined) ?? null;
  };

  // An authored slot="trigger" element replaces the built-in trigger. It stays
  // owned by its author or framework: the menu only enhances it in place
  // (click and key listeners, the menu-button ARIA state), so a Navigation
  // List row keeps its own geometry, ink and collapsed form.
  private captureCustomTrigger(): void {
    const el = this.authoredSlot("trigger").find((node): node is HTMLElement => node instanceof HTMLElement) ?? null;
    if (!el) {
      if (this.customTrigger) this.releaseCustomTrigger();
      return;
    }
    if (this.customTrigger !== el) {
      this.releaseCustomTrigger();
      this.customTrigger = el;
      el.addEventListener("click", this.handleCustomTriggerClick);
      el.addEventListener("keydown", this.handleTriggerKeyDown);
      el.setAttribute("aria-haspopup", "menu");
    }
    this.triggerElement = el;
    this.syncCustomTrigger();
  }

  private releaseCustomTrigger(): void {
    const el = this.customTrigger;
    if (!el) return;
    el.removeEventListener("click", this.handleCustomTriggerClick);
    el.removeEventListener("keydown", this.handleTriggerKeyDown);
    // Forget the trigger, or the next capture sees the same element and skips
    // the listeners this just removed.
    this.customTrigger = null;
    if (this.triggerElement === el) this.triggerElement = null;
  }

  private handleCustomTriggerClick = (): void => {
    if (this.customTrigger?.matches(":disabled, [aria-disabled='true']")) return;
    this.pressTrigger();
  };

  // A press toggles the menu, except one the pointer opened: the press keeps
  // it open until the person closes it.
  private pressTrigger = (): void => {
    if (this.open && this.openedByHover) {
      this.clearHoverTimer();
      this.openedByHover = false;
      return;
    }
    this.setOpen(!this.open);
  };

  // ── open-on hover ──────────────────────────────────────────────────────────
  private hoverOpens(): boolean {
    return String(this.openOn) === "hover" && !this.rect && !this.isInline() && !this.disabled;
  }

  private clearHoverTimer(): void {
    if (this.hoverTimer !== undefined) clearTimeout(this.hoverTimer);
    this.hoverTimer = undefined;
  }

  private handlePointerEnter = (event: PointerEvent): void => {
    if (!this.hoverOpens() || event.pointerType === "touch") return;
    this.clearHoverTimer();
    // Closed, the trigger is the host's only box; open, the pointer coming
    // back over the trigger or the menu only keeps it open.
    if (this.open) return;
    this.hoverTimer = setTimeout(() => {
      this.hoverTimer = undefined;
      if (this.open || !this.hoverOpens()) return;
      this.setOpen(true);
      this.openedByHover = true;
    }, HOVER_OPEN_DELAY);
  };

  private handlePointerLeave = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    this.clearHoverTimer();
    if (!this.open || !this.openedByHover) return;
    this.hoverTimer = setTimeout(() => {
      this.hoverTimer = undefined;
      // Focus the person moved into the menu keeps it open.
      if (this.openedByHover && !this.contains(this.ownerDocument.activeElement)) this.setOpen(false);
    }, HOVER_CLOSE_DELAY);
  };

  private syncCustomTrigger(): void {
    const el = this.customTrigger;
    if (!el) return;
    el.setAttribute("aria-expanded", String(this.open));
    if (this.open) el.setAttribute("aria-controls", this.menuId);
    else el.removeAttribute("aria-controls");
    el.toggleAttribute("data-popup-open", this.visible);
  }

  private resolvedSide(): DropdownMenuSide {
    const side = String(this.side);
    return dropdownMenuSides.includes(side as DropdownMenuSide) ? (side as DropdownMenuSide) : "bottom";
  }

  private anchorPlacement(): AnchorPlacement {
    const side = this.resolvedSide();
    if (side === "top") return "top-start";
    // A side menu opens as a submenu does: its top at its trigger's top.
    if (side === "right") return "right-start";
    if (side === "left") return "left-start";
    return "bottom-start";
  }

  private itemElement(index: number): HTMLElement | undefined {
    return this.host.querySelectorAll<HTMLElement>(".dropdown-menu__item")[index];
  }

  private focusItem(index: number): void {
    requestAnimationFrame(() => {
      this.itemElement(index)?.focus();
    });
  }

  private isChoice(): boolean {
    return String(this.selection) === "single";
  }

  // A link item is clicked, so the browser follows its address; its click
  // handler fires the event and closes the menu. A command is chosen here.
  private activateItem(index: number): void {
    const element = this.itemElement(index);
    if (element instanceof HTMLAnchorElement) element.click();
    else this.selectItem(index);
  }

  // The trigger's focusable control: the trigger itself, or the native button
  // inside the n-button of an icon-only trigger.
  private focusTrigger(): void {
    // Anchored to a rectangle there is no trigger: closing gives focus back.
    if (this.rect) return;
    requestAnimationFrame(() => {
      const trigger = this.triggerElement;
      if (!trigger) return;
      (trigger.matches(TRIGGER_CONTROL) ? trigger : trigger.querySelector<HTMLElement>(TRIGGER_CONTROL))?.focus();
    });
  }

  private moveHighlight(delta: number, focus = true): void {
    this.pointerHighlight = false;
    const enabled = this.enabledIndexes();
    if (!enabled.length) return;
    const currentPosition = Math.max(0, enabled.indexOf(this.highlightedIndex));
    const next = enabled[(currentPosition + delta + enabled.length) % enabled.length];
    this.highlightedIndex = next;
    this.revealHighlight = true;
    if (focus) this.focusItem(next);
  }

  private selectItem(index: number): void {
    const item = this.menuItems()[index];
    if (!item || item.disabled) return;
    const { label, value } = item;
    // Only a choice menu remembers what was chosen; a command leaves no check.
    if (this.isChoice() && !item.href) this.selected = value;
    this.emit<DropdownMenuSelectDetail>("dropdown-menu-select", { value, label });
    // An inline list stays: the composition decides what follows.
    if (this.isInline()) return;
    this.setOpen(false);
    this.focusTrigger();
  }

  // A menu beside its trigger opens with the arrow toward its side, as a
  // submenu does, and the arrow back closes it.
  private sideArrows(): { open: string; back: string } | null {
    const side = this.resolvedSide();
    if (side === "right") return { open: "ArrowRight", back: "ArrowLeft" };
    if (side === "left") return { open: "ArrowLeft", back: "ArrowRight" };
    return null;
  }

  private handleTriggerKeyDown = (event: KeyboardEvent): void => {
    if (!["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key) && event.key !== this.sideArrows()?.open) return;
    if (this.disabled || this.customTrigger?.matches(":disabled, [aria-disabled='true']")) return;
    event.preventDefault();
    this.setOpen(true);
    // The keys take over a menu the pointer opened: it stays.
    this.clearHoverTimer();
    this.openedByHover = false;
    const enabled = this.enabledIndexes();
    const next = event.key === "ArrowUp" ? enabled[enabled.length - 1] ?? 0 : enabled[0] ?? 0;
    this.highlightedIndex = next;
    this.focusItem(next);
  };

  // columns 5: the options stand in rows of five, each group starting a row
  // of its own, in the order the arrows reach them.
  private isGrid(): boolean {
    return String(this.columns) === "5";
  }

  private gridRows(): number[][] {
    const items = this.menuItems();
    const listed = items.map((_item, index) => index).filter((index) => !items[index].footer);
    const rows: number[][] = [];
    for (const run of groupRuns(items, listed)) {
      for (let start = 0; start < run.indexes.length; start += 5) rows.push(run.indexes.slice(start, start + 5));
    }
    const footer = items.map((_item, index) => index).filter((index) => items[index].footer);
    for (let start = 0; start < footer.length; start += 5) rows.push(footer.slice(start, start + 5));
    return rows;
  }

  // A grid's arrows: Right and Left along the reading order (mirrored right
  // to left), Down and Up to the same column one row below or above, the
  // nearest enabled option in that row; at an edge the highlight stays.
  private moveInGrid(key: string): boolean {
    const rtl = getComputedStyle(this.host).direction === "rtl";
    const items = this.menuItems();
    if (key === "ArrowRight" || key === "ArrowLeft") {
      const forward = (key === "ArrowRight") !== rtl;
      const order = this.gridRows().flat().filter((index) => !items[index].disabled);
      const at = order.indexOf(this.highlightedIndex);
      const next = order[at < 0 ? 0 : Math.min(order.length - 1, Math.max(0, at + (forward ? 1 : -1)))];
      if (next === undefined) return true;
      this.highlightedIndex = next;
    } else {
      const rows = this.gridRows();
      const row = rows.findIndex((indexes) => indexes.includes(this.highlightedIndex));
      const column = row < 0 ? 0 : rows[row].indexOf(this.highlightedIndex);
      const target = rows[row + (key === "ArrowDown" ? 1 : -1)];
      if (!target) return true;
      const enabled = target.map((index, position) => ({ index, position })).filter(({ index }) => !items[index].disabled);
      if (!enabled.length) return true;
      const nearest = enabled.reduce((best, entry) => (Math.abs(entry.position - column) < Math.abs(best.position - column) ? entry : best));
      this.highlightedIndex = nearest.index;
    }
    this.pointerHighlight = false;
    this.revealHighlight = true;
    this.focusItem(this.highlightedIndex);
    return true;
  }

  private handleMenuKeyDown = (event: KeyboardEvent): void => {
    if (this.isGrid() && !this.driven() && ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      this.moveInGrid(event.key);
      return;
    }
    if (event.key === "Tab") {
      this.setOpen(false);
    } else if (event.key === "Escape" || (!this.rect && event.key === this.sideArrows()?.back)) {
      event.preventDefault();
      this.setOpen(false);
      this.focusTrigger();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      this.moveHighlight(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.moveHighlight(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      const first = this.enabledIndexes()[0] ?? 0;
      this.highlightedIndex = first;
      this.focusItem(first);
    } else if (event.key === "End") {
      event.preventDefault();
      const enabled = this.enabledIndexes();
      const last = enabled[enabled.length - 1] ?? 0;
      this.highlightedIndex = last;
      this.focusItem(last);
    } else if (event.key === "Enter" || event.key === " ") {
      // A link keeps Enter, so Cmd or Ctrl still opens a new tab; Space,
      // which a link ignores, clicks it.
      if (this.itemElement(this.highlightedIndex) instanceof HTMLAnchorElement) {
        if (event.key === " ") {
          event.preventDefault();
          this.activateItem(this.highlightedIndex);
        }
        return;
      }
      event.preventDefault();
      this.selectItem(this.highlightedIndex);
    }
  };

  private handleLinkClick(event: MouseEvent, index: number): void {
    const item = this.menuItems()[index];
    if (!item || item.disabled) {
      event.preventDefault();
      return;
    }
    this.selectItem(index);
  }

  private renderTrigger(customTrigger: Node[], open: "" | undefined) {
    if (customTrigger.length) return customTrigger;
    if (this.rect) return nothing;
    const controls = this.open ? this.menuId : undefined;
    // icon: the trigger is the icon-only transparent Button at size 14 (a 32px
    // frame), named by label.
    if (this.icon) {
      return html`<n-button class="dropdown-menu__trigger-button" slots="icon-only" icon=${this.icon} surface="transparent" size="14" label=${this.label} ?disabled=${this.disabled} aria-haspopup="menu" aria-expanded=${String(this.open)} aria-controls=${ifDefined(controls)} data-popup-open=${ifDefined(open)} ${ref(this.setTriggerElement)} @click=${this.pressTrigger} @keydown=${this.handleTriggerKeyDown}></n-button>`;
    }
    // compactIcon in a vertical Toolbar: the icon-only transparent Button the
    // rail's other controls are, sized by the rail's size context.
    if (this.compact()) {
      return html`<n-button class="dropdown-menu__trigger-button" slots="icon-only" icon=${this.compactIcon} surface="transparent" shape="rectangle" label=${this.label} ?disabled=${this.disabled} aria-haspopup="menu" aria-expanded=${String(this.open)} aria-controls=${ifDefined(controls)} data-popup-open=${ifDefined(open)} ${ref(this.setTriggerElement)} @click=${this.pressTrigger} @keydown=${this.handleTriggerKeyDown}></n-button>`;
    }
    return html`<button class="dropdown-menu__trigger" type="button" ?disabled=${this.disabled} aria-haspopup="menu" aria-expanded=${String(this.open)} aria-controls=${ifDefined(controls)} data-popup-open=${ifDefined(open)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} ${ref(this.setTriggerElement)} @click=${this.pressTrigger} @keydown=${this.handleTriggerKeyDown}><span class="dropdown-menu__trigger-label">${this.label}</span><span class="icon dropdown-menu__indicator" aria-hidden="true">chevron_right</span></button>`;
  }

  // A labelled trigger with a compactIcon stands as its glyph alone in a
  // vertical Toolbar's rail; a vertical Toolbar never overflows, so it is
  // never in the panel behind More. The Toolbar renders its menus again when
  // its direction changes.
  private compact(): boolean {
    return Boolean(this.compactIcon) && this.closest("n-toolbar")?.getAttribute("orientation") === "vertical";
  }

  render() {
    const items = this.menuItems();
    const slots = resolveContentSlots(this.slots, MENU_CONTENT_SLOTS);
    const side = this.resolvedSide();
    const surface = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface);
    const open = this.visible ? "" : undefined;
    const customTrigger = this.slotted("trigger");
    const trigger = customTrigger.length ? "slot" : this.rect ? "rect" : this.icon || this.compact() ? "icon" : undefined;
    // Driven by a field (anchored to a rectangle, or inline), focus stays in
    // the field: the list is a listbox whose options take no focus, and the
    // field points at the highlighted one (syncTextPointer).
    const inline = this.isInline();
    const listbox = this.driven();
    // An empty position style leaves the positioner without a style attribute.
    const positionStyle = Object.keys(this.positionStyle).length ? styleMap(this.positionStyle) : nothing;

    // Items are commands; selection="single" makes them one choice, announced
    // through menuitemradio and aria-checked. A link is always a command.
    const choice = this.isChoice();
    const menuItems = items.map((item, index) => {
      const value = item.value;
      const itemDisabled = Boolean(item.disabled);
      const radio = choice && !item.href;
      const checked = radio && value === this.selected;
      const descriptionId = `${this.menuId}-${index}-description`;
      const describedBy = ifDefined(item.description && (slots?.includes("description") ?? true) ? descriptionId : undefined);
      const optionId = ifDefined(listbox ? `${this.menuId}-option-${index}` : undefined);
      const optionSelected = ifDefined(listbox ? String(this.highlightedIndex === index && !itemDisabled) : undefined);
      const tabIndex = !listbox && this.open && this.highlightedIndex === index ? 0 : -1;
      // The pointer highlights a row only when it really moves over it: a
      // list that scrolls, or a popup that opens, under a resting pointer
      // brings a row under it with no movement, and the keys' highlight
      // stays where the keys put it (WCAG 2.1.1).
      const highlight = (event: PointerEvent) => {
        if (!this.pointerMoved(event) || itemDisabled) return;
        if (this.highlightedIndex === index && this.pointerHighlight) return;
        this.highlightedIndex = index;
        this.pointerHighlight = true;
      };
      const content = html`${menuItemContent("dropdown-menu", item, slots, descriptionId, this.shortcutSurface === "transparent" ? "transparent" : "filled")}${checked ? html`<span class="icon dropdown-menu__item-indicator" aria-hidden="true">check</span>` : nothing}`;
      if (item.href) {
        return html`<a class="dropdown-menu__item" data-value=${value} role=${listbox ? "option" : "menuitem"} id=${optionId} aria-selected=${optionSelected} href=${ifDefined(itemDisabled ? undefined : item.href)} data-slots=${ifDefined(slots?.join(" "))} aria-label=${item.label} aria-describedby=${describedBy} data-variant=${ifDefined(item.destructive ? "destructive" : undefined)} tabindex=${tabIndex} aria-disabled=${ifDefined(itemDisabled ? "true" : undefined)} data-disabled=${ifDefined(itemDisabled ? "" : undefined)} data-highlighted=${ifDefined(this.highlightedIndex === index ? "" : undefined)} @pointermove=${highlight} @click=${(event: MouseEvent) => this.handleLinkClick(event, index)}>${content}</a>`;
      }
      return html`<button class="dropdown-menu__item" type="button" data-value=${value} role=${listbox ? "option" : radio ? "menuitemradio" : "menuitem"} id=${optionId} aria-selected=${optionSelected} aria-checked=${ifDefined(radio && !listbox ? String(checked) : undefined)} aria-current=${ifDefined(radio && listbox && checked ? "true" : undefined)} data-slots=${ifDefined(slots?.join(" "))} aria-label=${item.label} aria-describedby=${describedBy} data-variant=${ifDefined(item.destructive ? "destructive" : undefined)} tabindex=${tabIndex} ?disabled=${itemDisabled} aria-disabled=${ifDefined(itemDisabled ? "true" : undefined)} data-disabled=${ifDefined(itemDisabled ? "" : undefined)} data-highlighted=${ifDefined(this.highlightedIndex === index ? "" : undefined)} data-selected=${ifDefined(checked ? "" : undefined)} @pointermove=${highlight} @click=${() => this.selectItem(index)}>${content}</button>`;
    });

    const sections = items.some((item) => item.group || item.footer || item.separator);
    // inline: the listbox stands where the menu stands, with no trigger and no
    // popup surface; the composition around it paints the panel.
    if (inline) {
      const flat = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, "transparent");
      return html`<div class="dropdown-menu" data-layout="inline"><div class="dropdown-menu__popup" data-layout="inline" data-container-surface=${flat["data-container-surface"]} ?data-sections=${sections} id=${this.menuId} role="listbox" aria-label=${ifDefined(this.label || undefined)} ?data-pointer=${this.pointerHighlight} @keydown=${this.handleMenuKeyDown}>${sections ? this.renderSections(items, menuItems) : menuItems}</div></div>`;
    }
    return html`<div class="dropdown-menu" data-open=${ifDefined(open)} data-side=${side} data-trigger=${ifDefined(trigger)}>${this.renderTrigger(customTrigger, open)}<div class="dropdown-menu__positioner" popover="manual" data-open=${ifDefined(open)} data-side=${side} style=${positionStyle}><div class="dropdown-menu__popup" data-container-surface=${surface["data-container-surface"]} data-surface=${ifDefined(surface["data-surface"])} data-side=${side} data-width=${ifDefined(this.width === "190" || this.width === "220" || this.width === "324" ? this.width : undefined)} data-columns=${ifDefined(this.isGrid() ? "5" : undefined)} ?data-sections=${sections} ?data-pointer=${listbox && this.pointerHighlight} id=${this.menuId} role=${listbox ? "listbox" : "menu"} aria-label=${ifDefined(listbox ? this.label || undefined : undefined)} @keydown=${this.handleMenuKeyDown}>${sections ? this.renderSections(items, menuItems) : menuItems}</div></div></div>`;
  }

  // group and footer: a scrolling list of groups, each a role=group named by
  // its heading with a separator before it, then the footer options below a
  // separator. Group and footer wrappers own no option: the options stay the
  // menu's (or the listbox's) own, in the order the arrows reach them.
  private renderSections(items: readonly ResolvedMenuContentOption[], rendered: readonly unknown[]) {
    const indexes = items.map((_item, index) => index);
    const listed = indexes.filter((index) => !items[index].footer);
    const footer = indexes.filter((index) => items[index].footer);
    const separator = html`<div class="dropdown-menu__separator" aria-hidden="true"></div>`;
    const groups = groupRuns(items, listed).map((run, position) => {
      const before = position > 0 ? separator : nothing;
      const options = run.indexes.map((index) => rendered[index]);
      // A section without a heading still stands together, so a gap between
      // sections never reaches between its rows.
      if (!run.group) return html`${before}<div class="dropdown-menu__group" role="presentation">${options}</div>`;
      const headingId = `${this.menuId}-group-${position}`;
      return html`${before}<div class="dropdown-menu__group" role="group" aria-labelledby=${headingId}><div class="dropdown-menu__label" id=${headingId}>${run.group}</div>${options}</div>`;
    });
    const list = listed.length ? html`<div class="dropdown-menu__list" role="presentation">${groups}</div>` : nothing;
    const end = footer.length ? html`${listed.length ? separator : nothing}<div class="dropdown-menu__footer" role="presentation">${footer.map((index) => rendered[index])}</div>` : nothing;
    return html`${list}${end}`;
  }
}
