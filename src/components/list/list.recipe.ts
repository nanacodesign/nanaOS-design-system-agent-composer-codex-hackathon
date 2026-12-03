import { html, type PropertyValues } from "lit";
import { reorderDialogButton } from "../dialog/reorder-dialog";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";
import { createContentSlotVisibility, type ContentSlotElement } from "../axes/content-slot-elements";
import { installTextEdges, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";

import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";
import {
  ROW_SURFACE_DEFAULTS,
  ROW_SURFACE_DIVIDER_STYLES,
  type RowSurfaceDividerStyle,
} from "../../capabilities/surface/row-surface/row-surface";

const LIST_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "avatar", "start-tag", "end-tag", "meta"],
  defaults: ["label"],
  required: ["label"],
  exclusive: [["start-icon", "avatar", "start-tag"], ["end-icon", "end-tag", "meta"]],
} as const;

const LIST_SIZES = ["14", "16", "18"] as const;
const LIST_EMPHASES = ["base", "dim1", "dim2", "dim3"] as const;
const LIST_BORDER_RADII = ["0", "8", "16", "24", "32", "800"] as const;
const LIST_ACCESSORY_VERTICAL_ALIGNS = ["start", "center", "end"] as const;
const LIST_WIDTHS = ["full", "content"] as const;
const LIST_DIVIDER_STYLES = ROW_SURFACE_DIVIDER_STYLES;
const LIST_REORDER_HANDLES = ["none", "invisible", "auto-hide", "visible"] as const;
const LIST_REORDER_STYLES = ["live", "indicator"] as const;
const LIST_HOVER_EFFECTS = ["fill", "media-zoom"] as const;
const LIST_DIM_SIBLINGS = ["50", "30"] as const;
const LIST_MEDIA_TONES = ["color", "grayscale"] as const;
const LIST_FOLDS = ["none", "headline"] as const;
const LIST_TRUNCATES = ["none", "ellipsis", "fade"] as const;
// The one-line row text that truncate ellipsis and fade end.
const LIST_TRUNCATE_TEXT = ".list__item-label:not(.typography-composition), .typography-composition [data-composition-role]";

export type ListSize = (typeof LIST_SIZES)[number];
export type ListEmphasis = (typeof LIST_EMPHASES)[number];
export type ListBorderRadius = (typeof LIST_BORDER_RADII)[number];
export type ListAccessoryVerticalAlign = (typeof LIST_ACCESSORY_VERTICAL_ALIGNS)[number];
export type ListWidth = (typeof LIST_WIDTHS)[number];
export type ListDividerStyle = RowSurfaceDividerStyle;
export type ListReorderHandle = (typeof LIST_REORDER_HANDLES)[number];
export type ListReorderStyle = (typeof LIST_REORDER_STYLES)[number];
export type ListMediaTone = (typeof LIST_MEDIA_TONES)[number];
export type ListDimSiblings = (typeof LIST_DIM_SIBLINGS)[number];
export type ListFold = (typeof LIST_FOLDS)[number];
export type ListTruncate = (typeof LIST_TRUNCATES)[number];
type ListAccessory = "none" | "start" | "end" | "both";

/** The side rails a set of row content slots reserves: data-accessory on the internal .list. */
function listRails(slots: readonly string[]): ListAccessory {
  const start = slots.some((slot) => slot.startsWith("start-") || slot === "avatar");
  const end = slots.some((slot) => slot.startsWith("end-") || slot === "meta");
  return start && end ? "both" : start ? "start" : end ? "end" : "none";
}

const labelRows =
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Dashboard</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Projects</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-label\">Components</span></a>";
// Rows that carry a Media frame, for the mediaTone and media-zoom examples.
const mediaRows =
  "<a class=\"list__item\" href=\"#\"><n-media ratio=\"16-9\" fit=\"cover\" border-radius=\"8\"><img src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"></n-media><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Blue orb</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">A sphere lit from the left.</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><n-media ratio=\"16-9\" fit=\"cover\" border-radius=\"8\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"\"></n-media><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Pink macaron</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">On a split pink and pale blue ground.</span></div></a>";
const titleAndBodyRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Release notes</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Design token updates and component changes.</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Migration guide</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Steps for adopting the latest recipe contract.</span></div></a>";
const titleAndBodyRows14 =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:14/body:14\"><strong class=\"typography-title-14\" data-composition-role=\"title\" data-composition-slot=\"title\">Release notes</strong><span class=\"typography-body-14\" data-composition-role=\"body\" data-composition-slot=\"body\">Design token updates and component changes.</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:14/body:14\"><strong class=\"typography-title-14\" data-composition-role=\"title\" data-composition-slot=\"title\">Migration guide</strong><span class=\"typography-body-14\" data-composition-role=\"body\" data-composition-slot=\"body\">Steps for adopting the latest recipe contract.</span></div></a>";
const truncatedRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Design system migration plan and phased implementation notes for the cross-platform workspace navigation experience</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Quarterly planning notes for the component inventory, ownership model, and release coordination workflow</span></div></a>";
const metadataRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12/title:16\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Owner</span><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Design Systems</strong></div></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12/title:16\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Updated</span><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">2 Jun 2026</strong></div></a>";
const statusRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Ready · Catalog handoff</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Preview, contract, and package artifacts are aligned.</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Next · Visual QA</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Open the generated catalog page and inspect row rhythm.</span></div></a>";
const activityRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Design review · Today, 3:30 PM</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Review Text Composition usage before package build.</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Contract check · Tomorrow</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Confirm generated component metadata stays in sync.</span></div></a>";
const staticRows =
  "<div class=\"list__item\" type=\"button\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Catalog build</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Generated pages are ready for review.</span></div></div>" +
  "<div class=\"list__item\" type=\"button\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Contract sync</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Component metadata matches the recipe source.</span></div></div>";
const iconRows =
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">home</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Dashboard</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">book_2</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Projects</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">tune</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Settings</span></div></a>";
const endIconRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Release notes</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Design token updates and component changes.</span></div><span class=\"list__item-icon icon\" aria-hidden=\"true\">chevron_right</span></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Migration guide</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Steps for adopting the latest recipe contract.</span></div><span class=\"list__item-icon icon\" aria-hidden=\"true\">arrow_forward</span></a>";
const endIconLabelRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Changelog</span></div><span class=\"list__item-icon icon\" aria-hidden=\"true\">chevron_right</span></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">API reference</span></div><span class=\"list__item-icon icon\" aria-hidden=\"true\">arrow_forward</span></a>";
const bothIconRows =
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">book_2</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Release notes</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Design token updates and component changes.</span></div><span class=\"list__item-end tag tag--outlined tag--14\">6h</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">deployed_code</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Migration guide</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Steps for adopting the latest recipe contract.</span></div><span class=\"list__item-end spinner\" role=\"status\" data-size=\"14\" data-label-hidden><span class=\"spinner__icon\" aria-hidden=\"true\"></span><span class=\"spinner__label\">Syncing</span></span></a>";
const bothIconLabelRows =
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">book_2</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Changelog</span></div><span class=\"list__item-end icon\" aria-hidden=\"true\">arrow_forward</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">deployed_code</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">API reference</span></div><span class=\"list__item-end icon\" aria-hidden=\"true\">arrow_outward</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">terminal</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">New command</span></div><span class=\"list__item-end icon\" aria-hidden=\"true\">add</span></a>" +
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">warning</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Dismiss alert</span></div><span class=\"list__item-end icon\" aria-hidden=\"true\">close</span></a>";
const sortableRows =
  "<button class=\"list__item\" type=\"button\"><span class=\"list__reorder-handle icon\" aria-hidden=\"true\">drag_indicator</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Notifications</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Move row priority with drag or arrow keys.</span></div><span class=\"list__item-end tag tag--outlined tag--14\">1</span></button>" +
  "<button class=\"list__item\" type=\"button\"><span class=\"list__reorder-handle icon\" aria-hidden=\"true\">drag_indicator</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Privacy</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Sortable rows stay compact for settings menus.</span></div><span class=\"list__item-end tag tag--outlined tag--14\">2</span></button>" +
  "<button class=\"list__item\" type=\"button\"><span class=\"list__reorder-handle icon\" aria-hidden=\"true\">drag_indicator</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Billing</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Reorder Handle capability owns reorder behavior.</span></div><span class=\"list__item-end tag tag--outlined tag--14\">3</span></button>" +
  "<button class=\"list__item\" type=\"button\"><span class=\"list__reorder-handle icon\" aria-hidden=\"true\">drag_indicator</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Integrations</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Drop targets highlight as rows move.</span></div><span class=\"list__item-end tag tag--outlined tag--14\">4</span></button>";
const emphasisRows =
  "<a class=\"list__item\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">home</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Default row</span></div></a>" +
  "<a class=\"list__item is-hover\" href=\"#\"><span class=\"list__item-icon icon\" aria-hidden=\"true\">tune</span><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Hover row</span></div></a>";
const emphasisCompositionRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Ready · Catalog handoff</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Preview, contract, and package artifacts are aligned.</span></div></a>" +
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Design review · Today, 3:30 PM</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Review Text Composition usage before package build.</span></div></a>";
const radiusRows =
  "<a class=\"list__item\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Default row</span></div></a>" +
  "<a class=\"list__item is-hover\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Hover row</span></div></a>" +
  "<a class=\"list__item is-active\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Active row</span></div></a>";
