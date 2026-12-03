import { html, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { clientRect, createRailPositioner, scrollportFor, spacingInset, visibleRectFor, type InlineExtent, type RailEdge, type RailReference } from "./rail-position";
import { nearestIndex, READING_LINE_TOLERANCE, selectCurrentSection, solvePanelPlacement } from "./rail-geometry";
import { resolveContentSlots } from "../axes/content-slots";

import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, resolveContainerStyle, type ContainerStyle } from "../../capabilities/surface/container-style";

/** Like List, the navigation List and rail panel default to the line-only container. */
const TABLE_OF_CONTENTS_SURFACE_DEFAULT: ContainerStyle = "outlined";
import { defineSurfaceValues } from "../axes/surface";

const TABLE_OF_CONTENTS_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "avatar", "start-tag", "end-tag", "meta"],
  defaults: ["label"],
  required: ["label"],
  exclusive: [["start-icon", "avatar", "start-tag"], ["end-icon", "end-tag", "meta"]],
} as const;

const TABLE_OF_CONTENTS_LIST_ITEM_SURFACES = defineSurfaceValues(["filled", "outlined", "transparent"]);
const TABLE_OF_CONTENTS_APPEARANCES = ["neutral", "brand"] as const;
const TABLE_OF_CONTENTS_MODES = ["list", "rail"] as const;
const TABLE_OF_CONTENTS_PANELS = ["single", "all"] as const;
const TABLE_OF_CONTENTS_POSITIONS = ["viewport-left", "viewport-right", "content-left", "content-right"] as const;
/** In the page flow, held at the block start of its scrollport while the content beside it scrolls. */
const TABLE_OF_CONTENTS_STICKY = "sticky";
/** How far a finger on the rail travels, in CSS pixels, before a tap becomes a scrub. */
const TABLE_OF_CONTENTS_TAP_SLOP = 6;
const TABLE_OF_CONTENTS_LIST_SIZES = ["14", "16", "18"] as const;
const TABLE_OF_CONTENTS_LIST_CONTENT_SIZE = {
  address: "g16/label:12",
  baseSize: "16",
  overflow: "clamp",
  gap: { "14": "14", "16": "16", "18": "20" },
} as const;
const TABLE_OF_CONTENTS_RADII = ["0", "8", "16", "800"] as const;

type TableOfContentsListItemSurface = (typeof TABLE_OF_CONTENTS_LIST_ITEM_SURFACES)[number];
type TableOfContentsAppearance = (typeof TABLE_OF_CONTENTS_APPEARANCES)[number];
type TableOfContentsMode = (typeof TABLE_OF_CONTENTS_MODES)[number];
type TableOfContentsPanel = (typeof TABLE_OF_CONTENTS_PANELS)[number];
type TableOfContentsPosition = (typeof TABLE_OF_CONTENTS_POSITIONS)[number];
type TableOfContentsListSize = (typeof TABLE_OF_CONTENTS_LIST_SIZES)[number];
type TableOfContentsBorderRadius = (typeof TABLE_OF_CONTENTS_RADII)[number];

const TABLE_OF_CONTENTS_LIST_ATTRS_DEFAULT = "class=\"table-of-contents__list\" label=\"On this page\" size=\"16\" emphasis=\"dim1\" border-radius=\"16\" start-accessory-vertical-align=\"center\" end-accessory-vertical-align=\"center\" surface=\"outlined\" divider-style=\"none\"";
const TABLE_OF_CONTENTS_LIST_ATTRS_NO_FRAME = "class=\"table-of-contents__list\" label=\"On this page\" size=\"16\" emphasis=\"dim1\" border-radius=\"16\" start-accessory-vertical-align=\"center\" end-accessory-vertical-align=\"center\" surface=\"transparent\" divider-style=\"none\"";
const TABLE_OF_CONTENTS_LIST_ATTRS_SIZE_14 = "class=\"table-of-contents__list\" label=\"On this page\" size=\"14\" emphasis=\"dim1\" border-radius=\"16\" start-accessory-vertical-align=\"center\" end-accessory-vertical-align=\"center\" surface=\"transparent\" divider-style=\"none\"";
const TABLE_OF_CONTENTS_LIST_ATTRS_SIZE_18 = "class=\"table-of-contents__list\" label=\"On this page\" size=\"18\" emphasis=\"dim1\" border-radius=\"16\" start-accessory-vertical-align=\"center\" end-accessory-vertical-align=\"center\" surface=\"transparent\" divider-style=\"none\"";
const TABLE_OF_CONTENTS_LIST_ATTRS_FILLED = "class=\"table-of-contents__list\" label=\"On this page\" size=\"16\" emphasis=\"dim1\" border-radius=\"16\" start-accessory-vertical-align=\"center\" end-accessory-vertical-align=\"center\" surface=\"transparent\" divider-style=\"none\"";
const TABLE_OF_CONTENTS_LIST_ATTRS_ICON = "class=\"table-of-contents__list\" label=\"On this page\" size=\"16\" emphasis=\"dim1\" border-radius=\"16\" start-accessory-vertical-align=\"center\" end-accessory-vertical-align=\"center\" surface=\"transparent\" divider-style=\"none\"";
const TABLE_OF_CONTENTS_LIST_ATTRS_FRAMED = "class=\"table-of-contents__list\" label=\"On this page\" size=\"16\" emphasis=\"dim1\" border-radius=\"0\" start-accessory-vertical-align=\"center\" end-accessory-vertical-align=\"center\" surface=\"outlined\" divider-style=\"none\"";
const TABLE_OF_CONTENTS_LIST_ATTRS_RAIL = "class=\"table-of-contents__list\" label=\"On this page\" size=\"14\" emphasis=\"dim1\" border-radius=\"16\" start-accessory-vertical-align=\"center\" end-accessory-vertical-align=\"center\" surface=\"outlined\" divider-style=\"none\"";

const TABLE_OF_CONTENTS_ROWS_KEYBOARD = "<a class=\"table-of-contents__link list__item\" href=\"#usage\"><span class=\"list__item-label\">Usage</span></a>\n    <a class=\"table-of-contents__link list__item is-current\" href=\"#keyboard-navigation\" aria-current=\"location\"><span class=\"list__item-label\">Keyboard navigation</span></a>\n    <a class=\"table-of-contents__link list__item\" href=\"#labeling-elements\"><span class=\"list__item-label\">Labeling elements</span></a>";
const TABLE_OF_CONTENTS_ROWS_STRUCTURE = "<a class=\"table-of-contents__link list__item\" href=\"#usage\"><span class=\"list__item-label\">Usage</span></a>\n    <a class=\"table-of-contents__link list__item is-current\" href=\"#anatomy\" aria-current=\"location\"><span class=\"list__item-label\">Anatomy</span></a>\n    <a class=\"table-of-contents__link list__item\" href=\"#full-width-dividers\"><span class=\"list__item-label\">Full-width dividers</span></a>\n    <a class=\"table-of-contents__link list__item\" href=\"#inset-dividers\"><span class=\"list__item-label\">Inset dividers</span></a>";
const TABLE_OF_CONTENTS_ROWS_FILLED = "<a class=\"table-of-contents__link list__item\" href=\"#usage\"><span class=\"list__item-label\">Usage</span></a>\n    <a class=\"table-of-contents__link list__item\" href=\"#anatomy\"><span class=\"list__item-label\">Anatomy</span></a>\n    <a class=\"table-of-contents__link list__item is-current\" href=\"#full-width-dividers\" aria-current=\"location\"><span class=\"list__item-label\">Full-width dividers</span></a>\n    <a class=\"table-of-contents__link list__item\" href=\"#inset-dividers\"><span class=\"list__item-label\">Inset dividers</span></a>";
const TABLE_OF_CONTENTS_ROWS_NESTED = "<a class=\"table-of-contents__link list__item\" href=\"#usage\"><span class=\"list__item-label\">Usage</span></a>\n    <a class=\"table-of-contents__link list__item\" href=\"#anatomy\"><span class=\"list__item-label\">Anatomy</span></a>\n    <a class=\"table-of-contents__link list__item\" href=\"#types\"><span class=\"list__item-label\">Types</span></a>\n    <a class=\"table-of-contents__link table-of-contents__link-sub list__item is-current\" href=\"#types-inset\" aria-current=\"location\"><span class=\"list__item-label\">Inset dividers</span></a>\n    <a class=\"table-of-contents__link table-of-contents__link-sub list__item\" href=\"#types-vertical\"><span class=\"list__item-label\">Vertical divider</span></a>";
const TABLE_OF_CONTENTS_ROWS_ICON = "<a class=\"table-of-contents__link list__item\" href=\"#usage\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">article</span><span class=\"list__item-label\">Usage</span></a>\n    <a class=\"table-of-contents__link list__item is-current\" href=\"#anatomy\" aria-current=\"location\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">account_tree</span><span class=\"list__item-label\">Anatomy</span></a>\n    <a class=\"table-of-contents__link list__item\" href=\"#examples\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">view_list</span><span class=\"list__item-label\">Examples</span></a>";
const TABLE_OF_CONTENTS_LIST_STRUCTURE = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_DEFAULT + ">\n    " + TABLE_OF_CONTENTS_ROWS_STRUCTURE + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_STRUCTURE_NO_FRAME = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_NO_FRAME + ">\n    " + TABLE_OF_CONTENTS_ROWS_STRUCTURE + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_STRUCTURE_NO_FRAME_BRAND = "<n-list appearance=\"brand\" " + TABLE_OF_CONTENTS_LIST_ATTRS_NO_FRAME + ">\n    " + TABLE_OF_CONTENTS_ROWS_STRUCTURE + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_FILLED = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_FILLED + ">\n    " + TABLE_OF_CONTENTS_ROWS_FILLED + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_NESTED = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_NO_FRAME + ">\n    " + TABLE_OF_CONTENTS_ROWS_NESTED + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_ICON = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_ICON + ">\n    " + TABLE_OF_CONTENTS_ROWS_ICON + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_FRAMED = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_FRAMED + ">\n    " + TABLE_OF_CONTENTS_ROWS_KEYBOARD + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_SIZE_14 = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_SIZE_14 + ">\n    " + TABLE_OF_CONTENTS_ROWS_KEYBOARD + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_SIZE_18 = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_SIZE_18 + ">\n    " + TABLE_OF_CONTENTS_ROWS_KEYBOARD + "\n  </n-list>";
const TABLE_OF_CONTENTS_LIST_RAIL = "<n-list " + TABLE_OF_CONTENTS_LIST_ATTRS_RAIL + ">\n    " + TABLE_OF_CONTENTS_ROWS_FILLED + "\n  </n-list>";
// position=sticky in a scrolling frame: the list stays beside the sections
// while they scroll and marks the one being read.
const TABLE_OF_CONTENTS_STICKY_EXAMPLE =
  "<div class=\"toc-sticky-example\" role=\"region\" aria-label=\"Settings, scrolling\" tabindex=\"0\">" +
  "<n-table-of-contents label=\"Settings sections\" mode=\"list\" surface=\"transparent\" position=\"sticky\">" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-sticky-general\"><span class=\"list__item-label\">General</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-sticky-notifications\"><span class=\"list__item-label\">Notifications</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-sticky-security\"><span class=\"list__item-label\">Security</span></a>" +
  "</n-table-of-contents>" +
  "<div class=\"toc-sticky-example__sections\">" +
  "<section class=\"toc-sticky-example__section\" id=\"toc-sticky-general\"><p class=\"typography-title-16\">General</p><p class=\"typography-body-14\">The workspace name, its address and its language.</p></section>" +
  "<section class=\"toc-sticky-example__section\" id=\"toc-sticky-notifications\"><p class=\"typography-title-16\">Notifications</p><p class=\"typography-body-14\">What the workspace sends, and to whom.</p></section>" +
  "<section class=\"toc-sticky-example__section\" id=\"toc-sticky-security\"><p class=\"typography-title-16\">Security</p><p class=\"typography-body-14\">Sign in, sessions and the keys the workspace trusts.</p></section>" +
  "</div></div>";
// lines beside a long text in a frame that scrolls. The product places the
// outline (sticky at the frame's end); each link points at a real heading, and
// the heading's level (h2, h3, h4) sets its line's width.
const TABLE_OF_CONTENTS_LINES_ARTICLE =
  "<h2 class=\"typography-title-20\" id=\"toc-lines-start\">Before you start</h2><p class=\"typography-body-14\">A workspace holds your pages, the people who write them and the places they are published.</p>" +
  "<h3 class=\"typography-title-16\" id=\"toc-lines-account\">Your account</h3><p class=\"typography-body-14\">Sign in with the address your team invited. The first page you open is the workspace's home.</p>" +
  "<h4 class=\"typography-title-14\" id=\"toc-lines-roles\">Roles and access</h4><p class=\"typography-body-14\">Writers draft and edit; editors also publish. An owner adds people and decides what each one may change.</p>" +
  "<h3 class=\"typography-title-16\" id=\"toc-lines-workspace\">Your workspace</h3><p class=\"typography-body-14\">The sidebar lists every page you can open, grouped by section, with the ones you visit most at the top.</p>" +
  "<h2 class=\"typography-title-20\" id=\"toc-lines-writing\">Writing a page</h2><p class=\"typography-body-14\">A page is a title and a column of blocks. Type to add text; type a slash to choose another kind of block.</p>" +
  "<h3 class=\"typography-title-16\" id=\"toc-lines-blocks\">Blocks</h3><p class=\"typography-body-14\">Each paragraph, heading, list, image and quote is a block you can move, turn into another kind or delete.</p>" +
  "<h4 class=\"typography-title-14\" id=\"toc-lines-headings\">Headings</h4><p class=\"typography-body-14\">Three heading levels give a long page its shape. The outline at the edge of the page draws one line for each.</p>" +
  "<h4 class=\"typography-title-14\" id=\"toc-lines-lists\">Lists</h4><p class=\"typography-body-14\">Bulleted, numbered and to-do lists nest when you indent an item under the one before it.</p>" +
  "<h3 class=\"typography-title-16\" id=\"toc-lines-links\">Links between pages</h3><p class=\"typography-body-14\">Link a word to another page, or to a heading on this one, so a reader can follow the thought.</p>" +
  "<h2 class=\"typography-title-20\" id=\"toc-lines-publishing\">Publishing</h2><p class=\"typography-body-14\">Publish when the page is ready. Readers see the published page; your later edits stay drafts until you publish again.</p>" +
  "<p class=\"typography-body-14\">That is the whole guide. Scroll back up, or point at the lines to jump to a section.</p>";
const TABLE_OF_CONTENTS_LINES_ROWS =
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-start\"><span class=\"list__item-label\">Before you start</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-account\"><span class=\"list__item-label\">Your account</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-roles\"><span class=\"list__item-label\">Roles and access</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-workspace\"><span class=\"list__item-label\">Your workspace</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-writing\"><span class=\"list__item-label\">Writing a page</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-blocks\"><span class=\"list__item-label\">Blocks</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-headings\"><span class=\"list__item-label\">Headings</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-lists\"><span class=\"list__item-label\">Lists</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-links\"><span class=\"list__item-label\">Links between pages</span></a>" +
  "<a class=\"table-of-contents__link list__item\" href=\"#toc-lines-publishing\"><span class=\"list__item-label\">Publishing</span></a>";
const TABLE_OF_CONTENTS_LINES_EXAMPLE =
  "<div class=\"toc-lines-example\" role=\"region\" aria-label=\"Guide, scrolling\" tabindex=\"0\"><article class=\"toc-lines-example__article\">" + TABLE_OF_CONTENTS_LINES_ARTICLE + "</article>" +
  "<n-table-of-contents label=\"On this page\" mode=\"rail\" lines surface=\"elevated\">" + TABLE_OF_CONTENTS_LINES_ROWS + "</n-table-of-contents></div>";
const TABLE_OF_CONTENTS_LINES_ONE_EXAMPLE =
  "<div class=\"toc-lines-example toc-lines-example--short\" role=\"region\" aria-label=\"Note with one heading\" tabindex=\"0\"><article class=\"toc-lines-example__article\">" +
  "<h2 class=\"typography-title-20\" id=\"toc-lines-one-summary\">Summary</h2><p class=\"typography-body-14\">One heading draws one line.</p>" +
  "<p class=\"typography-body-14\">The rest of the note is plain text, so the outline has nothing more to draw.</p></article>" +
  "<n-table-of-contents label=\"On this page\" mode=\"rail\" lines surface=\"elevated\"><a class=\"table-of-contents__link list__item\" href=\"#toc-lines-one-summary\"><span class=\"list__item-label\">Summary</span></a></n-table-of-contents></div>";
const TABLE_OF_CONTENTS_LINES_NONE_EXAMPLE =
  "<div class=\"toc-lines-example toc-lines-example--short\" role=\"region\" aria-label=\"Note without headings\" tabindex=\"0\"><article class=\"toc-lines-example__article\">" +
  "<p class=\"typography-body-14\">A note without headings: the outline draws nothing and is not in the tab order.</p></article>" +
  "<n-table-of-contents label=\"On this page\" mode=\"rail\" lines surface=\"elevated\"></n-table-of-contents></div>";