const hoverRow = "<a class=\"list__item is-hover\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Hovered row</span></div></a>";
const highlightedRow = "<a class=\"list__item\" data-highlighted href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Highlighted row</span></div></a>";
const activeRow = "<a class=\"list__item is-active\" href=\"#\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/label:12\"><span class=\"typography-label-12\" data-composition-role=\"label\" data-composition-slot=\"label\">Pressing row</span></div></a>";

const listRecipe = defineRecipe({
  name: "List",
  slug: "list",
  reconciliation: {
    signals: ["list-item", "listitem", "item-list", "list-row"],
  },
  tag: "n-list",
  description: "Vertical row group for navigation, metadata, status, and content lists.",
  version: "7.1.0",
  source: "src/components/list/list.recipe.ts",
  summary:
    "Recipe-backed list container. Row text uses a concrete address-backed Typography Text Composition or a single-slot label composition. Static div rows stay visually neutral, while native anchor and button rows receive hover, active, pointer, and focus feedback from their actual semantics. The Web Component renders an internal .list wrapper with hover effects, sibling dim opacity, media tone, text composition, size, emphasis, borderRadius, side rails (from slots, else from the rows), independent start/end accessory vertical alignment, width, container surface, dividerStyle, truncate and fold data attributes while preserving slotted row markup.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral keeps System row feedback; brand uses Brand ink and the Brand hover and pressed planes on enabled interactive or explicitly highlighted rows." },
    {
      name: "hoverEffects",
      type: "string",
      default: "fill",
      description: "Space-separated row hover feedback: fill and media-zoom. Defaults to fill. fill paints the Surface State hover plane behind the hovered row. media-zoom enlarges the visual inside the hovered row's Media frame by --interaction-media-hover-scale while the frame keeps its bounds, and releases it while pressed. Combine them, or pass an empty string to disable both. Sibling dimming uses dimSiblings instead. Pressed, highlighted, focus, and disabled feedback are unaffected.",
    },
    {
      name: "dimSiblings",
      attribute: "dim-siblings",
      type: [...LIST_DIM_SIBLINGS],
      description: "Opacity percentage for the other rows while an enabled link or button row is hovered or a row holds keyboard focus: 50 leaves 50% opacity and 30 leaves 30%. Omit dimSiblings to leave every row at full opacity. The hovered and keyboard-focused rows and their dividers stay at full strength.",
    },
    {
      name: "mediaTone",
      type: [...LIST_MEDIA_TONES],
      default: "color",
      description:
        "Colour of each row's Media frame at rest. color keeps it as authored; grayscale grays it (--interaction-media-rest-grayscale) and restores colour while the row is hovered or holds keyboard focus, so a list of pictures reads as one set.",
    },
    { name: "slots", type: "string", default: "", description: "Space-separated row content selection: label, start-icon, end-icon, avatar, start-tag, end-tag, meta. label keeps each complete text composition. A row region's slot comes from its data-content-slot, or from the .list__item-icon and .list__item-end anatomy classes when it has none. Blank or omitted slots shows every authored region, and the List reserves the start and end rails its rows carry. List size still scales standard accessories." },
    {
      name: "surface",
      attribute: "surface",
      type: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
      default: "outlined",
      description: "List container surface. outlined is the default; elevated adds a soft shadow and transparent removes the frame.",
    },
    {
      name: "label",
      type: "string",
      default: "",
      description: "Optional accessible label for the list region.",
    },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size in pixels. Padding, internal spacing, and related anatomy follow the selected size; compact reduces row insets while preserving the reading scale. An omitted size follows the nearest size context, else 16." },
    { name: "compact", type: "boolean", default: false, description: "Reduce row padding without changing text size, accessories, or content gap. Sizes 14/16/18 use padding 8/12/16 instead of 12/16/20. In both modes, rows fit their content above the 32px activation target floor. Omit compact for the default padding." },
    { name: "choice", type: "boolean", default: false, description: "Match Radio List row geometry for choices and commands: block padding 10, inline padding 12, row and accessory gaps 8, and a 32px activation floor at every size. Takes precedence over compact. Typography and icons keep their selected size; this visual modifier adds no selection state or ARIA role." },
    {
      name: "emphasis",
      type: ["base", "dim1", "dim2", "dim3"],
      default: "base",
      description:
        "Foreground emphasis for the whole row: base, dim1, dim2, or dim3. Each uses its matching foreground token; dim2 is for reading content on background-default or background-dim1, and dim3 is the quiet UI rung. Enabled hover, pressing, and current states share Row Surface ink feedback and lift the complete row to the hover foreground without changing font weight.",
    },
    {
      name: "borderRadius",
      type: ["0", "8", "16", "24", "32", "800"],
      default: "",
      description:
        "Shared row-surface frame radius. Omitted follows size 14/16/18 with 6/8/8px corners. Explicit border-radius takes precedence.",
    },
    {
      name: "startAccessoryVerticalAlign",
      type: ["start", "center", "end"],
      default: "center",
      description:
        "Vertical alignment for start accessory content. start, center, and end align it to the row's block-start, vertical center, or block-end independently of the end accessory.",
    },
    {
      name: "endAccessoryVerticalAlign",
      type: ["start", "center", "end"],
      default: "center",
      description:
        "Vertical alignment for end accessory content. start, center, and end align it to the row's block-start, vertical center, or block-end independently of the start accessory.",
    },
    {
      name: "width",
      type: ["full", "content"],
      default: "full",
      description:
        "Container and row-content width behavior. full fills the parent and stretches labels or Text Compositions across the available row; content shrinks to row content while staying constrained by the parent.",
    },
    {
      name: "dividerStyle",
      type: ["solid", "dashed", "none"],
      default: "solid",
      description:
        "Shared row-surface separator style. The HTML attribute is divider-style.",
    },
    {
      name: "truncate",
      typeName: "ListTruncate",
      type: [...LIST_TRUNCATES],
      default: "none",
      description:
        "How each standalone label or Text Composition slot ends when it is longer than the row. none wraps it. ellipsis keeps it to one line and cuts it with an ellipsis. fade keeps it to one line and fades its end out over --dimension-24 when, and only when, it runs past the row. The full text stays available to assistive technology.",
    },
    {
      name: "fold",
      type: [...LIST_FOLDS],
      default: "none",
      description:
        "How rows answer a narrow List. none keeps every row line at every width. headline folds each row to the first child of its Text Composition (the headline line, or the title of a flat composition) below 600px of the List's own inline size: the lines after it and the row's Media frame leave, and the start and end slots stay, so a long index reads as a list of titles on a phone. Needs width=full, since the fold measures the List's own width.",
    },
    {
      name: "reorderHandle",
      type: ["none", "invisible", "auto-hide", "visible"],
      default: "none",
      description:
        "Whether rows move, and what a person grabs to move one. none: nothing moves. invisible: no handle shows and the row itself is grabbed. auto-hide and visible show .list__reorder-handle, and then only the handle moves the row. The HTML attribute is reorder-handle.",
    },
    {
      name: "reorderStyle",
      type: ["live", "indicator"],
      default: "live",
      description:
        "What a held row looks like. live: the row follows the pointer and the other rows make room at once. indicator: the rows stay where they are, the held row dims, a copy of it follows the pointer and a line shows where it will land. The HTML attribute is reorder-style.",
    },
    {
      name: "dropDot",
      type: ["start", "both", "none"],
      default: "start",
      description:
        "The dots of the line that shows where a held row will land, with reorder-style indicator: start, a dot at the line's start that names the level it lands at (the default); both, a dot at each end; none, the line alone. It is the Drop place line. The HTML attribute is drop-dot.",
    },
  ],
  contentSlots: LIST_CONTENT_SLOTS,
  variants: {
    appearance: ["neutral", "brand"],
    hoverEffects: [...LIST_HOVER_EFFECTS],
    dimSiblings: [...LIST_DIM_SIBLINGS],
    mediaTone: [...LIST_MEDIA_TONES],
    fold: [...LIST_FOLDS],
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    size: ["14", "16", "18"],
    emphasis: ["base", "dim1", "dim2", "dim3"],
    borderRadius: ["0", "8", "16", "24", "32", "800"],
    startAccessoryVerticalAlign: ["start", "center", "end"],
    endAccessoryVerticalAlign: ["start", "center", "end"],
    width: ["full", "content"],
    dividerStyle: ["solid", "dashed", "none"],
    truncate: [...LIST_TRUNCATES],
    reorderHandle: ["none", "invisible", "auto-hide", "visible"],
    reorderStyle: ["live", "indicator"],
    dropDot: ["start", "both", "none"],
  },
  sizeRelations: {
    "axis": "size",
    "anchor": "textTypography",
    "relations": {
      rectangleRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Default rectangular corners follow size; explicit radius, round shapes, and joined interior corners retain their own geometry.",
      },
      "textTypography": {
        "kind": "typography-style",
        "family": "body",
        "progression": "strict",
        "values": {
          "14": "body-14-style",
          "16": "body-16-style",
          "18": "body-18-style"
        }
      },
      "inlinePadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20"
        }
      },
      "contentGap": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-6",
          "16": "--spacing-8",
          "18": "--spacing-10"
        }
      },
      "blockPadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20"
        }
      },
      "compactInlinePadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-8",
          "16": "--spacing-12",
          "18": "--spacing-16"
        },
        "note": "Applies only when compact is true. Text size and content gap retain the selected size."
      },
      "compactBlockPadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-8",
          "16": "--spacing-12",
          "18": "--spacing-16"
        },
        "note": "Applies only when compact is true. In both modes, content determines row height above the --target-size-32 activation floor."
      }
    },
    "invariants": {
      "activationTarget": "--target-size-32",
      "choiceBlockPadding": "--spacing-10",
      "choiceInlinePadding": "--spacing-12",
      "choiceRowGap": "--spacing-0",
      "choiceContentGap": "--spacing-8"
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the list: row padding, gaps and corners, row text, meta and row icons",
      markers: ['.list[data-size="{size}"]'],
    }
  },
  playgroundDefaults: { surface: "outlined", dimSiblings: "50" },
  defaults: {
    appearance: "neutral",
    hoverEffects: "fill",
    mediaTone: "color",
    slots: "",
    surface: "outlined",
    label: "",
    size: "16",
    compact: false,
    choice: false,
    emphasis: "base",
    borderRadius: "",
    startAccessoryVerticalAlign: "center",
    endAccessoryVerticalAlign: "center",
    width: "full",
    dividerStyle: "solid",
    truncate: "none",
    fold: "none",
    reorderHandle: "none",
    reorderStyle: "live",
    dropDot: "start",
  },
  previewCss: `
.recipe-preview-examples :where(.data-table__preview-items, .data-table__preview-items) > n-list {
  inline-size: min(var(--container-full), var(--dimension-360));
}

[data-playground-id="list-playground"] .recipe-playground-preview {
  inline-size: min(var(--container-full), var(--container-400));
}

[data-playground-id="list-playground"] .recipe-playground-preview > n-list {
  display: block;
  inline-size: var(--container-full);
  max-inline-size: var(--container-full);
}

[data-playground-id="list-playground"] .recipe-playground-preview > n-list[width="content"] {
  inline-size: fit-content;
}
  `,
  slots: [
    {
      name: "default",
      description:
        "List rows. Use an address-backed .typography-composition root with generic data-composition-role and data-composition-slot hooks.",
      className: "list__item",
      element: "a",
      textComposition: [
        "g14/label:12",
        "g16/label:12",
        "g20/label:14",
        "g16/label:12/title:16",
        "g14/title:14/body:14",
        "g16/title:16/body:16",
        "g16/title:16/body:16:dim3",
        "g16/title:16+body:14:dim3/body:14:dim3",
      ],
    },
  ],
  packageTypes: [
    "ListSize",

    "ListEmphasis",
    "ListAccessoryVerticalAlign",
    "ListWidth",
    "ListDividerStyle",
    "ListReorderHandle",
    "ListReorderStyle",
    "ListMediaTone",
    "ListDimSiblings",
    "ListFold",
    "ListTruncate",
  ],
  tokens: {},
  states: ["default", "hover", "focus-visible", "active", "disabled", "dragged", "drop-target"],
  capabilities: {
    surface: {
      containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY,
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        states: ["hover", "pressing", "disabled"],
        selection: "none; data-highlighted is transient navigation",
      },
      rowSurface: {
        source: "src/capabilities/surface/row-surface/_index.scss",
        attributes: ["size", "choice", "border-radius", "divider-style"],
        textSelector: ".typography-composition [data-composition-role]",
      },
    },
    interaction: {
      nativeControl: "a/button",
      rowClass: "list__item",
      slottedRows: true,
      scrollEdge: { runtime: "interaction/scroll-edge", enabledBy: "truncate=fade: installTextEdges marks each row text that runs past the row" },
      stateSync: [
        "data-hover-effects",
        "data-dim-siblings",
        "data-media-tone",
        "data-size",
        "data-compact",
        "data-choice",
        "data-emphasis",
        "data-radius",
        "data-accessory",
        "data-start-accessory-vertical-align",
        "data-end-accessory-vertical-align",
        "data-width",
        "data-container-surface",
        "data-divider-style",
        "data-truncate",
        "data-fold",
        "data-reorder-handle",
        "data-reorder-style",
        "data-dragged",
        "data-drag-source",
        "data-drop-target",
        "aria-posinset",
        "aria-setsize",
      ],
    reorderHandle: {
        source: "src/capabilities/interaction/reorder-handle/_index.scss",
        attribute: "reorder-handle",
        values: ["none", "invisible", "auto-hide", "visible"],
        handleClass: "list__reorder-handle",
        patternOwnsBehavior: false,
      },
    },
  },
  accessibility: {
    ariaRequirements: [
      "Use anchors for navigational rows and buttons for action rows.",
      "Use div rows for informational content. Static rows keep the default cursor and do not receive hover or active feedback.",
      "Disabled native, data-disabled, and aria-disabled rows suppress pointer feedback. n-list also blocks click, auxiliary click, and Enter/Space activation on owned disabled rows; class-only consumers must provide the same activation guard.",
      "Provide label when a list group needs a distinct accessible name.",
      "Keep each interactive row as one focus target; nested interactive controls belong in Item or a dedicated pattern.",
      "Use button rows for sortable list patterns because moving a row is an action, not navigation.",
      "reorder-handle says what a person grabs and reorder-style what a held row looks like; drag and drop, keyboard movement, and announcements are the capability runtime's.",
      "With reorder-handle auto-hide or visible a sortable row includes a reorder handle node; with invisible the row itself is grabbed. Runtime behavior is owned by interaction/reorder-handle.",
    ],
    requiresFocusVisible: true,
    keyboard: {
      Tab: "Moves through interactive rows in document order.",
      Enter: "Activates the focused anchor or button row.",
      Space: "Activates a focused button row.",
      ArrowUp: "Moves the focused sortable row toward the start when reorder-handle behavior is enabled.",
      ArrowDown: "Moves the focused sortable row toward the end when reorder-handle behavior is enabled.",
      "Alt + ArrowUp / ArrowDown": "Moves the row from any control inside it, unless the keys already mean something there (a text field, a select).",
      Escape: "With reorder-style indicator: puts a held row back.",
    },
  },
  semantics: {
    root: {
      element: "div",
      class: "list",
      requiredAttributes: [
        "data-size",
        "data-emphasis",
        "data-radius",
        "data-accessory",
        "data-start-accessory-vertical-align",
        "data-end-accessory-vertical-align",
        "data-width",
        "data-container-surface",
        "data-divider-style",
        "data-truncate",
        "data-fold",
        "data-reorder-handle",
      ],
    },
    row: { element: "a | button | div", class: "list__item" },
    label: {
      element: "span",
      class: ".typography-composition [data-composition-role='label']",
    },
    icon: {
      element: "span",
      class: "list__item-icon icon | list__item-end",
      requiredAttributes: ["aria-hidden='true' for decorative icon glyphs"],
    },
    reorderHandle: {
      element: "span",
      class: "list__reorder-handle icon",
      requiredAttributes: ["aria-hidden='true'"],
      capability: "interaction/reorder-handle",
    },
    composition: {
      element: "div",
      class: ".typography-composition",
      requiredAttributes: [
        "data-gap",
        "data-composition-id",
        "data-composition-role",
        "data-composition-slot",
        "semantic typography utility class per text slot",
      ],
    },
  },
  markup: {
    compositionTrees: [
      {
        name: "Standalone label row",
        description: "Use this when the row has one compact text value.",
        lines: [
          "n-list[size][emphasis][border-radius][start-accessory-vertical-align][end-accessory-vertical-align][width][surface][divider-style]",
          "- a.list__item[href]",
          "  - .typography-composition[data-composition-id='g16/label:12'][data-gap='16']",
          "    - span.typography-label-12[data-composition-role='label'][data-composition-slot='label']",
        ],
      },
      {
        name: "Text Composition row",
        description:
          "Use this when the row needs a reusable Typography Text Composition.",
        lines: [
          "n-list[size][emphasis][border-radius][start-accessory-vertical-align][end-accessory-vertical-align][width][surface][divider-style]",
          "- a.list__item[href]",
          "  - .typography-composition[data-composition-id='g16/title:16/body:16:dim3'][data-gap='16']",
          "    - semantic typography utility slots with data-composition-role and data-composition-slot",
        ],
      },
      {
        name: "Reorder handle row",
        description:
          "Use this when rows can be reordered. The interaction/reorder-handle capability provides pointer drag and arrow-key movement; rows need no draggable attribute.",
        lines: [
          "n-list[reorder-handle='auto-hide' | 'visible']",
          "- button.list__item",
          "  - span.list__reorder-handle.icon[aria-hidden='true']",
          "  - .typography-composition | semantic text slots",
        ],
      },
      {
        name: "Start accessory row",
        description:
          "Use this when each row needs leading identity, context, or object-type content in the same rail. n-list reserves the start rail from the rows.",
        lines: [
          "n-list",
          "- a.list__item[href]",
          "  - span.list__item-icon.icon[aria-hidden='true']",
          "  - .typography-composition | semantic text slots",
        ],
      },
      {
        name: "End accessory row",
        description:
          "Use this when each row needs an action, status, metadata, or navigation affordance in the end rail. n-list reserves the end rail from the rows.",
        lines: [
          "n-list",
          "- a.list__item[href]",
          "  - .typography-composition | semantic text slots",
          "  - span.list__item-icon.icon[aria-hidden='true'] | .list__item-end",
        ],
      },
      {
        name: "Start and end accessory row",
        description:
          "Use this when each row needs a leading identity/context cue plus an end-side action, status, metadata, or navigation affordance. n-list reserves both rails from the rows.",
        lines: [
          "n-list",
          "- a.list__item[href]",
          "  - span.list__item-icon.icon[aria-hidden='true']",
          "  - .typography-composition | semantic text slots",
          "  - .list__item-end | span.list__item-icon.icon[aria-hidden='true']",
        ],
      },
    ],
  },
  constraints: [
    "appearance=brand changes enabled native link/button hover and pressed states and explicit highlighted/active rows to --brand-color-ink on the scope-swapped Brand hover and pressed planes (--state-hover-background, --state-active-background). Static informational rows, disabled rows, and focus retain their existing treatments.",
    "hoverEffects media-zoom and mediaTone act on each row's Media frame (an n-media inside the row), the way Card's act on .card__media. media-zoom scales the frame's content on hover of an enabled link or button row over --enter-200, back over --exit-200, and releases it on press over --enter-150; the frame clips at its own radius, so row height, frame bounds, and the hairline never change, and reduced motion resolves the scale to 1. mediaTone=grayscale grays the frame at rest and fades the colour back while the row is hovered (hover-capable pointers) or holds keyboard focus-visible; colour never carries the only signal.",
    "hoverEffects is a space-separated set of fill and media-zoom; default fill. fill paints the hover plane on enabled link and button rows; class-only .list markup without data-hover-effects keeps it. dimSiblings independently selects the remaining opacity percentage, 50 or 30. Omission leaves every row at full opacity.",
    "dimSiblings needs a hover-capable pointer for hover and also follows keyboard focus-visible. Other rows transition their opacity over --enter-200 and all rows return at full opacity once the pointer or focus leaves. The hovered row and the keyboard-focused row both keep full strength, including the dividers above and below them, even when they differ, so dimming never fades the focus ring or carries the only signal; static div rows never trigger it. Use dimSiblings with hoverEffects empty for quiet index lists whose rows drive a nearby preview.",
    "slots selects optional direct row regions only. The accessible list label, complete Text Compositions, row actions, selected indicators, and reorder handles retain their own contracts. Optional authored regions may use data-content-slot; consumer hidden state and event handlers are preserved when the selection changes.",
    "Use size to choose readable row text and related anatomy. Enable compact when dense content needs smaller padding at the same text size; do not shrink text to reduce row spacing.",
    "Row interaction styling follows native semantics: enabled a[href] and button rows receive shared Surface State hover and pressing fill. Disabled rows override emphasis without changing row dividers. div rows remain static unless an explicit component state such as data-highlighted or is-active is applied.",
    "List does not own persistent selection. aria-current is a navigation state, data-highlighted is a transient navigation highlight, and .is-active is the forced pressing state that catalog state matrices use; selected row markers belong to the consuming pattern.",
    "Text Composition values are concrete addresses. A standalone label is represented by g14/label:12, g16/label:12, or g20/label:14; it is not a label alias.",
    "Composition roots use .typography-composition with data-composition-id and data-gap; every slot carries a semantic typography utility plus data-composition-role and data-composition-slot.",
    "Address gaps map to the List text ladder: 14, 16, and 20. Title and body sizes are 14, 16, and 18; label sizes are 12, 12, and 14.",
    "A row Avatar with no size follows the List's size context through Avatar's dimension map (24 at 14, 32 at 16, 44 at 18); an explicit Avatar size stays. Row Tags, n-tag or .tag, are never resized: an omitted Tag size follows the List's size context, and an authored one stays.",
    "List size steps plain labels and row icons 14/16/18, avatars 24/32/44, and metadata 12/14/16; row Tags follow the List's size context. Row icon glyphs, including public n-icon content, follow List text size without rewriting the Icon size attribute. Explicit Text Composition addresses remain authoritative and are not resized.",
    "The label slot Playground accepts any valid canonical Text Composition address, including single-line or multi-line compositions not saved in the registry. Clear the input to return to the size-driven plain label.",
    "Size 14, 16, or 18 anchors the base text and coordinates padding, internal spacing, and related anatomy. An omitted size follows the nearest size context, else 16; row Tags receive no size, so an omitted Tag size reads the List's context. Avatar is outside the size context, so n-list maps it from the requested size, else 16 (24/32/44).",
    "All List sizes use --target-size-32 as the minimum row height. Trimmed text, wrapped content, and accessories determine the natural row height above that activation floor; size does not impose a 40/48/56px row track.",
    "compact is a boolean presence modifier, false by default. It reduces all-side row padding from 12/16/20 to 8/12/16 at sizes 14/16/18. Text Compositions, accessory sizes, content gaps, and the activation floor remain unchanged.",
    "choice is a boolean presence modifier, false by default. It shares Radio List's block padding 10, inline padding 12, and group gap 0 through the Row Surface capability. It takes precedence over compact while text and icons follow size. Use choice with surface=transparent, divider-style=none, and border-radius=8 for commands beside Radio List options; each native button or link retains its own semantics.",
    "Emphasis accepts base, dim1, dim2, and dim3 and uses the matching foreground token for the complete row, including icons and presentational accessory slots. Interactive hover and active rows plus explicit highlighted, active, and aria-current states lift the full row to --state-hover-foreground.",
    "borderRadius uses the shared row-surface values 0, 8, 16, 24, 32, and 800. Omitted follows size 14/16/18 with 6/8/8px outer corners; explicit values remain authoritative.",
    "Side rails follow the rows. With slots, n-list reserves the start and end rails of the selected slots; without it, the rails of the visible start and end regions its rows carry. Class-only .list markup writes data-accessory none, start, end, or both to match its rows.",
    "startAccessoryVerticalAlign and endAccessoryVerticalAlign are independent start, center, or end axes. Both default to center so all slots share the vertical center of the row.",
    "Use start for leading identity, context, or object-type cues. Use end for secondary actions, status, metadata, or navigation affordances.",
    "Use .list__item-end for compact end accessories such as Tag, Spinner, or approved icon glyphs when the end content is wider or richer than a plain icon rail.",
    "Icon glyphs render through .icon; do not place inline SVG or brand marks in list rows.",
    "Use [data-highlighted] for the row currently highlighted by pointer or keyboard navigation. Do not reuse .is-active for transient navigation highlight.",
    "width values are full or content. full is the default and stretches the host, internal container, rows, labels, and Text Compositions across the available parent width; content uses intrinsic sizing and stays parent-constrained.",
    "surface values follow the shared container-style capability; transparent removes the outer list container without removing row dividers.",
    "dividerStyle uses the shared row-surface values solid, dashed, and none; divider-style=none removes row separators without changing the outer frame.",
    "truncate is none by default: row text wraps. ellipsis keeps each standalone label or Text Composition slot on one line and cuts it with an ellipsis. fade keeps it on one line and, only when it runs past the row, fades its inline end out over --dimension-24 through the Scroll Edge text edge (installTextEdges); a text that fits shows every letter. Any other value, the empty string of a bare truncate attribute included, reads as none. The full text remains available to assistive technology, and forced colors removes the fade.",
    "fold is none by default. fold=headline declares the List its own inline-size container and, below 600px of it, hides every child of a row's Text Composition after the first and the row's Media frame (n-media or .media); start and end slots, plain labels and the row's own padding stay. It needs width=full: inline-size containment would collapse a width=content List, so the container is not declared for one. Products that need a summary on a phone keep fold=none.",
    "reorderHandle values are none, invisible, auto-hide, or visible; it consumes the shared interaction/reorder-handle capability. invisible shows no handle: a press on the row that travels, or a finger held on it, picks the row up, and a control inside the row keeps its own press.",
    "reorderStyle is live or indicator. live moves the held row with the pointer while the other rows make room. indicator leaves every row in place until the release: the held row dims, a copy of it follows the pointer, and a line with a ring at its start shows where it will land; Escape puts it back.",
    "An active List offers Change order after its rows. Its Dialog moves one original row at a time with Move up and Move down. A Repeater supplies these commands in its row menu.",
    "Rows that opt into reorderHandle include a .list__reorder-handle.icon node separate from .list__item-icon, so row icons and movement affordances do not share one slot.",
    "List does not own reorder mechanics; use interaction/reorder-handle for drag/drop, keyboard movement, and live announcements.",
    "Use data-dragged and data-drop-target only with app-level pointer and keyboard move affordances.",
    "Do not nest card surfaces inside list rows.",
    "Do not add list-specific title/body/meta slots when an address-backed Typography Text Composition already expresses the stack.",
  ],
  previewGroupOrder: [
    "Text Composition",
    "Truncate",
    "Fold",
    "Size",
    "Compact",
    "Choice",
    "Emphasis",
    "Slots",
    "Accessory Alignment",
    "Sizes",
    "Width",
    "Surface",
    "Divider",
    "Radius",
    "Interaction",
    "Hover Effects",
    "State",
  ],
  examples: [
    {
      id: "choice-rows",
      title: "choice=true",
      group: "Choice",
      props: { label: "Project actions", size: "16", choice: "true", surface: "transparent", dividerStyle: "none", borderRadius: "8", slots: "label start-icon" },
      html: '<div class="list" data-size="16" data-choice data-container-surface="transparent" data-divider-style="none" data-radius="8" data-accessory="start" aria-label="Project actions"><button class="list__item" type="button"><span class="list__item-icon icon" aria-hidden="true">add</span><span class="list__item-label">New project</span></button><button class="list__item" type="button"><span class="list__item-icon icon" aria-hidden="true">close</span><span class="list__item-label">Don\'t work in a project</span></button></div>',
      webComponentHtml: '<n-list size="16" choice surface="transparent" divider-style="none" border-radius="8" slots="label start-icon" label="Project actions"><button class="list__item" type="button"><span class="list__item-icon icon" aria-hidden="true">add</span><span class="list__item-label">New project</span></button><button class="list__item" type="button"><span class="list__item-icon icon" aria-hidden="true">close</span><span class="list__item-label">Don\'t work in a project</span></button></n-list>',
    },
    {
      id: "compact-off",
      title: "compact=false",
      group: "Compact",
      props: { label: "Default project padding", size: "16" },
      html: '<div class="list" data-size="16" aria-label="Default project padding">' + labelRows + '</div>',
      webComponentHtml: '<n-list label="Default project padding" size="16">' + labelRows + '</n-list>',
    },
    {
      id: "compact-on",
      title: "compact=true",
      group: "Compact",
      props: { label: "Compact project padding", size: "16", compact: "true" },
      html: '<div class="list" data-size="16" data-compact aria-label="Compact project padding">' + labelRows + '</div>',
      webComponentHtml: '<n-list label="Compact project padding" size="16" compact>' + labelRows + '</n-list>',
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", label: "Project navigation" },
      html: '<div class="list" data-appearance="brand" aria-label="Project navigation"><a class="list__item" href="#overview"><span class="list__item-label">Overview</span></a><a class="list__item" href="#details" data-highlighted><span class="list__item-label">Details</span></a></div>',
      webComponentHtml: '<n-list appearance="brand" label="Project navigation"><a class="list__item" href="#overview"><span class="list__item-label">Overview</span></a><a class="list__item" href="#details" data-highlighted><span class="list__item-label">Details</span></a></n-list>',
    },
    {
      id: "default",
      title: "g16/label:12",
      group: "Text Composition",
      props: { label: "Workspace navigation", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "16" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="16" aria-label="Workspace navigation">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Workspace navigation" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="16">' + labelRows + "</n-list>",
    },
    {
      id: "truncate-ellipsis",
      title: "truncate=ellipsis",
      group: "Truncate",
      props: { label: "Truncated project notes", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0", truncate: "ellipsis" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" data-truncate="ellipsis" aria-label="Truncated project notes">' + truncatedRows + "</div>",
      webComponentHtml: '<n-list label="Truncated project notes" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0" truncate="ellipsis">' + truncatedRows + "</n-list>",
    },
    {
      id: "truncate-fade",
      title: "truncate=fade",
      group: "Truncate",
      props: { label: "Faded project notes", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0", truncate: "fade" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" data-truncate="fade" aria-label="Faded project notes">' + truncatedRows + "</div>",
      webComponentHtml: '<n-list label="Faded project notes" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0" truncate="fade">' + truncatedRows + "</n-list>",
    },
    {
      id: "composition-g16-label12-title16",
      title: "g16/label:12/title:16",
      group: "Text Composition",
      props: { label: "Metadata list", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Metadata list">' + metadataRows + "</div>",
      webComponentHtml: '<n-list label="Metadata list" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + metadataRows + "</n-list>",
    },
    {
      id: "composition-g16-title16-body16",
      title: "g16/title:16/body:16:dim3",
      group: "Text Composition",
      props: { label: "Content index", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Content index">' + titleAndBodyRows + "</div>",
      webComponentHtml: '<n-list label="Content index" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + titleAndBodyRows + "</n-list>",
    },
    {
      id: "composition-g16-label12-title16-body16",
      title: "g16/title:16/body:16:dim3",
      group: "Text Composition",
      props: { label: "Status list", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Status list">' + statusRows + "</div>",
      webComponentHtml: '<n-list label="Status list" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + statusRows + "</n-list>",
    },
    {
      id: "composition-g16-title16-label12-body16",
      title: "g16/title:16/body:16:dim3",
      group: "Text Composition",
      props: { label: "Activity list", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Activity list">' + activityRows + "</div>",
      webComponentHtml: '<n-list label="Activity list" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + activityRows + "</n-list>",
    },
    {
      id: "size-14",
      title: "Size 14",
      group: "Size",
      props: { label: "Size 14", size: "14", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="14" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Size 14">' + titleAndBodyRows14 + "</div>",
      webComponentHtml: '<n-list label="Size 14" size="14" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + titleAndBodyRows14 + "</n-list>",
    },
    {
      id: "size-16",
      title: "Size 16",
      group: "Size",
      props: { label: "Size 16", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Size 16">' + titleAndBodyRows + "</div>",
      webComponentHtml: '<n-list label="Size 16" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + titleAndBodyRows + "</n-list>",
    },
    {
      id: "size-18",
      title: "Size 18",
      group: "Size",
      props: { label: "Size 18", size: "18", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="18" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Size 18">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Size 18" size="18" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + labelRows + "</n-list>",
    },
    {
      id: "emphasis-base",
      title: "Base",
      group: "Emphasis",
      props: { label: "Base emphasis", size: "16", width: "full", surface: "transparent", dividerStyle: "none", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="start" data-width="full" data-container-surface="transparent" data-divider-style="none" data-emphasis="base" data-radius="0" aria-label="Base emphasis">' + emphasisRows + "</div>",
      webComponentHtml: '<n-list label="Base emphasis" size="16" width="full" surface="transparent" divider-style="none" emphasis="base" border-radius="0">' + emphasisRows + "</n-list>",
    },
    {
      id: "emphasis-dim1",
      title: "Dim 1",
      group: "Emphasis",
      props: { label: "Dim 1 emphasis", size: "16", width: "full", surface: "transparent", dividerStyle: "none", emphasis: "dim1", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="start" data-width="full" data-container-surface="transparent" data-divider-style="none" data-emphasis="dim1" data-radius="0" aria-label="Dim 1 emphasis">' + emphasisRows + "</div>",
      webComponentHtml: '<n-list label="Dim 1 emphasis" size="16" width="full" surface="transparent" divider-style="none" emphasis="dim1" border-radius="0">' + emphasisRows + "</n-list>",
    },
    {
      id: "emphasis-dim2",
      title: "Dim 2",
      group: "Emphasis",
      props: { label: "Dim 2 emphasis", size: "16", width: "full", surface: "transparent", dividerStyle: "none", emphasis: "dim2", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="start" data-width="full" data-container-surface="transparent" data-divider-style="none" data-emphasis="dim2" data-radius="0" aria-label="Dim 2 emphasis">' + emphasisRows + "</div>",
      webComponentHtml: '<n-list label="Dim 2 emphasis" size="16" width="full" surface="transparent" divider-style="none" emphasis="dim2" border-radius="0">' + emphasisRows + "</n-list>",
    },
    {
      id: "emphasis-dim3",
      title: "Dim 3",
      group: "Emphasis",
      props: { label: "Dim 3 emphasis", size: "16", width: "full", surface: "transparent", dividerStyle: "none", emphasis: "dim3", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="start" data-width="full" data-container-surface="transparent" data-divider-style="none" data-emphasis="dim3" data-radius="0" aria-label="Dim 3 emphasis">' + emphasisRows + "</div>",
      webComponentHtml: '<n-list label="Dim 3 emphasis" size="16" width="full" surface="transparent" divider-style="none" emphasis="dim3" border-radius="0">' + emphasisRows + "</n-list>",
    },
    {
      id: "emphasis-composition-ramp",
      title: "Composition ramp",
      group: "Emphasis",
      props: { label: "Dim composition ramp", size: "16", width: "full", surface: "transparent", dividerStyle: "none", emphasis: "dim3", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="transparent" data-divider-style="none" data-emphasis="dim3" data-radius="0" aria-label="Dim composition ramp">' + emphasisCompositionRows + "</div>",
      webComponentHtml: '<n-list label="Dim composition ramp" size="16" width="full" surface="transparent" divider-style="none" emphasis="dim3" border-radius="0">' + emphasisCompositionRows + "</n-list>",
    },
    {
      id: "slot-none",
      title: "No slots",
      group: "Slots",
      props: { label: "Simple navigation", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Simple navigation">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Simple navigation" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + labelRows + "</n-list>",
    },
    {
      id: "slot-start",
      title: "Start",
      group: "Slots",
      props: { label: "Start accessory navigation", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="start" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Start accessory navigation">' + iconRows + "</div>",
      webComponentHtml: '<n-list label="Start accessory navigation" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + iconRows + "</n-list>",
    },
    {
      id: "slot-end",
      title: "End",
      group: "Slots",
      props: { label: "End accessory content list", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="end" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="End accessory content list">' + endIconRows + "</div>",
      webComponentHtml: '<n-list label="End accessory content list" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + endIconRows + "</n-list>",
    },
    {
      id: "slot-end-label",
      title: "End with label",
      group: "Slots",
      props: { label: "End accessory label list", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="end" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="End accessory label list">' + endIconLabelRows + "</div>",
      webComponentHtml: '<n-list label="End accessory label list" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + endIconLabelRows + "</n-list>",
    },
    {
      id: "slot-start-end",
      title: "Start + end",
      group: "Slots",
      props: { label: "Paired accessory content list", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="both" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Paired accessory content list">' + bothIconRows + "</div>",
      webComponentHtml: '<n-list label="Paired accessory content list" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + bothIconRows + "</n-list>",
    },
    {
      id: "slot-start-end-label",
      title: "Start + end label",
      group: "Slots",
      props: { label: "Paired accessory label list", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="both" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Paired accessory label list">' + bothIconLabelRows + "</div>",
      webComponentHtml: '<n-list label="Paired accessory label list" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + bothIconLabelRows + "</n-list>",
    },
    {
      id: "accessory-vertical-alignment",
      title: "Start center, end start",
      group: "Accessory Alignment",
      props: { label: "Independently aligned accessories", size: "16", startAccessoryVerticalAlign: "center", endAccessoryVerticalAlign: "start", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="both" data-start-accessory-vertical-align="center" data-end-accessory-vertical-align="start" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Independently aligned accessories">' + bothIconRows + "</div>",
      webComponentHtml: '<n-list label="Independently aligned accessories" size="16" start-accessory-vertical-align="center" end-accessory-vertical-align="start" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + bothIconRows + "</n-list>",
    },
    {
      id: "width-full",
      title: "Full",
      group: "Width",
      props: { label: "Full width", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Full width">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Full width" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + labelRows + "</n-list>",
    },
    {
      id: "width-content",
      title: "Content",
      group: "Width",
      props: { label: "Content width", size: "16", width: "content", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="content" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Content width">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Content width" size="16" width="content" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + labelRows + "</n-list>",
    },
    {
      id: "surface-outlined",
      title: "Outlined",
      group: "Surface",
      props: { label: "Outlined container", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Outlined container">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Outlined container" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + labelRows + "</n-list>",
    },
    {
      id: "surface-transparent",
      title: "Transparent",
      group: "Surface",
      props: { label: "No container", size: "16", width: "full", surface: "transparent", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="transparent" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="No container">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="No container" size="16" width="full" surface="transparent" divider-style="solid" emphasis="base" border-radius="0">' + labelRows + "</n-list>",
    },
    {
      id: "divider-style-solid",
      title: "Solid",
      group: "Divider",
      props: { label: "Solid dividers", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "16" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="16" aria-label="Solid dividers">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Solid dividers" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="16">' + labelRows + "</n-list>",
    },
    {
      id: "divider-style-dashed",
      title: "Dashed",
      group: "Divider",
      props: { label: "Dashed dividers", size: "16", width: "full", surface: "outlined", dividerStyle: "dashed", emphasis: "base", borderRadius: "16" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="dashed" data-emphasis="base" data-radius="16" aria-label="Dashed dividers">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Dashed dividers" size="16" width="full" surface="outlined" divider-style="dashed" emphasis="base" border-radius="16">' + labelRows + "</n-list>",
    },
    {
      id: "divider-style-none",
      title: "None",
      group: "Divider",
      props: { label: "Quiet rows", size: "16", width: "full", surface: "outlined", dividerStyle: "none", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="none" data-emphasis="base" data-radius="0" aria-label="Quiet rows">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Quiet rows" size="16" width="full" surface="outlined" divider-style="none" emphasis="base" border-radius="0">' + labelRows + "</n-list>",
    },
    {
      id: "radius-0",
      title: "Radius 0",
      group: "Radius",
      props: { label: "Radius 0", size: "16", width: "full", surface: "transparent", dividerStyle: "none", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="transparent" data-divider-style="none" data-emphasis="base" data-radius="0" aria-label="Radius 0">' + radiusRows + "</div>",
      webComponentHtml: '<n-list label="Radius 0" size="16" width="full" surface="transparent" divider-style="none" emphasis="base" border-radius="0">' + radiusRows + "</n-list>",
    },
    {
      id: "radius-8",
      title: "Radius 8",
      group: "Radius",
      props: { label: "Radius 8", size: "16", width: "full", surface: "transparent", dividerStyle: "none", emphasis: "base", borderRadius: "8" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="transparent" data-divider-style="none" data-emphasis="base" data-radius="8" aria-label="Radius 8">' + radiusRows + "</div>",
      webComponentHtml: '<n-list label="Radius 8" size="16" width="full" surface="transparent" divider-style="none" emphasis="base" border-radius="8">' + radiusRows + "</n-list>",
    },
    {
      id: "radius-800",
      title: "Radius 800",
      group: "Radius",
      props: { label: "Radius 800", size: "16", width: "full", surface: "transparent", dividerStyle: "none", emphasis: "base", borderRadius: "800" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="transparent" data-divider-style="none" data-emphasis="base" data-radius="800" aria-label="Radius 800">' + radiusRows + "</div>",
      webComponentHtml: '<n-list label="Radius 800" size="16" width="full" surface="transparent" divider-style="none" emphasis="base" border-radius="800">' + radiusRows + "</n-list>",
    },
    {
      id: "static-list",
      title: "static",
      group: "Interaction",
      props: { label: "Release status", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Release status">' + staticRows + "</div>",
      webComponentHtml: '<n-list label="Release status" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + staticRows + "</n-list>",
    },
    {
      id: "sortable-list",
      title: "sortable-list",
      group: "Interaction",
      props: { label: "Sortable settings", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0", reorderHandle: "auto-hide" },
      html: '<div class="list" data-size="16" data-accessory="end" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" data-reorder-handle="auto-hide" aria-label="Sortable settings">' + sortableRows + '<p class="list__sortable-status" aria-live="polite" data-reorder-status></p></div>',
      webComponentHtml: '<n-list label="Sortable settings" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0" reorder-handle="auto-hide">' + sortableRows + '<p class="list__sortable-status" aria-live="polite" data-reorder-status></p></n-list>',
    },
    {
      id: "hover-effects-fill",
      title: "fill",
      group: "Hover Effects",
      previewLabel: "*hoverEffects=fill",
      props: { label: "Fill on hover", size: "16", surface: "transparent", dividerStyle: "solid", borderRadius: "0", hoverEffects: "fill" },
      html: '<div class="list" data-hover-effects="fill" data-size="16" data-container-surface="transparent" data-divider-style="solid" data-radius="0" aria-label="Fill on hover">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Fill on hover" size="16" surface="transparent" divider-style="solid" border-radius="0" hover-effects="fill">' + labelRows + "</n-list>",
    },
    {
      id: "dim-siblings-50",
      title: "50",
      group: "Dim siblings",
      previewLabel: "dimSiblings=50",
      props: { label: "Sibling opacity 50%", size: "16", surface: "transparent", dividerStyle: "solid", borderRadius: "0", hoverEffects: "", dimSiblings: "50" },
      html: '<div class="list" data-hover-effects="" data-dim-siblings="50" data-size="16" data-container-surface="transparent" data-divider-style="solid" data-radius="0" aria-label="Sibling opacity 50%">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Sibling opacity 50%" size="16" surface="transparent" divider-style="solid" border-radius="0" hover-effects="" dim-siblings="50">' + labelRows + "</n-list>",
    },
    {
      id: "dim-siblings-30",
      title: "30",
      group: "Dim siblings",
      previewLabel: "dimSiblings=30",
      props: { label: "Sibling opacity 30%", size: "16", surface: "transparent", dividerStyle: "solid", borderRadius: "0", hoverEffects: "", dimSiblings: "30" },
      html: '<div class="list" data-hover-effects="" data-dim-siblings="30" data-size="16" data-container-surface="transparent" data-divider-style="solid" data-radius="0" aria-label="Sibling opacity 30%">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Sibling opacity 30%" size="16" surface="transparent" divider-style="solid" border-radius="0" hover-effects="" dim-siblings="30">' + labelRows + "</n-list>",
    },
    {
      id: "fill-and-dim-siblings",
      title: "Fill with 50% sibling opacity",
      group: "Dim siblings",
      previewLabel: "hoverEffects=fill dimSiblings=50",
      props: { label: "Fill and dim", size: "16", surface: "transparent", dividerStyle: "solid", borderRadius: "0", hoverEffects: "fill", dimSiblings: "50" },
      html: '<div class="list" data-hover-effects="fill" data-dim-siblings="50" data-size="16" data-container-surface="transparent" data-divider-style="solid" data-radius="0" aria-label="Fill and dim">' + labelRows + "</div>",
      webComponentHtml: '<n-list label="Fill and dim" size="16" surface="transparent" divider-style="solid" border-radius="0" hover-effects="fill" dim-siblings="50">' + labelRows + "</n-list>",
    },
    {
      id: "hover-effects-media-zoom",
      title: "media-zoom",
      group: "Hover Effects",
      previewLabel: "hoverEffects=media-zoom",
      props: { label: "Zoom the row picture", size: "16", surface: "transparent", dividerStyle: "none", borderRadius: "16", hoverEffects: "media-zoom" },
      html: '<div class="list" data-hover-effects="media-zoom" data-size="16" data-container-surface="transparent" data-divider-style="none" data-radius="16" aria-label="Zoom the row picture">' + mediaRows + "</div>",
      webComponentHtml: '<n-list label="Zoom the row picture" size="16" surface="transparent" divider-style="none" border-radius="16" hover-effects="media-zoom">' + mediaRows + "</n-list>",
    },
    {
      id: "media-tone-color",
      title: "color",
      group: "Media tone",
      previewLabel: "*mediaTone=color",
      props: { label: "Pictures in colour", size: "16", surface: "transparent", dividerStyle: "none", borderRadius: "16", hoverEffects: "fill media-zoom", mediaTone: "color" },
      html: '<div class="list" data-hover-effects="fill media-zoom" data-media-tone="color" data-size="16" data-container-surface="transparent" data-divider-style="none" data-radius="16" aria-label="Pictures in colour">' + mediaRows + "</div>",
      webComponentHtml: '<n-list label="Pictures in colour" size="16" surface="transparent" divider-style="none" border-radius="16" hover-effects="fill media-zoom">' + mediaRows + "</n-list>",
    },
    {
      id: "media-tone-grayscale",
      title: "grayscale",
      group: "Media tone",
      previewLabel: "mediaTone=grayscale",
      props: { label: "Pictures grey at rest", size: "16", surface: "transparent", dividerStyle: "none", borderRadius: "16", hoverEffects: "fill media-zoom", mediaTone: "grayscale" },
      html: '<div class="list" data-hover-effects="fill media-zoom" data-media-tone="grayscale" data-size="16" data-container-surface="transparent" data-divider-style="none" data-radius="16" aria-label="Pictures grey at rest">' + mediaRows + "</div>",
      webComponentHtml: '<n-list label="Pictures grey at rest" size="16" surface="transparent" divider-style="none" border-radius="16" hover-effects="fill media-zoom" media-tone="grayscale">' + mediaRows + "</n-list>",
    },
    {
      id: "fold-none",
      title: "none",
      group: "Fold",
      previewLabel: "*fold=none",
      props: { label: "Every line on a narrow list", size: "16", surface: "transparent", dividerStyle: "solid", borderRadius: "16", fold: "none" },
      html: '<div class="list" data-fold="none" data-size="16" data-width="full" data-container-surface="transparent" data-divider-style="solid" data-radius="16" aria-label="Every line on a narrow list">' + mediaRows + "</div>",
      webComponentHtml: '<n-list label="Every line on a narrow list" size="16" surface="transparent" divider-style="solid" border-radius="16">' + mediaRows + "</n-list>",
    },
    {
      id: "fold-headline",
      title: "headline",
      group: "Fold",
      previewLabel: "fold=headline",
      props: { label: "Titles on a narrow list", size: "16", surface: "transparent", dividerStyle: "solid", borderRadius: "16", fold: "headline" },
      html: '<div class="list" data-fold="headline" data-size="16" data-width="full" data-container-surface="transparent" data-divider-style="solid" data-radius="16" aria-label="Titles on a narrow list">' + mediaRows + "</div>",
      webComponentHtml: '<n-list label="Titles on a narrow list" size="16" surface="transparent" divider-style="solid" border-radius="16" fold="headline">' + mediaRows + "</n-list>",
    },
    {
      id: "hover",
      title: "Hover",
      group: "State",
      props: { label: "Hover state", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Hover state">' + hoverRow + "</div>",
      webComponentHtml: '<n-list label="Hover state" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + hoverRow + "</n-list>",
    },
    {
      id: "highlighted",
      title: "Highlighted",
      group: "State",
      props: { label: "Highlighted state", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Highlighted state">' + highlightedRow + "</div>",
      webComponentHtml: '<n-list label="Highlighted state" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + highlightedRow + "</n-list>",
    },
    {
      id: "active",
      title: "Active",
      group: "State",
      props: { label: "Active state", size: "16", width: "full", surface: "outlined", dividerStyle: "solid", emphasis: "base", borderRadius: "0" },
      html: '<div class="list" data-size="16" data-accessory="none" data-width="full" data-container-surface="outlined" data-divider-style="solid" data-emphasis="base" data-radius="0" aria-label="Active state">' + activeRow + "</div>",
      webComponentHtml: '<n-list label="Active state" size="16" width="full" surface="outlined" divider-style="solid" emphasis="base" border-radius="0">' + activeRow + "</n-list>",
    },
    {
      id: "slots-avatar-tag",
      title: "Avatar and end tag",
      previewLabel: "label avatar end-tag",
      previewCustomElement: true,
      group: "Slots",
      props: { slots: "label avatar end-tag" },
      html: "<n-list slots=\"label avatar end-tag\" label=\"Project owners\"><a class=\"list__item\" href=\"#owner\"><n-avatar class=\"list__item-icon\" data-content-slot=\"avatar\" src=\"/assets/placeholders/avatars/nana.png\" fallback=\"NA\" size=\"24\" alt=\"Nana\"></n-avatar><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Design system</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Owned by Nana</span></div><n-tag class=\"list__item-end\" data-content-slot=\"end-tag\" size=\"14\">Ready</n-tag></a></n-list>",
      webComponentHtml: "<n-list slots=\"label avatar end-tag\" label=\"Project owners\"><a class=\"list__item\" href=\"#owner\"><n-avatar class=\"list__item-icon\" data-content-slot=\"avatar\" src=\"/assets/placeholders/avatars/nana.png\" fallback=\"NA\" size=\"24\" alt=\"Nana\"></n-avatar><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Design system</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Owned by Nana</span></div><n-tag class=\"list__item-end\" data-content-slot=\"end-tag\" size=\"14\">Ready</n-tag></a></n-list>",
    },
  ],
});

export class NList extends NanaosElement {
  static readonly tag = "n-list";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property({ attribute: "hover-effects", reflect: true }) hoverEffects = "fill";
  @property({ attribute: "dim-siblings", reflect: true }) dimSiblings?: ListDimSiblings;
  @property({ attribute: "media-tone", reflect: true }) mediaTone: ListMediaTone = "color";
  @property({ reflect: true }) slots?: string;
  @property({ reflect: true }) surface?: ContainerStyle;
  @property() label = "";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: ListSize;
  @property({ type: Boolean, reflect: true }) compact = false;
  @property({ type: Boolean, reflect: true }) choice = false;
  @property({ reflect: true }) emphasis: ListEmphasis = "base";
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: ListBorderRadius;
  @property({ attribute: "start-accessory-vertical-align", reflect: true }) startAccessoryVerticalAlign: ListAccessoryVerticalAlign = "center";
  @property({ attribute: "end-accessory-vertical-align", reflect: true }) endAccessoryVerticalAlign: ListAccessoryVerticalAlign = "center";
  @property({ reflect: true }) width: ListWidth = "full";
  @property({ attribute: "divider-style", reflect: true }) dividerStyle?: ListDividerStyle;
  @property({ reflect: true }) truncate: ListTruncate = "none";
  @property({ reflect: true }) fold: ListFold = "none";
  @property({ attribute: "reorder-handle", reflect: true }) reorderHandle: ListReorderHandle = "none";
  @property({ attribute: "reorder-style", reflect: true }) reorderStyle: ListReorderStyle = "live";
  /** The dots of the line where a held row will land (Drop place). */
  @property({ attribute: "drop-dot", reflect: true }) dropDot: "start" | "both" | "none" = "start";

  private contentVisibility = createContentSlotVisibility();
  private contentObserver?: MutationObserver;
  private contentRows = new Set<HTMLElement>();
  private inferredSlots = new Set<HTMLElement>();
  /** The rails the rows' visible start and end regions reserve while slots is blank. */
  @state() private rowAccessory: ListAccessory = "none";
  private textEdges: ScrollEdgeHandle | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.host.addEventListener("click", this.guardDisabledRowActivation, true);
    this.host.addEventListener("auxclick", this.guardDisabledRowActivation, true);
    this.host.addEventListener("keydown", this.guardDisabledRowActivation, true);
    this.syncContentSlots();
    this.observeContent();
    if (this.hasUpdated) this.syncTextEdges();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.syncContentSlots();
    const Observer = this.host.ownerDocument.defaultView?.MutationObserver;
    if (Observer) {
      this.contentObserver = new Observer(() => this.syncContentSlots());
      this.observeContent();
    }
  }

  private observeContent(): void {
    this.contentObserver?.observe(this.host, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "data-content-slot"] });
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncContentSlots();
    this.syncTextEdges();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.host.removeEventListener("click", this.guardDisabledRowActivation, true);
    this.host.removeEventListener("auxclick", this.guardDisabledRowActivation, true);
    this.host.removeEventListener("keydown", this.guardDisabledRowActivation, true);
    this.releaseTextEdges();
    this.contentObserver?.disconnect();
    this.contentVisibility.restore();
    for (const row of this.contentRows) row.removeAttribute("data-content-accessory");
    this.contentRows.clear();
    for (const element of this.inferredSlots) element.removeAttribute("data-list-content-slot");
    this.inferredSlots.clear();
  }

  // truncate=fade marks each row text that runs past the row, so its end fades.
  private syncTextEdges(): void {
    if (this.normalizedTruncate() === "fade") this.textEdges ??= installTextEdges(this.host, LIST_TRUNCATE_TEXT);
    else this.releaseTextEdges();
  }

  private releaseTextEdges(): void {
    this.textEdges?.release();
    this.textEdges = null;
  }

  private guardDisabledRowActivation = (event: Event): void => {
    if (event.type === "keydown" && !["Enter", " "].includes((event as KeyboardEvent).key)) return;
    const target = event.target instanceof globalThis.Element ? event.target : null;
    const row = target?.closest<HTMLElement>(".list__item");
    if (!row || !this.ownsRow(row) || !row.matches(":disabled, [disabled], [data-disabled], [aria-disabled='true']")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  private rowContentSlot(element: HTMLElement, index: number, labelIndex: number): string | null {
    if (element.matches(".list__reorder-handle, [data-reorder-handle], .list__item-indicator, [data-content-system]")) return null;
    const explicit = element.getAttribute("data-content-slot");
    if (explicit && (LIST_CONTENT_SLOTS.values as readonly string[]).includes(explicit)) return explicit;
    if (element.matches(".typography-composition, .list__item-label")) return null;
    if (!element.matches(".list__item-icon, .list__item-end")) return null;
    const end = element.matches(".list__item-end") || (labelIndex >= 0 && index > labelIndex);
    const visual = element.matches(".icon, n-icon, .tag, n-tag, .avatar, n-avatar") ? element : element.firstElementChild;
    if (visual?.matches(".avatar, n-avatar")) return "avatar";
    if (visual?.matches(".tag, n-tag")) return end ? "end-tag" : "start-tag";
    if (visual?.matches(".icon, n-icon")) return end ? "end-icon" : "start-icon";
    return end ? "meta" : "start-icon";
  }

  // No Tag or Avatar size is written: an omitted row Tag reads the List's
  // size context, and an omitted row Avatar reads it through its dimension
  // map, 24 at 14, 32 at 16 and 44 at 18.
  private syncContentSlots(): void {
    const slots = resolveContentSlots(this.slots, LIST_CONTENT_SLOTS);
    const rows = Array.from(this.host.querySelectorAll<HTMLElement>(".list__item"))
      .filter((row) => this.ownsRow(row));
    const candidates: ContentSlotElement[] = [];
    const rowCandidates = new Map<HTMLElement, ContentSlotElement[]>();
    for (const row of rows) {
      const children = Array.from(row.children) as HTMLElement[];
      const labelIndex = children.findIndex((child) => child.matches(".typography-composition, .list__item-label, [data-content-slot='label']"));
      const regions = children.flatMap((element, index) => {
        const slot = this.rowContentSlot(element, index, labelIndex);
        return slot ? [{ element, slot }] : [];
      });
      candidates.push(...regions);
      rowCandidates.set(row, regions);
    }
    const inferred = new Set<HTMLElement>();
    for (const { element, slot } of candidates) {
      if (element.hasAttribute("data-content-slot")) continue;
      inferred.add(element);
      if (element.getAttribute("data-list-content-slot") !== slot) element.setAttribute("data-list-content-slot", slot);
    }
    for (const element of this.inferredSlots) if (!inferred.has(element)) element.removeAttribute("data-list-content-slot");
    this.inferredSlots = inferred;
    this.contentVisibility.update(candidates, slots);
    this.rowAccessory = listRails(candidates.filter(({ element }) => !element.hidden).map(({ slot }) => slot));
    for (const row of this.contentRows) {
      if (!slots || !rowCandidates.has(row)) row.removeAttribute("data-content-accessory");
    }
    this.contentRows = new Set(slots ? rows : []);
    if (!slots) return;
    for (const [row, regions] of rowCandidates) {
      const accessory = listRails(regions.filter(({ element, slot }) => slots.includes(slot) && !element.hidden).map(({ slot }) => slot));
      if (row.getAttribute("data-content-accessory") !== accessory) row.setAttribute("data-content-accessory", accessory);
    }
  }

  private ownsRow(row: HTMLElement): boolean {
    let parent = row.parentElement;
    while (parent && parent !== this.host) {
      if (parent.tagName.includes("-") || parent.matches(".list__item, .typography-composition")) return false;
      parent = parent.parentElement;
    }
    return parent === this.host;
  }

  render() {
    const slots = resolveContentSlots(this.slots, LIST_CONTENT_SLOTS);
    const container = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface, "outlined");
    return html`<div class="list" data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} data-hover-effects=${this.normalizedHoverEffects()} data-dim-siblings=${ifDefined(this.normalizedDimSiblings())} data-media-tone=${this.normalizedMediaTone()} data-slots=${ifDefined(slots?.join(" "))} data-container-surface=${container["data-container-surface"]} data-surface=${ifDefined(container["data-surface"])} aria-label=${ifDefined(this.label || undefined)} data-size=${ifDefined(this.normalizedSize())} data-compact=${ifDefined(this.compact ? "" : undefined)} data-choice=${ifDefined(this.choice ? "" : undefined)} data-emphasis=${this.normalizedEmphasis()} data-radius=${ifDefined(this.normalizedRadius())} data-accessory=${slots ? listRails(slots) : this.rowAccessory} data-start-accessory-vertical-align=${this.normalizedStartAccessoryVerticalAlign()} data-end-accessory-vertical-align=${this.normalizedEndAccessoryVerticalAlign()} data-width=${this.normalizedWidth()} data-divider-style=${this.normalizedDividerStyle()} data-truncate=${this.normalizedTruncate()} data-fold=${this.normalizedFold()} data-reorder-handle=${this.normalizedReorderHandle()} data-reorder-style=${this.normalizedReorderStyle()}>${this.slotted()}</div>${this.normalizedReorderHandle() !== "none" && !this.host.hasAttribute("data-reorder-row-commands")
      ? reorderDialogButton(this.host, () => [...this.host.querySelectorAll<HTMLElement>(".list__item")].filter(row => this.ownsRow(row)))
      : null}`;
  }

  private normalizedHoverEffects(): string {
    const requested = String(this.hoverEffects ?? listRecipe.defaults.hoverEffects).split(/\s+/);
    return LIST_HOVER_EFFECTS.filter((effect) => requested.includes(effect)).join(" ");
  }

  private normalizedDimSiblings(): ListDimSiblings | undefined {
    const value = String(this.dimSiblings);
    return LIST_DIM_SIBLINGS.includes(value as ListDimSiblings) ? (value as ListDimSiblings) : undefined;
  }

  private normalizedMediaTone(): ListMediaTone {
    return LIST_MEDIA_TONES.includes(this.mediaTone)
      ? this.mediaTone
      : (listRecipe.defaults.mediaTone as ListMediaTone);
  }

  private normalizedSize(): ListSize | undefined {
    if (this.size == null) return undefined;
    return LIST_SIZES.includes(this.size)
      ? this.size
      : (listRecipe.defaults.size as ListSize);
  }

  private normalizedEmphasis(): ListEmphasis {
    return LIST_EMPHASES.includes(this.emphasis)
      ? this.emphasis
      : (listRecipe.defaults.emphasis as ListEmphasis);
  }

  private normalizedRadius(): ListBorderRadius | undefined {
    return this.borderRadius !== undefined && LIST_BORDER_RADII.includes(this.borderRadius) ? this.borderRadius : undefined;
  }

  private normalizedStartAccessoryVerticalAlign(): ListAccessoryVerticalAlign {
    return LIST_ACCESSORY_VERTICAL_ALIGNS.includes(this.startAccessoryVerticalAlign)
      ? this.startAccessoryVerticalAlign
      : (listRecipe.defaults.startAccessoryVerticalAlign as ListAccessoryVerticalAlign);
  }

  private normalizedEndAccessoryVerticalAlign(): ListAccessoryVerticalAlign {
    return LIST_ACCESSORY_VERTICAL_ALIGNS.includes(this.endAccessoryVerticalAlign)
      ? this.endAccessoryVerticalAlign
      : (listRecipe.defaults.endAccessoryVerticalAlign as ListAccessoryVerticalAlign);
  }

  private normalizedFold(): ListFold {
    return (LIST_FOLDS as readonly string[]).includes(this.fold) ? this.fold : "none";
  }

  private normalizedTruncate(): ListTruncate {
    return (LIST_TRUNCATES as readonly string[]).includes(this.truncate) ? this.truncate : "none";
  }

  private normalizedWidth(): ListWidth {
    return LIST_WIDTHS.includes(this.width)
      ? this.width
      : (listRecipe.defaults.width as ListWidth);
  }

  private normalizedDividerStyle(): ListDividerStyle {
    if (LIST_DIVIDER_STYLES.includes(this.dividerStyle as ListDividerStyle)) {
      return this.dividerStyle as ListDividerStyle;
    }
    return ROW_SURFACE_DEFAULTS.dividerStyle;
  }

  private normalizedReorderHandle(): ListReorderHandle {
    return LIST_REORDER_HANDLES.includes(this.reorderHandle)
      ? this.reorderHandle
      : (listRecipe.defaults.reorderHandle as ListReorderHandle);
  }

  private normalizedReorderStyle(): ListReorderStyle {
    return LIST_REORDER_STYLES.includes(this.reorderStyle)
      ? this.reorderStyle
      : (listRecipe.defaults.reorderStyle as ListReorderStyle);
  }
}