const tableOfContentsRecipe = defineRecipe({
  name: "Table of Contents",
  slug: "table-of-contents",
  reconciliation: {
    signals: ["table-of-contents", "tableofcontents", "toc", "on-this-page", "article-outline"],
  },
  tag: "n-table-of-contents",
  description: "In-page navigation composed from the List component.",
  version: "7.0.0",
  source: "src/components/table-of-contents/table-of-contents.recipe.ts",
  previewCustomElement: true,
  livePreview: { adapter: "table-of-contents" },
  catalogTags: ["list component"],
  summary:
    "In-page navigation landmark for docs pages. Native examples compose n-list directly; Web Component renders an internal nav and wraps anchor rows in n-list so row rhythm, emphasis, surface, and icon stay owned by List while rows use the List label shape. listItemSurface names the current and hover treatment for each List item; surface uses the same outlined, elevated, and transparent treatments as menus and panels. Row dividers stay off by design.",
  previewGroupOrder: ["Mode", "Position", "Surface", "List Item Surface", "List Size", "List Slots", "Structure"],
  previewCss: `
.preview-table :where(.data-table__preview-items, .data-table__preview-items):has(> :is(n-table-of-contents, .table-of-contents)) {
  inline-size: min(var(--container-full), var(--container-480));
}
[data-playground-id="table-of-contents-playground"] .recipe-playground-preview {
  inline-size: min(var(--container-full), var(--container-1200));
}
.preview-table .data-table__preview-items > n-table-of-contents[mode="rail"] {
  margin-inline-start: auto;
}
.data-table--preview > tbody > tr:has(:is(n-table-of-contents, .table-of-contents)) {
  block-size: var(--container-400);
}
[data-playground-id="table-of-contents-playground"] .recipe-playground-preview {
  min-block-size: var(--container-400);
}
[data-playground-id="table-of-contents-playground"] .playground__viewport {
  aspect-ratio: 3 / 2;
  min-block-size: var(--dimension-0);
  overflow: auto;
}
[data-playground-id="table-of-contents-playground"] .playground__stage {
  min-block-size: var(--dimension-0);
  place-items: start center;
}
.toc-playground-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(var(--track-96), var(--track-240));
  align-items: start;
  gap: var(--spacing-32);
  inline-size: min(var(--container-full), var(--container-1200));
  margin-inline: auto;
}
.toc-playground-article {
  grid-column: 1 / -1;
  inline-size: min(var(--container-full), var(--container-720));
  min-inline-size: var(--dimension-0);
  max-inline-size: var(--container-720);
  justify-self: center;
}
.toc-playground-layout > n-table-of-contents {
  grid-column: 2;
  grid-row: 1;
  min-inline-size: var(--dimension-0);
}
.toc-sticky-example {
  display: flex;
  align-items: start;
  gap: var(--spacing-32);
  inline-size: var(--container-full);
  block-size: var(--container-280);
  overflow-y: auto;
  padding: var(--spacing-8);
}
.toc-sticky-example__sections {
  display: grid;
  flex: 1 1 var(--container-240);
  gap: var(--spacing-48);
  min-inline-size: var(--dimension-0);
}
.toc-sticky-example__section {
  display: grid;
  align-content: start;
  gap: var(--spacing-8);
  min-block-size: var(--container-240);
}
.toc-lines-example {
  display: grid;
  grid-template-columns: minmax(0, var(--track-1fr)) var(--track-56);
  align-items: start;
  inline-size: var(--container-full);
  block-size: var(--container-400);
  overflow-y: auto;
  scroll-padding-top: var(--spacing-16);
}
.toc-lines-example--short {
  block-size: var(--container-240);
}
.toc-lines-example__article {
  grid-column: 1;
  grid-row: 1;
  display: grid;
  align-content: start;
  gap: var(--spacing-8);
  inline-size: min(var(--container-full), var(--container-480));
  justify-self: center;
  padding-block-start: var(--spacing-16);
  padding-block-end: var(--spacing-320);
  padding-inline-start: var(--spacing-24);
  padding-inline-end: var(--spacing-24);
}
.toc-lines-example--short .toc-lines-example__article {
  padding-block-end: var(--spacing-24);
}
.toc-lines-example__article :is(h2, h3, h4, p) {
  margin: var(--spacing-0);
}
.toc-lines-example__article :is(h2, h3, h4) {
  margin-block-start: var(--spacing-16);
  color: var(--foreground-default);
}
.toc-lines-example__article > :first-child {
  margin-block-start: var(--spacing-0);
}
.toc-lines-example__article p {
  color: var(--foreground-dim1);
}
.toc-lines-example > n-table-of-contents {
  grid-column: 2;
  grid-row: 1;
  position: sticky;
  inset-block-start: var(--spacing-16);
}
  `,
  props: [
    { name: "slots", type: "string", default: "", description: "Select row content such as start-icon, end-icon, avatar, tags, and meta. List positions selected start-side and end-side content automatically. The navigation landmark name is independent. Blank or omitted slots preserves authored row content." },
    {
      name: "surface",
      attribute: "surface",
      type: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
      default: "outlined",
      description: "Container surface for the internal List and the rail panel. outlined (default) uses a border, elevated uses a quiet border and soft shadow, and transparent removes background, border, and shadow. Placement and item styling are independent.",
    },
    {
      name: "label",
      type: "string",
      default: "On this page",
      description: "Accessible name for the navigation landmark and internal List group.",
    },
    {
      name: "mode",
      type: ["list", "rail"],
      default: "rail",
      description: "Display mode. list shows the List rows directly; rail keeps one compact tick per section beside a panel. Each tick is a link to its section, and the panel shows the section being explored.",
    },
    {
      name: "panel",
      type: ["single", "all"],
      default: "all",
      description: "Rail mode only. Panel content while the pointer explores the rail. single (Single section) shows the title of the explored section; all (All sections) shows every section link at its natural height, with the explored row aligned to its tick. A finger sliding along the rail explores it the same way. Keyboard focus and a tap always open all sections so every link stays reachable.",
    },
    {
      name: "lines",
      type: "boolean",
      default: false,
      description: "Rail mode only. Draws the rail as a page outline, at Notion's measured sizes: one 2px line per section, 12 apart, in a 56 column, each line as wide as its heading's level (16, 12, 8 for the shallowest heading the links point to and the two under it), their ends 20 from the column's end; the current section's line is stronger and glows. Pointing at the lines, or Enter or Space on them, opens every section link in a 232 panel over the lines (13px rows, indented 12 per level), and Enter or Space also moves focus to the current section's link. A link followed with the keyboard moves focus to its heading. panel does not apply. Without links nothing is drawn.",
    },
    {
      name: "position",
      type: ["viewport-left", "viewport-right", "content-left", "content-right", "sticky"],
      default: "",
      description: "Rail placement reference and edge. viewport-left and viewport-right sit inside the visible scrollport edge (the browser viewport, or the nearest scroll container). content-left and content-right sit --spacing-32 outside the edge of the content the links point to: the widest block of the Content Layout when the sections live in one (a full lane excepted, since it runs edge to edge), otherwise the element that contains every linked section. Every value keeps the navigation vertically centred in the visible scrollport while the page scrolls, in both rail and list mode; an anchored list narrows to the space beside the content. A content rail never covers the content, wide media included: it narrows to the margin beside the content, and a margin narrower than its resting tick column hides it. sticky (list mode; a rail takes an anchored position) keeps the navigation in the page flow where it stands beside the content, and holds it at the block start of its scrolling region (below the region's scroll-padding-top) while the content scrolls; it is never taller than the visible part of that region, and its List scrolls inside itself when it would be. Where the content stands under or over it (a narrow container wraps it), it scrolls away with the content as in normal flow. Omit it to keep the navigation in normal page flow.",
    },
    {
      name: "listItemSurface",
      attribute: "list-item-surface",
      type: ["filled", "outlined", "transparent"],
      default: "filled",
      description: "Current and hover treatment for each List item: filled background, outlined keyline, or transparent, where the text alone shows it.",
    },
    {
      name: "appearance",
      type: ["neutral", "brand"],
      default: "neutral",
      description: "Hover and current treatment appearance for List items. Neutral uses the dim/state ramp; brand uses the scope-swapped Brand hover plane (--state-hover-background) with brand ink and a brand-primary current edge.",
    },
    {
      name: "borderRadius",
      attribute: "border-radius",
      type: ["0", "8", "16", "800"],
      default: "",
      description: "Border radius for each Table of Contents List item. Omitted follows size: 14 uses 6, while 16 and 18 use 8. An explicit value overrides the size default; 0 is square, 8 and 16 are rounded, and 800 makes a capsule shape. Multiline labels grow inside the row without clipping; 8 is recommended for dense two- or three-line labels. The value is forwarded to the internal List as border-radius; it does not set the parent nav or expanded Rail panel radius.",
    },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size in pixels. Padding, internal spacing, and related anatomy follow the selected size. An omitted size follows the nearest size context, else 16; the internal List always reads the Table of Contents context." },
    {
      name: "animation",
      type: "boolean",
      default: true,
      description: "Uses standard motion for the current marker and rail panel where supported. Set false to disable component motion; reduced-motion preferences still collapse semantic motion safely.",
    },
  ],
  // panel only changes the rail; list mode always shows every link.
  axisVisibleWhen: {
    panel: { axis: "mode", values: ["rail"] },
  },
  contentSlots: TABLE_OF_CONTENTS_CONTENT_SLOTS,
  variants: {
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    mode: ["list", "rail"],
    panel: ["single", "all"],
    position: ["viewport-left", "viewport-right", "content-left", "content-right", "sticky"],
    listItemSurface: ["filled", "outlined", "transparent"],
    appearance: ["neutral", "brand"],
    borderRadius: [...TABLE_OF_CONTENTS_RADII],
    size: ["14", "16", "18"],
  },
  sizeRelations: {
    "axis": "size",
    "anchor": "listForward",
    compositions: {
      listContent: TABLE_OF_CONTENTS_LIST_CONTENT_SIZE,
    },
    "relations": {
      rectangleRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Default rectangular corners follow size; explicit radius overrides retain their selected geometry.",
      },
      "listForward": {
        "kind": "component-size",
        "resolution": "inherit",
        "family": "list.size",
        "progression": "strict",
        "values": {
          "14": "14",
          "16": "16",
          "18": "18"
        },
        note: "The internal List reads the Table of Contents size context (its explicit size or the nearest region); no size is forwarded.",
      }
    },
    "invariants": {
      "activationTarget": "--target-size-32"
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the table of contents: its internal List rows, the default row radius, and the frame, rail and preview corners",
      markers: ['.table-of-contents[data-size="{size}"]'],
    },
  },
  playgroundDefaults: { surface: TABLE_OF_CONTENTS_SURFACE_DEFAULT, panel: "all", position: "content-right", size: "16" },
  defaults: {
    slots: "",
    surface: TABLE_OF_CONTENTS_SURFACE_DEFAULT,
    label: "On this page",
    mode: "rail",
    panel: "all",
    lines: "false",
    position: "",
    listItemSurface: "filled",
    appearance: "neutral",
    borderRadius: "",
    size: "16",
    animation: "true",
  },
  slots: [
    {
      name: "heading",
      description: "Optional visible content at the top of the panel, before the anchor list, such as an On this page label. Use .table-of-contents__heading with a Typography Text Composition such as `g16/label:12/title:16`. The nav's accessible name always comes from label.",
      className: "table-of-contents__heading",
      element: "div",
      textComposition: "g16/label:12/title:16",
    },
    {
      name: "default",
      description: "Anchor rows consumed by the internal n-list. Use .table-of-contents__link with .list__item and a .list__item-label child.",
      className: "table-of-contents__link list__item",
      element: "a",
    },
  ],
  tokens: {},
  states: ["default", "hover", "focus-visible", "current"],
  capabilities: {
    motion: { enter: { hook: "@starting-style", semantic: "overlay-presence" }, exit: { hook: "@starting-style", semantic: "overlay-presence" }, reducedMotion: "instant" },
    surface: { containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY },
    interaction: {
      nativeControl: "a",
      landmark: "nav",
      currentMarker: ".is-current",
      currentStyles: ["filled", "outlined", "transparent"],
      composedComponent: "n-list",
      listStateSync: [
        "size",
        "borderRadius",
        "surface",
      ],
    },
  },
  accessibility: {
    ariaRequirements: [
      "Use a nav landmark with an accessible label.",
      "Anchor text must match the destination heading.",
      "Current section state must not rely on color alone.",
      "Pair the current .is-current link with aria-current='location'. Only the reading position moves it; hover and focus previews never do.",
      "Rail ticks are aria-hidden pointer shortcuts with tabindex=-1. The disclosure button and the List links are the single keyboard and assistive-technology path, so each section is announced once.",
    ],
    requiresFocusVisible: true,
    keyboard: {
      Tab: "Focuses the rail disclosure, which opens all sections (with lines, focus alone does not open them), then moves through the section links in document order and out, which closes the panel. Focus never scrolls the page.",
      Escape: "Closes the panel and returns focus to the rail disclosure. The panel stays closed until the pointer leaves or the disclosure is used again. A panel the pointer opened also closes on Escape while focus is elsewhere.",
      Enter: "On the disclosure, toggles all sections; with lines, opening also moves focus to the current section link. On a section link, follows it to the section; with lines, focus then moves to the section's heading, except a heading inside an editing host, where the product places the caret.",
      Space: "With lines, on the disclosure, opens all sections and focuses the current section link, as Enter does.",
      ArrowDown: "From the disclosure, opens all sections and focuses the current section link.",
    },
  },
  constraints: [
    "slots forwards the List row content contract without taking ownership of row markup, anchor behavior, or Text Composition internals. The nav label and current-section marker remain independent of optional accessories.",
    "Use only for same-page section navigation.",
    "Use Breadcrumb for page ancestry and Tabs for adjacent panel switching.",
    "Nested anchors use indentation for hierarchy, not lower-contrast text.",
    "The current anchor keeps the resting List label weight; its selected List Item Surface treatment is shared with hover and current meaning never relies on font weight alone.",
    "Use label for the nav landmark and internal List accessible name. The component never inserts a heading; the heading slot adds visible content at the top of the panel.",
    "Do not expose a title prop on the Web Component; title is a native HTML tooltip attribute.",
    "listItemSurface values choose the current and hover treatment for each List item: filled, outlined, or transparent.",
    "appearance values choose the shared hover/current backgrounds: both use --state-hover-background for hover and current; the brand appearance boundary swaps it to the Brand hover plane.",
    "List row size, emphasis, border-radius, and surface values are owned by List and passed through as its canonical size, emphasis, borderRadius, and surface props. The internal List reserves its side rails from the selected start and end row slots, or from the rows' own start and end regions when slots is blank. border-radius applies to each navigation row, while surface applies to the internal List container and the parent nav remains separate. outlined is line-only, elevated adds the raised shadow panel, and transparent removes the container frame. Table of Contents keeps row dividers off and does not expose a divider axis.",
    "Rows must use List row classes with .list__item-label content; ToC has no row Text Composition axis.",
    "mode=rail keeps a 96px rail with one decorative 6px tick per section link and a 12px pitch. Each tick is a same-page link to its section for fine pointers; one disclosure button behind the ticks serves keyboard, assistive technology, and a tap; a sliding finger scrubs the rail. Resting ticks use foreground-dim6; the current tick and the explored tick use foreground-dim4, and the explored tick is the widest.",
    "Rail and panel share one section state. Exploring a tick highlights the matching List row; hovering or focusing a row highlights the matching tick. Exploration never scrolls, changes the hash, or moves aria-current; leaving the rail and panel returns both to the current section.",
    "While the rail panel is open, its full visible height extends the hover area across the rail column. The panel and rail form one rectangular hover area, including the empty space above and below the ticks; the closed trigger keeps its compact footprint.",
    "The current section follows the reading position: the last linked section whose top, minus its scroll-margin-top, has reached the scrollport's scroll-padding-top line. At the document end, a requested section that is visible stays current; otherwise the last visible section is current.",
    "Clicking a tick activates the matching List row, so rail and panel share native anchor navigation, hash history, and any consumer click handling. Offsets come only from CSS scroll-margin-top or scroll-padding-top.",
    "panel=all centres the whole List on the rail's tick stack and keeps it still while the pointer moves along the rail; only the highlighted row follows the explored tick. The panel is clamped inside the visible area with the --spacing-8 inset. The List keeps its natural height; only when the whole list is taller than the visible area does the List scroll inside that area, and rail exploration scrolls the List (never the panel) to keep the explored row visible.",
    "panel=single shows the explored section title level with its tick. Keyboard focus, the disclosure, and a tap open all sections in either panel mode. Escape dismisses until the pointer leaves or the user opens again.",
    "Touch scrubs the rail: a finger that slides more than 6px along the rail explores it exactly as a hovering pointer does, in the configured panel mode, and lifting it activates the explored section's List row, as a click on its tick does. A tap without that slide opens all sections through the disclosure. The rail sets touch-action: none, so a slide that starts on the rail scrubs instead of scrolling the page; pointercancel ends the scrub without navigating.",
    "position=viewport-left and viewport-right sit inside the visible scrollport edge. position=content-left and content-right sit outside the edge of the linked content (the widest block of the Content Layout, a full lane excepted, or the element containing every linked section) and stay inside the visible scrollport. A content rail never covers the content, wide media included: it narrows from --container-96 to the margin beside the content, keeping the --spacing-32 gap, and hides when that margin is narrower than its resting --spacing-24 tick column (a phone-width article, or a wide lane that leaves no margin). Every anchored position centres the rail, or the whole List in list mode, vertically in the visible scrollport; omitting position keeps the navigation in page flow. List rows are separated by --spacing-2 in both modes.",
    "position=sticky is the in-flow way to stay in view, for a list (mode=list; a rail ignores it and takes an anchored position) of sections beside a long column (a settings page): the host keeps its place in the layout and sticks to the block start of its nearest scrolling region, offset by that region's scroll-padding-top, and aligns to the start of its line so a stretching parent cannot hold it still. It is never taller than the visible part of the region less --spacing-8: a longer List scrolls inside itself. While the linked content stands under or over it rather than beside it (the layout has wrapped in a narrow container), it does not stick and scrolls away with the content. The current section is marked as the region scrolls, as in every position.",
    "viewport-left and viewport-right open the panel inward, toward the page. content-left and content-right open it outward, away from the text, narrowing it to the margin; only a margin narrower than --container-160 with more room on the other side opens inward. The panel fades in with overlay presence motion and never replaces or covers the rail. In list mode, position anchors the whole List the same way (content positions narrow it to the margin) and panel does not apply.",
    "mode=rail needs n-table-of-contents: the rail, disclosure and measured positioning are runtime features.",
    "lines (mode=rail) is the page outline at Notion's measured sizes: the component's top edge is the panel's, the first line 10 under it; lines 2 tall with a 2 corner on a 14 pitch, 16, 12 and 8 wide by level with their start edges 4 apart and their ends 20 from the column's end, at most 400 of lines, each level read from the heading the link points to (h1 to h6 or role=heading, counted from the shallowest; a link to anything else is level 2 as a .table-of-contents__link-sub, else 1). Resting lines take --border-a60 (3:1 or more against the page, WCAG 1.4.11); the current line takes --border and a 3 glow, a second cue beside its ink (1.4.1). The panel is 232 wide with a 14 corner and 12 padding, its List 6 padding, rows 13 / 1.3 type with 4 padding and a 4 corner, indented 12 per level, 24 tall at the least (2.5.8); it stands 10 inside the column's end and covers the lines, which fade while it is open; it fades and slides 10 in over 200ms, at once under reduced motion. The fine pointer opens it at once and it stays while the pointer is over the lines or the panel; ticks are never explored and a finger does not scrub. Without links the nav is not drawn. A product places it: omit position and make the host sticky in its own layout.",
    "Rail preserves the selected List Item Surface and appearance when expanded; its collapsed edge bars remain compact navigation chrome.",
    "border-radius=800 gives compact one-line labels a capsule shape. Multiline rows remain readable because the row grows with its content and keeps overflow visible; use border-radius=8 when a dense multi-line navigation list is expected.",
    "Public appearance uses existing semantic tokens and List variants. Private --toc-available-* and --_toc-panel-* properties contain measured positioning bounds and are not consumer styling APIs.",
  ],
  examples: [
    {
      id: "default",
      title: "rail (default)",
      group: "Mode",
      props: { label: "On this page", listItemSurface: "filled", appearance: "neutral", animation: "true", mode: "rail", size: "14", borderRadius: "16", surface: "outlined" },
      html: "<n-table-of-contents label=\"On this page\" list-item-surface=\"filled\" appearance=\"neutral\" mode=\"rail\" size=\"14\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_STRUCTURE + "\n</n-table-of-contents>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" list-item-surface=\"filled\" appearance=\"neutral\" mode=\"rail\" size=\"14\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_STRUCTURE + "\n</n-table-of-contents>",
    },
    {
      id: "filled",
      title: "filled",
      group: "List Item Surface",
      props: { label: "On this page", listItemSurface: "filled", appearance: "neutral", animation: "true", mode: "list", size: "16", borderRadius: "16", surface: "transparent" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-transparent table-of-contents--list-item-surface-filled table-of-contents--list-radius-16\" data-size=\"16\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_FILLED + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" list-item-surface=\"filled\" surface=\"transparent\" appearance=\"neutral\" mode=\"list\" size=\"16\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_FILLED + "\n</n-table-of-contents>",
    },
    {
      id: "text",
      title: "text",
      group: "List Item Surface",
      props: { label: "On this page", listItemSurface: "transparent", appearance: "neutral", animation: "true", mode: "list", size: "16", borderRadius: "16", surface: "transparent" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-transparent table-of-contents--list-item-surface-transparent table-of-contents--list-radius-16\" data-size=\"16\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_STRUCTURE_NO_FRAME + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" list-item-surface=\"transparent\" surface=\"transparent\" appearance=\"neutral\" mode=\"list\" size=\"16\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_STRUCTURE + "\n</n-table-of-contents>",
    },
    {
      id: "brand-appearance",
      title: "brand appearance",
      group: "List Item Surface",
      props: { label: "On this page", listItemSurface: "outlined", appearance: "brand", animation: "true", mode: "list", size: "16", borderRadius: "16", surface: "transparent" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-transparent table-of-contents--appearance-brand table-of-contents--list-radius-16\" data-size=\"16\" data-appearance=\"brand\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_STRUCTURE_NO_FRAME_BRAND + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" appearance=\"brand\" surface=\"transparent\" list-item-surface=\"outlined\" mode=\"list\" size=\"16\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_STRUCTURE + "\n</n-table-of-contents>",
    },
    {
      id: "rail-mode",
      title: "rail mode",
      group: "Mode",
      props: { label: "On this page", listItemSurface: "transparent", appearance: "neutral", animation: "true", mode: "rail", size: "14", borderRadius: "16", surface: "outlined" },
      html: "<n-table-of-contents label=\"On this page\" mode=\"rail\" size=\"14\" surface=\"outlined\" list-item-surface=\"transparent\" appearance=\"neutral\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_FILLED + "\n</n-table-of-contents>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" mode=\"rail\" size=\"14\" surface=\"outlined\" list-item-surface=\"transparent\" appearance=\"neutral\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_FILLED + "\n</n-table-of-contents>",
    },
    {
      id: "rail-lines",
      title: "lines beside a long text",
      previewLabel: "lines",
      group: "Mode",
      props: { label: "On this page", mode: "rail", lines: "true", surface: "elevated" },
      html: TABLE_OF_CONTENTS_LINES_EXAMPLE,
      webComponentHtml: TABLE_OF_CONTENTS_LINES_EXAMPLE,
    },
    {
      id: "rail-lines-one",
      title: "lines with one heading",
      previewLabel: "lines, one heading",
      group: "Mode",
      props: { label: "On this page", mode: "rail", lines: "true", surface: "elevated" },
      html: TABLE_OF_CONTENTS_LINES_ONE_EXAMPLE,
      webComponentHtml: TABLE_OF_CONTENTS_LINES_ONE_EXAMPLE,
    },
    {
      id: "rail-lines-none",
      title: "lines without headings",
      previewLabel: "lines, no heading",
      group: "Mode",
      props: { label: "On this page", mode: "rail", lines: "true", surface: "elevated" },
      html: TABLE_OF_CONTENTS_LINES_NONE_EXAMPLE,
      webComponentHtml: TABLE_OF_CONTENTS_LINES_NONE_EXAMPLE,
    },
    {
      id: "position-sticky",
      title: "sticky beside its sections",
      previewLabel: "position=sticky",
      group: "Position",
      props: { label: "Settings sections", mode: "list", surface: "transparent", position: "sticky" },
      html: TABLE_OF_CONTENTS_STICKY_EXAMPLE,
      webComponentHtml: TABLE_OF_CONTENTS_STICKY_EXAMPLE,
    },
    {
      id: "size-14",
      title: "size 14",
      group: "List Size",
      props: { label: "On this page", listItemSurface: "outlined", appearance: "neutral", animation: "true", mode: "list", size: "14", borderRadius: "16", surface: "transparent" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-transparent table-of-contents--list-radius-16\" data-size=\"14\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_SIZE_14 + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" size=\"14\" surface=\"transparent\" list-item-surface=\"outlined\" appearance=\"neutral\" mode=\"list\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_KEYBOARD + "\n</n-table-of-contents>",
    },
    {
      id: "size-18",
      title: "size 18",
      group: "List Size",
      props: { label: "On this page", listItemSurface: "outlined", appearance: "neutral", animation: "true", mode: "list", size: "18", borderRadius: "16", surface: "transparent" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-transparent table-of-contents--list-radius-16\" data-size=\"18\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_SIZE_18 + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" size=\"18\" surface=\"transparent\" list-item-surface=\"outlined\" appearance=\"neutral\" mode=\"list\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_KEYBOARD + "\n</n-table-of-contents>",
    },
    {
      id: "start-icon",
      title: "start icon",
      group: "List Slots",
      props: { label: "On this page", listItemSurface: "outlined", appearance: "neutral", animation: "true", mode: "list", size: "16", borderRadius: "16", slots: "label start-icon", surface: "transparent" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-transparent table-of-contents--list-radius-16\" data-size=\"16\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_ICON + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" slots=\"label start-icon\" surface=\"transparent\" list-item-surface=\"outlined\" appearance=\"neutral\" mode=\"list\" size=\"16\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_ICON + "\n</n-table-of-contents>",
    },
    {
      id: "surface-outlined",
      title: "outlined container",
      group: "Surface",
      props: { label: "On this page", listItemSurface: "outlined", appearance: "neutral", animation: "true", mode: "list", size: "16", borderRadius: "0", surface: "outlined" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-outlined table-of-contents--list-radius-0\" data-size=\"16\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_FRAMED + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" border-radius=\"0\" surface=\"outlined\" list-item-surface=\"outlined\" appearance=\"neutral\" mode=\"list\" size=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_KEYBOARD + "\n</n-table-of-contents>",
    },
    {
      id: "surface-elevated",
      title: "elevated container",
      group: "Surface",
      props: { label: "On this page", listItemSurface: "outlined", appearance: "neutral", animation: "true", mode: "list", size: "16", borderRadius: "16", surface: "elevated" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-elevated table-of-contents--list-radius-16\" data-size=\"16\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_STRUCTURE_NO_FRAME + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" surface=\"elevated\" list-item-surface=\"outlined\" appearance=\"neutral\" mode=\"list\" size=\"16\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_STRUCTURE + "\n</n-table-of-contents>",
    },
    {
      id: "nested",
      title: "nested anchors",
      group: "Structure",
      props: { label: "On this page", listItemSurface: "outlined", appearance: "neutral", animation: "true", mode: "list", size: "16", borderRadius: "16", surface: "transparent" },
      html: "<nav class=\"table-of-contents table-of-contents--surface-transparent table-of-contents--list-radius-16\" data-size=\"16\" aria-label=\"On this page\">\n  " + TABLE_OF_CONTENTS_LIST_NESTED + "\n</nav>",
      webComponentHtml: "<n-table-of-contents label=\"On this page\" surface=\"transparent\" list-item-surface=\"outlined\" appearance=\"neutral\" mode=\"list\" size=\"16\" border-radius=\"16\">\n  " + TABLE_OF_CONTENTS_ROWS_NESTED + "\n</n-table-of-contents>",
    },
    {
      id: "slots-icon-tag",
      title: "Anchor icon and tag",
      previewLabel: "label start-icon end-tag",
      previewCustomElement: true,
      group: "Slots",
      props: { slots: "label start-icon end-tag" },
      html: "<n-table-of-contents slots=\"label start-icon end-tag\" label=\"On this page\" mode=\"list\"><a class=\"table-of-contents__link list__item\" href=\"#overview\"><span class=\"list__item-icon icon\" data-content-slot=\"start-icon\" aria-hidden=\"true\">article</span><span class=\"list__item-label\">Overview</span><n-tag class=\"list__item-end\" data-content-slot=\"end-tag\" size=\"14\">New</n-tag></a></n-table-of-contents>",
      webComponentHtml: "<n-table-of-contents slots=\"label start-icon end-tag\" label=\"On this page\" mode=\"list\"><a class=\"table-of-contents__link list__item\" href=\"#overview\"><span class=\"list__item-icon icon\" data-content-slot=\"start-icon\" aria-hidden=\"true\">article</span><span class=\"list__item-label\">Overview</span><n-tag class=\"list__item-end\" data-content-slot=\"end-tag\" size=\"14\">New</n-tag></a></n-table-of-contents>",
    },
  ],
});

let tableOfContentsId = 0;

/** level is the section's outline level, 1 to 3 (see sectionLevels). */
type TableOfContentsSection = { id: string; href: string; label: string; level: number };
type TableOfContentsExploreSource = "rail" | "panel" | "keyboard";

const TABLE_OF_CONTENTS_HEADING = "h1, h2, h3, h4, h5, h6, [role='heading']";
/** lines draws three levels; deeper headings take the third. */
const TABLE_OF_CONTENTS_LINE_LEVELS = 3;

/** The heading level of a destination: itself, or the heading that opens it (a section). */
function headingLevel(element: HTMLElement | null): number | null {
  if (!element) return null;
  const heading = element.matches(TABLE_OF_CONTENTS_HEADING)
    ? element
    : element.querySelector<HTMLElement>(`:scope > :is(${TABLE_OF_CONTENTS_HEADING})`);
  if (!heading) return null;
  const tag = /^H([1-6])$/.exec(heading.tagName);
  return tag ? Number(tag[1]) : Number(heading.getAttribute("aria-level")) || 2;
}

/**
 * Same-page destination id for a link, decoded so non-ASCII and escaped ids
 * resolve with getElementById. Links to another document are not sections.
 */
function sectionIdFromLink(link: HTMLAnchorElement): string | null {
  const raw = link.getAttribute("href") ?? "";
  const hashIndex = raw.indexOf("#");
  if (hashIndex < 0) return null;
  if (hashIndex > 0) {
    try {
      const url = new URL(raw, link.baseURI);
      const here = new URL(link.ownerDocument.URL);
      if (url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search) return null;
    } catch {
      return null;
    }
  }
  const fragment = raw.slice(hashIndex + 1);
  if (!fragment) return null;
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
}

function lowestCommonAncestor(elements: HTMLElement[]): HTMLElement | null {
  if (!elements.length) return null;
  let candidate: HTMLElement | null = elements.length === 1 ? elements[0].parentElement : elements[0];
  while (candidate && !elements.every((element) => candidate!.contains(element))) candidate = candidate.parentElement;
  return candidate;
}

/** Content box: padding and borders excluded, scaled boxes included. */
function contentExtent(element: HTMLElement): InlineExtent {
  const rect = clientRect(element);
  const style = getComputedStyle(element);
  const scale = element.offsetWidth ? element.getBoundingClientRect().width / element.offsetWidth : 1;
  return {
    left: rect.left + (Number.parseFloat(style.paddingLeft) || 0) * scale,
    right: rect.right - (Number.parseFloat(style.paddingRight) || 0) * scale,
  };
}

export class NTableOfContents extends NanaosElement {
  static readonly tag = "n-table-of-contents";

  @property({ reflect: true }) slots?: string;
  @property({ reflect: true }) surface?: ContainerStyle;
  @property() label = "On this page";
  @property() mode: TableOfContentsMode = "rail";
  @property() panel?: TableOfContentsPanel;
  /** Rail only: the page outline (see the lines prop). */
  @property({ type: Boolean, reflect: true }) lines = false;
  @property() position?: TableOfContentsPosition | typeof TABLE_OF_CONTENTS_STICKY;
  @property({ attribute: "list-item-surface" }) listItemSurface: TableOfContentsListItemSurface = "filled";
  @property() appearance: TableOfContentsAppearance = "neutral";
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: TableOfContentsBorderRadius;
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: TableOfContentsListSize;
  @property({ type: Boolean }) animation = true;

  /** Explicitly opened by the disclosure toggle, keyboard focus, or touch. */
  @state() private railOpen = false;
  /** A fine pointer is inside the rail or panel. */
  @state() private railHover = false;
  /** A finger is sliding along the rail, exploring it as a fine pointer does. */
  @state() private railScrub = false;
  @state() private railItems: TableOfContentsSection[] = [];

  private railDismissed = false;
  private railSignature = "";
  private positioner?: ReturnType<typeof createRailPositioner>;
  /** placeSticky() has written its measures and owns them until position leaves sticky. */
  private stickyPlaced = false;
  private railId = `toc-panel-${++tableOfContentsId}`;
  private hasLoaded = false;
  private indicatorObserver?: MutationObserver;
  private indicatorFrame = 0;
  private currentMarkerRect?: { x: number; y: number; width: number; height: number };

  // Section state. currentSectionId follows the reading position only; the
  // explored ids are transient previews and never write aria-current.
  private currentSectionId: string | null = null;
  private hoveredSectionId: string | null = null;
  private focusedSectionId: string | null = null;
  private interactionSource: TableOfContentsExploreSource | "none" = "none";
  /** True until the opened panel has been placed once; the first placement also reveals the row. */
  private anchorChanged = true;
  /** The row last revealed inside an overflowing list. */
  private revealedId: string | null = null;
  /** The destination the reader last requested, used only where the document end clamps scrolling. */
  private intentId: string | null = null;
  private wasAtEnd = false;
  private pendingRailPointer: { y: number; id: string | null } | null = null;
  /** The touch pressed on the rail: its pointer and where it started. */
  private railTouch: { pointerId: number; y: number } | null = null;
  /** A finished scrub swallows the click its own lift may still send to the disclosure. */
  private suppressToggleClick = false;

  // Current-section tracking against real destinations.
  private tracking: { link: HTMLAnchorElement; id: string; target: HTMLElement }[] = [];
  /** The element holding every destination: it grows as the text around the headings changes. */
  private trackingRoot: HTMLElement | null = null;
  private trackingScroller: HTMLElement | null = null;
  private trackingListener: EventTarget | null = null;
  private resizeObserver?: ResizeObserver;
  private frameId = 0;

  private normalizeOption<T extends string>(value: string | undefined, options: readonly T[], fallback: T): T {
    return options.includes(value as T) ? value as T : fallback;
  }

  private normalizedListItemSurface(): TableOfContentsListItemSurface {
    return this.normalizeOption(this.listItemSurface, TABLE_OF_CONTENTS_LIST_ITEM_SURFACES, "filled");
  }

  private normalizedAppearance(): TableOfContentsAppearance {
    return this.normalizeOption(this.appearance, TABLE_OF_CONTENTS_APPEARANCES, "neutral");
  }

  private normalizedMode(): TableOfContentsMode {
    return this.normalizeOption(this.mode, TABLE_OF_CONTENTS_MODES, "rail");
  }

  private normalizedSize(): TableOfContentsListSize | undefined {
    if (this.size == null) return undefined;
    return this.normalizeOption(this.size, TABLE_OF_CONTENTS_LIST_SIZES, "16");
  }

  private normalizedEmphasis(): "dim1" {
    return "dim1";
  }

  private normalizedPanel(): TableOfContentsPanel {
    return TABLE_OF_CONTENTS_PANELS.includes(this.panel as TableOfContentsPanel) ? this.panel as TableOfContentsPanel : "all";
  }

  /** The rail drawn as the page outline: lines by level, the panel over them. */
  private drawsLines(): boolean {
    return this.lines && this.normalizedMode() === "rail";
  }

  /**
   * Anchored placements take their edge from position. An omitted position
   * keeps the rail in the flow, at the right edge.
   */
  private placement(): { anchored: false; edge: RailEdge } | { anchored: true; reference: RailReference; edge: RailEdge } {
    const position = this.position;
    if (TABLE_OF_CONTENTS_POSITIONS.includes(position as TableOfContentsPosition)) {
      const [reference, edge] = (position as TableOfContentsPosition).split("-") as [RailReference, RailEdge];
      return { anchored: true, reference, edge };
    }
    return { anchored: false, edge: "right" };
  }

  private normalizedRadius(): TableOfContentsBorderRadius | undefined {
    if (TABLE_OF_CONTENTS_RADII.includes(this.borderRadius as TableOfContentsBorderRadius)) return this.borderRadius as TableOfContentsBorderRadius;
    return undefined;
  }

  private normalizedSurface(): ContainerStyle {
    return resolveContainerStyle(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface, TABLE_OF_CONTENTS_SURFACE_DEFAULT);
  }

  private forcedRailOpen(): boolean {
    return this.host.hasAttribute("data-rail-open");
  }

  private isRailOpen(): boolean {
    return this.normalizedMode() === "rail" && (this.railOpen || this.railScrub || this.forcedRailOpen() || (this.railHover && !this.railDismissed));
  }

  private classes(): string {
    const listItemSurface = this.normalizedListItemSurface();
    const appearance = this.normalizedAppearance();
    const mode = this.normalizedMode();
    // An omitted radius follows size in CSS (6/8/8), so no size is read here.
    const radius = this.normalizedRadius() ?? "size";
    const surface = this.normalizedSurface();
    const placement = this.placement();
    const classes = ["table-of-contents"];

    if (mode === "rail") classes.push("table-of-contents--mode-rail");
    if (placement.anchored) {
      classes.push("table-of-contents--position-fixed", `table-of-contents--position-${placement.reference}-${placement.edge}`);
    } else if (this.stuckInFlow()) {
      classes.push("table-of-contents--position-sticky");
    }
    if (mode === "rail" && placement.edge === "left") classes.push("table-of-contents--side-left");
    if (listItemSurface !== "outlined") classes.push(`table-of-contents--list-item-surface-${listItemSurface}`);
    if (appearance === "brand") classes.push("table-of-contents--appearance-brand");
    if (radius !== "800") classes.push(`table-of-contents--list-radius-${radius}`);
    classes.push(`table-of-contents--surface-${surface}`);
    if (!this.animation) classes.push("table-of-contents--no-animation");

    return classes.join(" ");
  }

  private nav(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(":scope > .table-of-contents");
  }

  private markerList(nav: HTMLElement | null | undefined): HTMLElement | null {
    return nav?.querySelector<HTMLElement>(".table-of-contents__list") ?? null;
  }

  private measureCurrentMarker() {
    const nav = this.nav();
    const list = this.markerList(nav);
    const current = list?.querySelector<HTMLElement>(".table-of-contents__link.is-current");
    if (
      !nav ||
      !list ||
      !current ||
      nav.classList.contains("table-of-contents--mode-rail") ||
      nav.classList.contains("table-of-contents--no-animation") ||
      nav.classList.contains("table-of-contents--list-item-surface-transparent")
    ) {
      list?.removeAttribute("data-toc-current-marker");
      return null;
    }

    const listRect = list.getBoundingClientRect();
    const currentRect = current.getBoundingClientRect();
    return {
      list,
      x: currentRect.left - listRect.left,
      y: currentRect.top - listRect.top,
      width: currentRect.width,
      height: currentRect.height,
    };
  }

  private applyCurrentMarker(measurement: { list: HTMLElement; x: number; y: number; width: number; height: number }) {
    const { list, x, y, width, height } = measurement;
    list.style.setProperty("--toc-current-x", `${x}px`);
    list.style.setProperty("--toc-current-y", `${y}px`);
    list.style.setProperty("--toc-current-width", `${width}px`);
    list.style.setProperty("--toc-current-height", `${height}px`);
    list.setAttribute("data-toc-current-marker", "");
  }

  private syncCurrentMarker = () => {
    if (this.indicatorFrame) cancelAnimationFrame(this.indicatorFrame);
    this.indicatorFrame = requestAnimationFrame(() => {
      this.indicatorFrame = 0;
      const next = this.measureCurrentMarker();
      if (!next) {
        this.currentMarkerRect = undefined;
        return;
      }

      const previous = this.currentMarkerRect;
      this.applyCurrentMarker(next);
      if (previous) {
        const scaleX = previous.width / next.width;
        const scaleY = previous.height / next.height;
        next.list.setAttribute("data-toc-current-jump", "");
        next.list.style.setProperty("--toc-current-translate-x", `${previous.x - next.x}px`);
        next.list.style.setProperty("--toc-current-translate-y", `${previous.y - next.y}px`);
        next.list.style.setProperty("--toc-current-scale-x", `${scaleX}`);
        next.list.style.setProperty("--toc-current-scale-y", `${scaleY}`);
        next.list.getBoundingClientRect();
        requestAnimationFrame(() => {
          next.list.removeAttribute("data-toc-current-jump");
          next.list.style.setProperty("--toc-current-translate-x", "0px");
          next.list.style.setProperty("--toc-current-translate-y", "0px");
          next.list.style.setProperty("--toc-current-scale-x", "1");
          next.list.style.setProperty("--toc-current-scale-y", "1");
        });
      } else {
        next.list.removeAttribute("data-toc-current-jump");
        next.list.style.setProperty("--toc-current-translate-x", "0px");
        next.list.style.setProperty("--toc-current-translate-y", "0px");
        next.list.style.setProperty("--toc-current-scale-x", "1");
        next.list.style.setProperty("--toc-current-scale-y", "1");
      }
      this.currentMarkerRect = { x: next.x, y: next.y, width: next.width, height: next.height };
    });
  };

  private anchorRows(): HTMLAnchorElement[] {
    return Array.from(this.host.querySelectorAll<HTMLAnchorElement>(".table-of-contents__list .table-of-contents__link"));
  }

  private rowFor(id: string | null): HTMLAnchorElement | null {
    if (id == null) return null;
    return this.anchorRows().find(link => sectionIdFromLink(link) === id) ?? null;
  }

  private ticks(): HTMLAnchorElement[] {
    return Array.from(this.nav()?.querySelectorAll<HTMLAnchorElement>(".table-of-contents__tick") ?? []);
  }

  /**
   * Each row's outline level, 1 to 3: the level of the heading its link points
   * to, counted from the shallowest such heading, so h2, h3 and h4 under an h1
   * title are 1, 2 and 3. A row whose destination is not a heading, or not on
   * the page, is 2 as a sub-row and 1 otherwise.
   */
  private sectionLevels(rows: HTMLAnchorElement[]): number[] {
    const headings = rows.map(link => {
      const id = sectionIdFromLink(link);
      return headingLevel(id ? this.resolveDestination(id) : null);
    });
    const known = headings.filter((level): level is number => level != null);
    const top = known.length ? Math.min(...known) : 1;
    return headings.map((level, index) => level != null
      ? Math.min(TABLE_OF_CONTENTS_LINE_LEVELS, level - top + 1)
      : rows[index].classList.contains("table-of-contents__link-sub") ? 2 : 1);
  }

  private syncRailItems = () => {
    const rows = this.anchorRows();
    const levels = this.sectionLevels(rows);
    const items = rows.map((link, index) => ({
      id: sectionIdFromLink(link) ?? `${this.railId}-row-${index + 1}`,
      href: link.getAttribute("href") ?? "",
      label: (link.querySelector(".list__item-label")?.textContent || link.textContent || "").trim(),
      level: levels[index],
    }));
    const signature = JSON.stringify(items);
    if (signature !== this.railSignature) {
      this.railSignature = signature;
      this.railItems = items;
      this.connectTracking();
    }
  };

  /** The authored current row, used whenever destinations cannot be measured. */
  private authoredCurrentId(): string | null {
    const link = this.anchorRows().find(row => row.classList.contains("is-current") || row.getAttribute("aria-current") === "location");
    return link ? sectionIdFromLink(link) : null;
  }

  // ---------------------------------------------------------------------------
  // Current-section tracking
  // ---------------------------------------------------------------------------

  private resolveDestination(id: string): HTMLElement | null {
    const root = this.host.getRootNode() as Document | ShadowRoot;
    const found = typeof root.getElementById === "function" ? root.getElementById(id) : null;
    const target = found ?? this.host.ownerDocument.getElementById(id);
    return target instanceof HTMLElement && !this.host.contains(target) ? target : null;
  }

  /**
   * Track reading position only when every section link resolves: authored
   * specimens whose destinations are not on the page keep their authored
   * current row instead of being re-marked by unrelated page headings.
   */
  private connectTracking() {
    this.disconnectTracking();
    const links = this.anchorRows();
    const entries = links.map(link => {
      const id = sectionIdFromLink(link);
      const target = id ? this.resolveDestination(id) : null;
      return id && target ? { link, id, target } : null;
    });
    if (!links.length || entries.some(entry => !entry)) {
      this.tracking = [];
      this.currentSectionId = this.authoredCurrentId();
      return;
    }
    this.tracking = entries as { link: HTMLAnchorElement; id: string; target: HTMLElement }[];
    const scroller = scrollportFor(this.tracking[0].target);
    this.trackingScroller = scroller;
    const document = this.host.ownerDocument;
    this.trackingListener = scroller === document.documentElement ? document.defaultView : scroller;
    this.trackingListener?.addEventListener("scroll", this.scheduleFrame, { passive: true });
    this.resizeObserver?.observe(scroller);
    for (const { target } of this.tracking) this.resizeObserver?.observe(target);
    // Text written above a heading moves it without a scroll: the element
    // holding the headings grows, and the current section is read again.
    this.trackingRoot = lowestCommonAncestor(this.tracking.map(({ target }) => target));
    if (this.trackingRoot) this.resizeObserver?.observe(this.trackingRoot);
    const hashId = this.hashSectionId();
    if (hashId) this.intentId = hashId;
    this.scheduleFrame();
  }

  private disconnectTracking() {
    if (this.trackingScroller) this.resizeObserver?.unobserve(this.trackingScroller);
    if (this.trackingRoot) this.resizeObserver?.unobserve(this.trackingRoot);
    this.trackingRoot = null;
    for (const { target } of this.tracking) this.resizeObserver?.unobserve(target);
    this.trackingListener?.removeEventListener("scroll", this.scheduleFrame);
    this.trackingListener = null;
    this.trackingScroller = null;
  }

  private hashSectionId(): string | null {
    const hash = this.host.ownerDocument.defaultView?.location.hash ?? "";
    if (!hash) return null;
    let id = hash.slice(1);
    try { id = decodeURIComponent(id); } catch { /* keep the raw fragment */ }
    return this.tracking.some(entry => entry.id === id) ? id : null;
  }

  private handleHashChange = () => {
    const id = this.hashSectionId();
    if (id) this.intentId = id;
    this.scheduleFrame();
  };

  /** Read-only: select the current section from measured destination positions. */
  private measureCurrent(): string | null {
    const scroller = this.trackingScroller;
    if (!this.tracking.length || !scroller || !scroller.isConnected) return this.authoredCurrentId();
    const document = this.host.ownerDocument;
    const view = document.defaultView;
    if (!view) return this.currentSectionId;
    const isViewport = scroller === document.documentElement;
    const port = isViewport
      ? { top: 0, bottom: document.documentElement.clientHeight }
      : clientRect(scroller);
    const scrolling = isViewport ? (document.scrollingElement as HTMLElement | null) ?? document.documentElement : scroller;
    const paddingTop = Number.parseFloat(view.getComputedStyle(scroller).scrollPaddingTop) || 0;
    const maxScroll = scrolling.scrollHeight - scrolling.clientHeight;
    const atEnd = maxScroll > 0 && scrolling.scrollTop >= maxScroll - READING_LINE_TOLERANCE;
    const sections = this.tracking.map(({ id, target }) => {
      const top = target.getBoundingClientRect().top;
      const margin = Number.parseFloat(view.getComputedStyle(target).scrollMarginTop) || 0;
      return { id, top, alignTop: top - margin };
    });
    // A requested destination only matters while the document end clamps it.
    if (this.wasAtEnd && !atEnd) this.intentId = null;
    this.wasAtEnd = atEnd;
    return selectCurrentSection({
      sections,
      readingLine: port.top + paddingTop,
      visibleTop: port.top,
      visibleBottom: port.bottom,
      atEnd,
      scrollable: maxScroll > 0,
      intentId: this.intentId,
    });
  }

  // ---------------------------------------------------------------------------
  // Exploration state shared by rail, panel, and keyboard
  // ---------------------------------------------------------------------------

  /** The most recent input wins; with no exploration the current section shows. */
  private exploredId(): string | null {
    // Links are only focusable while the panel is open, so every source ends with it.
    if (!this.isRailOpen()) return null;
    if (this.interactionSource === "keyboard") return this.focusedSectionId ?? this.hoveredSectionId;
    if (this.interactionSource === "rail" || this.interactionSource === "panel") return this.hoveredSectionId ?? this.focusedSectionId;
    return this.focusedSectionId;
  }

  private scheduleFrame = () => {
    if (this.frameId) return;
    this.frameId = requestAnimationFrame(() => {
      this.frameId = 0;
      this.runFrame();
    });
  };

  /**
   * An editor may replace a heading's element (a heading turned into another
   * level) or change its level while the links stay the same: the rows are
   * read again when a destination left the page or, with lines, a level moved.
   */
  private destinationsChanged(): boolean {
    if (this.tracking.some(({ target }) => !target.isConnected)) return true;
    if (!this.drawsLines() || !this.tracking.length) return false;
    const levels = this.sectionLevels(this.anchorRows());
    return levels.length !== this.railItems.length || levels.some((level, index) => level !== this.railItems[index].level);
  }

  /** One frame: read the reading position, write state classes, then place the panel. */
  private runFrame() {
    const nav = this.nav();
    if (!nav || !this.host.isConnected) return;
    if (this.destinationsChanged()) {
      this.railSignature = "";
      this.syncRailItems();
    }
    const pending = this.pendingRailPointer;
    if (pending) {
      this.pendingRailPointer = null;
      this.exploreFromRail(pending);
    }
    const current = this.measureCurrent();
    this.paint(current);
    this.placePanel();
    this.placeSticky();
  }

  /**
   * position=sticky: the host sticks below its scrolling region's
   * scroll-padding-top, the List is capped to what the region shows, and the
   * host stays in flow while the linked content stands under or over it.
   */
  /** position=sticky applies to the List: a rail takes the full line and is anchored instead. */
  private stuckInFlow(): boolean {
    return this.position === TABLE_OF_CONTENTS_STICKY && this.normalizedMode() === "list";
  }

  private placeSticky() {
    const nav = this.nav();
    if (!nav) return;
    if (!this.stuckInFlow()) {
      if (!this.stickyPlaced) return;
      this.stickyPlaced = false;
      nav.removeAttribute("data-toc-stacked");
      this.host.style.removeProperty("--_toc-sticky-start");
      if (!this.positioner) nav.style.removeProperty("--toc-available-height");
      return;
    }
    this.stickyPlaced = true;
    const document = this.host.ownerDocument;
    const scroller = scrollportFor(this.host);
    const style = document.defaultView?.getComputedStyle(scroller);
    const length = (value: string | undefined) => Number.parseFloat(value ?? "") || 0;
    const start = length(style?.scrollPaddingTop);
    // A sticky box stands inside its scroll container's padding: it sticks
    // below padding-top, and at the end of the scroll its line ends above
    // padding-bottom. The List fits between them, --spacing-8 at the least
    // from the bottom edge, so no part of it is ever out of view.
    // The region's own height, at most the viewport's: where the page has
    // scrolled the region does not change how tall the List may be.
    const page = scroller === document.documentElement;
    const viewport = document.defaultView?.visualViewport?.height ?? document.documentElement.clientHeight;
    const region = page ? viewport : Math.min(scroller.clientHeight, viewport);
    const inner = page ? { top: 0, bottom: 0 } : { top: length(style?.paddingTop), bottom: length(style?.paddingBottom) };
    const height = Math.max(0, region - inner.top - start - Math.max(spacingInset(nav), inner.bottom));
    this.host.style.setProperty("--_toc-sticky-start", `${start}px`);
    nav.style.setProperty("--toc-available-height", `${height}px`);
    nav.toggleAttribute("data-toc-stacked", !this.besideContent());
  }

  /** True while no linked section shares the host's inline extent: the content stands beside it, not under or over it. */
  private besideContent(): boolean {
    const own = this.host.getBoundingClientRect();
    return this.anchorRows()
      .map(link => sectionIdFromLink(link))
      .map(id => (id ? this.resolveDestination(id) : null))
      .filter((target): target is HTMLElement => Boolean(target && target.getClientRects().length))
      .every(target => {
        const rect = target.getBoundingClientRect();
        return rect.right <= own.left + 1 || rect.left >= own.right - 1;
      });
  }

  private exploreFromRail({ y, id }: { y: number; id: string | null }) {
    let next = id;
    if (!next) {
      const ticks = this.ticks();
      const centers = ticks.map(tick => {
        const rect = (tick.querySelector(".table-of-contents__tick-mark") ?? tick).getBoundingClientRect();
        return rect.top + rect.height / 2;
      });
      next = ticks[nearestIndex(centers, y)]?.dataset.sectionId ?? null;
    }
    if (next == null) return;
    this.hoveredSectionId = next;
    this.interactionSource = "rail";
  }

  private paint(current: string | null) {
    const nav = this.nav();
    if (!nav) return;
    const open = this.isRailOpen();
    const explored = this.exploredId();
    const pointerExplored = open && (this.interactionSource === "rail" || this.interactionSource === "panel") ? explored : null;
    const items = this.railItems;
    const exploredIndex = open ? items.findIndex(item => item.id === explored) : -1;
    const widths = ["--spacing-72", "--spacing-60", "--spacing-48", "--spacing-36", "--spacing-24"];
    // lines draws each line at its level's width; only the tick rail widens around the explored tick.
    const lines = this.drawsLines();

    this.ticks().forEach((tick, index) => {
      const id = tick.dataset.sectionId ?? null;
      tick.classList.toggle("is-current", id != null && id === current);
      tick.classList.toggle("is-pointed", exploredIndex === index);
      if (lines) {
        tick.style.removeProperty("--_toc-tick-width");
        return;
      }
      const width = exploredIndex < 0 ? "--spacing-24" : widths[Math.min(Math.abs(index - exploredIndex), widths.length - 1)];
      tick.style.setProperty("--_toc-tick-width", `var(${width})`);
    });

    const currentChanged = current !== this.currentSectionId;
    this.anchorRows().forEach((link, index) => {
      const id = sectionIdFromLink(link);
      // The panel indents a row by its level (data-toc-level is runtime state, not an authoring hook).
      if (lines) link.dataset.tocLevel = String(items[index]?.level ?? 1);
      else link.removeAttribute("data-toc-level");
      link.classList.toggle("is-hover", pointerExplored != null && id === pointerExplored);
      if (!this.tracking.length) return;
      const isCurrent = id != null && id === current;
      link.classList.toggle("is-current", isCurrent);
      if (isCurrent) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    this.currentSectionId = current;

    const preview = nav.querySelector<HTMLElement>(".table-of-contents__preview");
    const shown = items.find(item => item.id === (explored ?? current)) ?? items[0];
    if (preview && preview.textContent !== (shown?.label ?? "")) preview.textContent = shown?.label ?? "";

    // These are the component's own writes; do not treat them as content edits.
    this.indicatorObserver?.takeRecords();
    if (currentChanged) this.syncCurrentMarker();
  }

  /**
   * Place the opened panel (see solvePanelPlacement).
   *
   * panel=all centres the list on the rail's tick stack. Its position depends
   * only on layout, never on which tick is explored, so the list stays still
   * while the pointer moves along the rail and only the highlighted row moves.
   * panel=single shows one title, so it sits level with the explored tick.
   */
  private placePanel() {
    const nav = this.nav();
    const panel = nav?.querySelector<HTMLElement>(".table-of-contents__panel");
    if (!nav || !panel) return;
    if (panel.hidden || this.normalizedMode() !== "rail") {
      panel.removeAttribute("data-panel-placed");
      panel.removeAttribute("data-panel-overflow");
      nav.style.removeProperty("--_toc-panel-top");
      nav.style.removeProperty("--_toc-panel-height");
      this.anchorChanged = true;
      this.revealedId = null;
      return;
    }
    if (this.drawsLines()) {
      this.placeLinesPanel(nav, panel);
      return;
    }
    const single = panel.dataset.panel === "single";
    const scroller = single ? null : panel.querySelector<HTMLElement>(".table-of-contents__list > .list");

    // Read phase.
    const navRect = nav.getBoundingClientRect();
    const scale = nav.offsetHeight ? navRect.height / nav.offsetHeight : 1;
    const panelRect = panel.getBoundingClientRect();
    const hiddenContent = scroller ? (scroller.scrollHeight - scroller.clientHeight) * scale : 0;
    const panelHeight = panelRect.height + hiddenContent;
    let railCenter: number;
    let rowOffset: number;
    let anchor: string;
    if (single) {
      const anchorId = this.exploredId() ?? this.currentSectionId;
      const ticks = this.ticks();
      const tick = ticks.find(item => item.dataset.sectionId === anchorId) ?? ticks.find(item => item.dataset.sectionId === this.currentSectionId) ?? ticks[0];
      const preview = panel.querySelector<HTMLElement>(".table-of-contents__preview");
      if (!tick || !preview) return;
      const mark = (tick.querySelector(".table-of-contents__tick-mark") ?? tick).getBoundingClientRect();
      const label = preview.getBoundingClientRect();
      railCenter = mark.top + mark.height / 2;
      rowOffset = label.top + label.height / 2 - panelRect.top;
      anchor = tick.dataset.sectionId ?? "";
    } else {
      const stack = nav.querySelector<HTMLElement>(".table-of-contents__ticks");
      if (!stack) return;
      const rail = stack.getBoundingClientRect();
      railCenter = rail.top + rail.height / 2;
      rowOffset = panelHeight / 2;
      anchor = "rail";
    }
    const visible = this.positioner?.visible() ?? visibleRectFor(nav);
    const placement = solvePanelPlacement({
      railCenter,
      rowOffset,
      panelHeight,
      visibleTop: visible.top,
      visibleBottom: visible.bottom,
      margin: spacingInset(nav),
    });

    // Write phase.
    // Share the panel's visible bounds with the rail-column hover bridge.
    nav.style.setProperty("--_toc-panel-top", `${(placement.top - navRect.top) / scale}px`);
    nav.style.setProperty("--_toc-panel-height", `${placement.height / scale}px`);
    panel.setAttribute("data-panel-placed", "");
    panel.toggleAttribute("data-panel-overflow", placement.overflow);
    panel.dataset.anchorSection = anchor;
    panel.dataset.alignmentError = placement.alignmentError.toFixed(2);
    panel.dataset.clamped = placement.clamped;
    if (placement.overflow && scroller) {
      const chrome = panelRect.height - scroller.clientHeight * scale;
      panel.style.setProperty("--_toc-panel-list-max", `${Math.max(0, placement.height - chrome) / scale}px`);
      this.revealExploredRow(scroller, scale);
    } else {
      panel.style.removeProperty("--_toc-panel-list-max");
      this.revealedId = null;
    }
    this.anchorChanged = false;
  }

  /**
   * lines: the panel's top edge is the component's own, 10 above the first
   * line, and its end edge stands 10 inside the column's end (CSS). Only its
   * height is measured: a List that would pass the end of the visible area
   * scrolls inside the panel, the current row in view when it opens.
   */
  private placeLinesPanel(nav: HTMLElement, panel: HTMLElement) {
    const scroller = panel.querySelector<HTMLElement>(".table-of-contents__list > .list");
    // Read phase.
    const navRect = nav.getBoundingClientRect();
    const scale = nav.offsetHeight ? navRect.height / nav.offsetHeight : 1;
    const panelRect = panel.getBoundingClientRect();
    const hiddenContent = scroller ? (scroller.scrollHeight - scroller.clientHeight) * scale : 0;
    const panelHeight = panelRect.height + hiddenContent;
    const visible = this.positioner?.visible() ?? visibleRectFor(nav);
    const available = Math.max(0, visible.bottom - spacingInset(nav) - panelRect.top);
    const overflow = panelHeight > available + READING_LINE_TOLERANCE;

    // Write phase.
    nav.style.setProperty("--_toc-panel-top", `${(panelRect.top - navRect.top) / scale}px`);
    nav.style.setProperty("--_toc-panel-height", `${Math.min(panelHeight, available) / scale}px`);
    panel.setAttribute("data-panel-placed", "");
    panel.toggleAttribute("data-panel-overflow", overflow);
    if (overflow && scroller) {
      const chrome = panelRect.height - scroller.clientHeight * scale;
      panel.style.setProperty("--_toc-panel-list-max", `${Math.max(0, available - chrome) / scale}px`);
      this.revealExploredRow(scroller, scale);
    } else {
      panel.style.removeProperty("--_toc-panel-list-max");
      this.revealedId = null;
    }
    this.anchorChanged = false;
  }

  /**
   * In an overflowing list, keep the row explored from the rail (or the
   * current row on open) inside the list's own scrollport. Only the list
   * scrolls; the panel does not move. Rows hovered inside the panel are never
   * scrolled, so a resting pointer cannot shift the row beneath it.
   */
  private revealExploredRow(scroller: HTMLElement, scale: number) {
    const fromRail = this.interactionSource === "rail";
    const id = fromRail ? this.hoveredSectionId : this.anchorChanged ? this.currentSectionId : null;
    if (id == null || (!this.anchorChanged && id === this.revealedId)) return;
    const row = this.rowFor(id);
    if (!row) return;
    const box = scroller.getBoundingClientRect();
    const rect = row.getBoundingClientRect();
    const top = (rect.top - box.top) / scale + scroller.scrollTop - scroller.clientTop;
    const bottom = top + rect.height / scale;
    const view = scroller.clientHeight;
    if (top < scroller.scrollTop) scroller.scrollTop = top;
    else if (bottom > scroller.scrollTop + view) scroller.scrollTop = bottom - view;
    this.revealedId = id;
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private isFinePointer(event: PointerEvent): boolean {
    return event.pointerType !== "touch";
  }

  /**
   * A finger pressed on the rail may scrub it. The rail takes the pointer, so
   * the slide keeps exploring when it drifts off the rail, and the rail's
   * touch-action keeps the page from scrolling under it.
   */
  private handleRailPointerDown = (event: PointerEvent) => {
    // The lines' panel covers them, so a finger taps them open instead of scrubbing.
    if (this.isFinePointer(event) || !event.isPrimary || this.normalizedMode() !== "rail" || this.drawsLines()) return;
    this.railTouch = { pointerId: event.pointerId, y: event.clientY };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  };

  /**
   * A slide past the tap slop explores the rail exactly as a hovering pointer
   * does: the nearest tick widens and the panel follows it in its own panel mode.
   */
  private scrubRail(event: PointerEvent) {
    const touch = this.railTouch;
    if (!touch || touch.pointerId !== event.pointerId) return;
    if (!this.railScrub) {
      if (Math.abs(event.clientY - touch.y) < TABLE_OF_CONTENTS_TAP_SLOP) return;
      this.railScrub = true;
      this.railOpen = false;
      this.anchorChanged = true;
    }
    this.pendingRailPointer = { y: event.clientY, id: null };
    this.scheduleFrame();
  }

  /** Lifting a scrub goes to the explored section, the way a click on its tick does. A tap leaves the disclosure to open the list. */
  private handleRailPointerUp = (event: PointerEvent) => {
    if (!this.railTouch || this.railTouch.pointerId !== event.pointerId) return;
    const scrubbed = this.railScrub;
    const explored = scrubbed ? this.hoveredSectionId : null;
    this.endRailScrub();
    if (!scrubbed) return;
    this.suppressToggleClick = true;
    setTimeout(() => { this.suppressToggleClick = false; });
    if (explored != null) this.rowFor(explored)?.click();
  };

  private handleRailPointerCancel = (event: PointerEvent) => {
    if (this.railTouch?.pointerId === event.pointerId) this.endRailScrub();
  };

  private endRailScrub() {
    this.railTouch = null;
    if (!this.railScrub) return;
    this.railScrub = false;
    this.hoveredSectionId = null;
    this.pendingRailPointer = null;
    if (this.interactionSource === "rail") this.interactionSource = "none";
    this.scheduleFrame();
  }

  private handleRailPointerMove = (event: PointerEvent) => {
    if (!this.isFinePointer(event)) {
      this.scrubRail(event);
      return;
    }
    if (this.railDismissed || this.normalizedMode() !== "rail") return;
    // The lines open their panel over themselves at once, so no line is explored.
    if (!this.drawsLines()) {
      const tick = (event.target as Element).closest<HTMLElement>(".table-of-contents__tick");
      this.pendingRailPointer = { y: event.clientY, id: tick?.dataset.sectionId ?? null };
    }
    if (!this.railHover) {
      this.railHover = true;
      this.anchorChanged = true;
    }
    this.scheduleFrame();
  };

  private handlePanelPointerOver = (event: PointerEvent) => {
    if (!this.isFinePointer(event) || this.railDismissed) return;
    const row = (event.target as Element).closest<HTMLAnchorElement>(".table-of-contents__link");
    if (!row || !this.host.contains(row)) return;
    const id = sectionIdFromLink(row);
    if (id == null) return;
    this.pendingRailPointer = null;
    this.hoveredSectionId = id;
    this.interactionSource = "panel";
    this.scheduleFrame();
  };

  private handleRailPointerLeave = (event: PointerEvent) => {
    // Crossing a pseudo-element bridge can report a leave on its originating
    // nav even when the pointer is entering the panel inside that same nav.
    if (event.relatedTarget instanceof Node && this.nav()?.contains(event.relatedTarget)) return;
    this.railHover = false;
    this.railDismissed = false;
    this.hoveredSectionId = null;
    this.pendingRailPointer = null;
    if (this.interactionSource !== "keyboard") this.interactionSource = "none";
    this.scheduleFrame();
  };

  private openRailList = () => {
    this.railDismissed = false;
    this.railOpen = true;
    this.anchorChanged = true;
  };

  private handleToggleClick = (event: MouseEvent) => {
    if (this.suppressToggleClick) return;
    if (this.railOpen) {
      this.railOpen = false;
      return;
    }
    this.openRailList();
    // lines: Enter or Space (a click without a pointer) takes focus to the current section's link.
    if (this.drawsLines() && event.detail === 0) this.focusCurrentRow();
  };

  /** Focus the current section's link once the opened panel is drawn. */
  private focusCurrentRow() {
    requestAnimationFrame(() => (this.rowFor(this.currentSectionId) ?? this.anchorRows()[0])?.focus({ preventScroll: true }));
  }

  private handleToggleFocus = (event: FocusEvent) => {
    // The lines open on Enter, Space or ArrowDown, so a key that opens them is never read as closing.
    if (this.drawsLines()) return;
    if (!this.railDismissed && (event.target as HTMLElement).matches(":focus-visible")) this.openRailList();
  };

  private handleFocusIn = (event: FocusEvent) => {
    const row = (event.target as Element).closest<HTMLAnchorElement>(".table-of-contents__link");
    if (!row) {
      this.focusedSectionId = null;
      this.scheduleFrame();
      return;
    }
    if (!(event.target as HTMLElement).matches(":focus-visible")) return;
    this.focusedSectionId = sectionIdFromLink(row);
    this.interactionSource = "keyboard";
    this.scheduleFrame();
  };

  private handleRailFocusOut = (event: FocusEvent) => {
    if (event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget)) return;
    this.railOpen = false;
    this.focusedSectionId = null;
    if (this.interactionSource === "keyboard") this.interactionSource = "none";
    if (!this.railHover) this.railDismissed = false;
    this.scheduleFrame();
  };

  private handleRailKeyDown = (event: KeyboardEvent) => {
    if (this.normalizedMode() !== "rail") return;
    if (event.key === "Escape" && this.isRailOpen()) {
      this.railDismissed = true;
      this.railOpen = false;
      this.hoveredSectionId = null;
      this.host.removeAttribute("data-rail-open");
      this.host.querySelector<HTMLElement>(".table-of-contents__rail-toggle")?.focus({ preventScroll: true });
      // Focus restoration must not immediately reopen a dismissed panel.
      this.railOpen = false;
      event.stopPropagation();
      event.preventDefault();
    } else if (event.key === "ArrowDown" && (event.target as Element).closest(".table-of-contents__rail-toggle")) {
      this.openRailList();
      requestAnimationFrame(() => (this.rowFor(this.currentSectionId) ?? this.anchorRows()[0])?.focus());
      event.preventDefault();
    }
  };

  /**
   * A tick activates the List row with the same section id, so rail and panel
   * share one navigation path: native anchor navigation plus any consumer
   * click handling on the row. The destination comes from the clicked tick,
   * never from hover or an animating indicator.
   */
  private handleTickClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const tick = (event.currentTarget as HTMLElement);
    const row = this.rowFor(tick.dataset.sectionId ?? null);
    if (!row) return;
    event.preventDefault();
    row.click();
  };

  /** Ticks are pointer targets only; keep focus where it was. */
  private handleTickMouseDown = (event: MouseEvent) => {
    event.preventDefault();
  };

  /** Record the requested destination. Navigation itself stays native. */
  private handleAnchorClick = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(".table-of-contents__link");
    if (!link || !this.host.contains(link)) return;
    const id = sectionIdFromLink(link);
    if (id != null) this.intentId = id;
    // A pointer activation of an explicitly opened panel (touch) returns the
    // page to the reader; hover-opened panels stay while the pointer is there.
    if (event.detail > 0 && this.railOpen) this.railOpen = false;
    if (event.detail === 0 && id != null && this.drawsLines()) this.focusHeadingAfter(event, link, id);
    this.scheduleFrame();
  };

  /**
   * lines: a link followed with the keyboard hands focus to its heading once
   * every listener has run and the page has moved there, so a keyboard or
   * screen reader user reads on from the heading (WCAG 2.4.3); the panel then
   * closes as focus leaves it. Following an in-page link may already have
   * dropped focus to the body (Chrome does, starting the next Tab at the
   * heading). A heading inside an editing host belongs to its engine: the
   * product puts the caret there from its own click listener.
   */
  private focusHeadingAfter(event: MouseEvent, link: HTMLAnchorElement, id: string) {
    setTimeout(() => {
      const active = link.ownerDocument.activeElement;
      // A listener that took the navigation or moved focus itself wins.
      if (event.defaultPrevented || (active && active !== link && active !== link.ownerDocument.body)) return;
      const target = this.resolveDestination(id);
      if (!target || target.isContentEditable) return;
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
        target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
      }
      target.focus({ preventScroll: true });
    });
  }

  private handleDocumentPointerDown = (event: PointerEvent) => {
    if (event.target instanceof Node && this.host.contains(event.target)) return;
    this.railOpen = false;
    this.railHover = false;
  };

  /**
   * A panel the pointer opened closes on Escape wherever focus is, so it can
   * be dismissed without moving the pointer (WCAG 1.4.13); it stays closed
   * until the pointer leaves. Escape inside the navigation is answered by
   * handleRailKeyDown, and an overlay that handled Escape first keeps it.
   */
  private handleDocumentKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || this.normalizedMode() !== "rail") return;
    if (!this.railHover || this.railDismissed || this.railOpen) return;
    if (event.target instanceof Node && this.host.contains(event.target)) return;
    this.railDismissed = true;
    this.hoveredSectionId = null;
    this.requestUpdate();
  };

  private syncRailPosition() {
    const nav = this.nav();
    if (!nav || !nav.isConnected || !this.host.isConnected) return;
    const placement = this.placement();
    const anchored = placement.anchored;
    if (anchored) {
      if (typeof nav.showPopover === "function") {
        nav.setAttribute("popover", "manual");
        if (!nav.matches(":popover-open")) nav.showPopover();
      }
      if (!this.positioner) {
        this.positioner = createRailPositioner(
          this.host,
          nav,
          () => {
            const next = this.placement();
            return next.anchored ? { reference: next.reference, edge: next.edge } : { reference: "viewport", edge: next.edge };
          },
          () => this.contentReference(),
          () => this.placePanel(),
          () => this.normalizedMode() === "list",
        );
      }
      this.positioner.update();
    } else {
      this.positioner?.destroy();
      this.positioner = undefined;
      if (nav.hasAttribute("popover")) {
        if (nav.matches(":popover-open")) nav.hidePopover();
        nav.removeAttribute("popover");
      }
    }
  }

  /**
   * The content edge for content-left and content-right.
   *
   * Content is where the linked sections live, not a wrapper chosen by class:
   * inside a Content Layout it is every block of the layouts that hold the
   * destinations (`[data-content-layout-block]`, the pattern's public block
   * hook), so a wide lane of media between the headings is content too and
   * the rail stands beside the widest one instead of over it. A full lane runs
   * edge to edge by design and is left out, and so is a block holding this
   * navigation. Elsewhere it is the lowest common ancestor of the
   * destinations. Without resolvable destinations the host's parent element
   * is the reference.
   */
  private contentReference(): { extent: InlineExtent | null; elements: HTMLElement[] } {
    const targets = this.anchorRows()
      .map(link => sectionIdFromLink(link))
      .map(id => (id ? this.resolveDestination(id) : null))
      .filter((target): target is HTMLElement => Boolean(target && target.getClientRects().length));
    if (!targets.length) {
      const parent = this.host.parentElement;
      return parent ? { extent: contentExtent(parent), elements: [parent] } : { extent: null, elements: [] };
    }
    const layouts = [...new Set(targets.map(target => target.closest<HTMLElement>(".content-layout")).filter((layout): layout is HTMLElement => Boolean(layout)))];
    const elements = layouts.length
      ? layouts
          .flatMap(layout => [...layout.querySelectorAll<HTMLElement>("[data-content-layout-block], .content-layout__block")])
          .filter(block => !block.closest('[data-lane="full"]') && !block.contains(this.host) && block.getClientRects().length)
      : [lowestCommonAncestor(targets) ?? targets[0]];
    if (!elements.length) elements.push(...targets);
    const extents = elements.map(element => (layouts.length ? element.getBoundingClientRect() : contentExtent(element)));
    return {
      extent: {
        left: Math.min(...extents.map(extent => extent.left)),
        right: Math.max(...extents.map(extent => extent.right)),
      },
      elements,
    };
  }

  private handleContentMutation = (records: MutationRecord[]) => {
    // Class changes on rows are the component's own state writes or consumer
    // current markers; only structure, labels, and destinations need a resync.
    const structural = records.some(record => record.type !== "attributes" || record.attributeName === "href");
    this.syncCurrentMarker();
    if (structural) this.syncRailItems();
    else if (!this.tracking.length) this.scheduleFrame();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasLoaded) requestAnimationFrame(() => {
      if (this.host.isConnected) this.connectRuntime();
    });
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.hasLoaded = true;
    this.connectRuntime();
  }

  private connectRuntime() {
    this.disconnectRuntime();
    const view = this.host.ownerDocument.defaultView;
    this.resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(this.scheduleFrame) : undefined;
    const nav = this.nav();
    const panel = nav?.querySelector<HTMLElement>(".table-of-contents__panel");
    if (panel) this.resizeObserver?.observe(panel);
    this.syncCurrentMarker();
    this.railSignature = "";
    this.syncRailItems();
    this.syncRailPosition();
    this.indicatorObserver = new MutationObserver(this.handleContentMutation);
    this.indicatorObserver.observe(this.host, {
      attributes: true,
      attributeFilter: ["class", "aria-current", "href"],
      characterData: true,
      childList: true,
      subtree: true,
    });
    view?.addEventListener("resize", this.syncCurrentMarker);
    view?.addEventListener("resize", this.scheduleFrame);
    view?.addEventListener("hashchange", this.handleHashChange);
    view?.addEventListener("popstate", this.handleHashChange);
    view?.addEventListener("load", this.handleWindowLoad);
    this.host.ownerDocument.fonts?.addEventListener("loadingdone", this.scheduleFrame);
    document.addEventListener("pointerdown", this.handleDocumentPointerDown, true);
    document.addEventListener("keydown", this.handleDocumentKeyDown);
  }

  private handleWindowLoad = () => {
    this.railSignature = "";
    this.syncRailItems();
  };

  private disconnectRuntime() {
    const view = this.host.ownerDocument.defaultView;
    if (this.indicatorFrame) cancelAnimationFrame(this.indicatorFrame);
    if (this.frameId) cancelAnimationFrame(this.frameId);
    this.indicatorFrame = 0;
    this.frameId = 0;
    this.indicatorObserver?.disconnect();
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    this.disconnectTracking();
    view?.removeEventListener("resize", this.syncCurrentMarker);
    view?.removeEventListener("resize", this.scheduleFrame);
    view?.removeEventListener("hashchange", this.handleHashChange);
    view?.removeEventListener("popstate", this.handleHashChange);
    view?.removeEventListener("load", this.handleWindowLoad);
    this.host.ownerDocument.fonts?.removeEventListener("loadingdone", this.scheduleFrame);
    document.removeEventListener("pointerdown", this.handleDocumentPointerDown, true);
    document.removeEventListener("keydown", this.handleDocumentKeyDown);
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (this.normalizedMode() !== "rail" && this.railOpen) {
      this.railOpen = false;
    }
    this.syncCurrentMarker();
    this.syncRailItems();
    this.syncRailPosition();
    // Place synchronously after render so an opening panel is aligned before
    // its first paint instead of appearing at a provisional position.
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
    }
    this.runFrame();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.disconnectRuntime();
    this.positioner?.destroy();
    this.positioner = undefined;
  }

  render() {
    const railOpen = this.isRailOpen();
    const rail = this.normalizedMode() === "rail";
    const lines = this.drawsLines();
    const labelOnly = rail && !lines && railOpen && this.normalizedPanel() === "single" && !this.railOpen && !this.forcedRailOpen();
    const slots = resolveContentSlots(this.slots, TABLE_OF_CONTENTS_CONTENT_SLOTS);
    const size = this.normalizedSize();
    const classes = Object.fromEntries(this.classes().split(" ").map((name) => [name, true]));
    const ticks = this.railItems.map((item) => html`<a class="table-of-contents__tick" href=${item.href} tabindex="-1" aria-hidden="true" data-section-id=${item.id} data-toc-level=${item.level} @click=${this.handleTickClick} @mousedown=${this.handleTickMouseDown}><span class="table-of-contents__tick-mark"></span></a>`);

    // The appearance boundary swaps Brand state tokens for the rows, and the
    // list receives the same boundary so it keeps the Brand state tokens.
    // Keyboard, assistive technology, and a tap use the rail disclosure button,
    // a sliding finger scrubs the rail (handleRailPointerDown);
    // fine pointers reach the tick links painted above it. A rail without
    // links is not drawn, so it never leaves an empty control in the tab order.
    return html`<nav class=${classMap(classes)} ?hidden=${rail && !this.railItems.length} data-lines=${ifDefined(lines ? "" : undefined)} data-appearance=${this.normalizedAppearance()} data-container-surface=${this.normalizedSurface()} data-size=${ifDefined(size)} aria-label=${this.label} data-rail-open=${ifDefined(railOpen ? "" : undefined)} @keydown=${this.handleRailKeyDown} @click=${this.handleAnchorClick} @pointerleave=${this.handleRailPointerLeave} @focusin=${this.handleFocusIn} @focusout=${this.handleRailFocusOut}><div class="table-of-contents__rail" ?hidden=${!rail} @pointerdown=${this.handleRailPointerDown} @pointermove=${this.handleRailPointerMove} @pointerenter=${this.handleRailPointerMove} @pointerup=${this.handleRailPointerUp} @pointercancel=${this.handleRailPointerCancel}><button type="button" class="table-of-contents__rail-toggle" aria-label=${this.label} aria-expanded=${railOpen && !labelOnly ? "true" : "false"} aria-controls=${this.railId} @focus=${this.handleToggleFocus} @click=${this.handleToggleClick}></button><span class="table-of-contents__ticks">${ticks}</span></div><div class="table-of-contents__panel" id=${this.railId} ?hidden=${rail && !railOpen} data-panel=${labelOnly ? "single" : "all"} @pointerover=${this.handlePanelPointerOver}><div class="table-of-contents__preview" ?hidden=${!labelOnly}></div><div class="table-of-contents__heading-slot" ?hidden=${labelOnly}>${this.slotted("heading")}</div><n-list class="table-of-contents__list" ?hidden=${labelOnly} slots=${ifDefined(slots?.join(" "))} label=${this.label} emphasis=${this.normalizedEmphasis()} appearance=${this.normalizedAppearance()} border-radius=${ifDefined(this.normalizedRadius())} start-accessory-vertical-align="center" end-accessory-vertical-align="center" surface=${this.normalizedSurface()} divider-style="none">${this.slotted()}</n-list></div></nav>`;
  }
}
