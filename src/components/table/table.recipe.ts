import { html, nothing, type PropertyValues } from "lit";
import { reorderDialogButton } from "../dialog/reorder-dialog";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { getFocusLanding } from "../../capabilities/overlay/focus-trap";
import { defineRecipe } from "../../capabilities/recipe";
import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";
import {
  ROW_SURFACE_DEFAULTS,
  ROW_SURFACE_DIVIDER_STYLES,
  ROW_SURFACE_RADII,
  type RowSurfaceDividerStyle,
  type RowSurfaceRadius,
} from "../../capabilities/surface/row-surface/row-surface";
import {
  initTableColumnSizing,
  refreshTableColumnSizing,
} from "./table-column-sizing";
import { ownTable } from "./table-columns";
import { syncTableActionsHeader, syncTableColumnVisibility } from "./table-actions";
import { syncTableEmptyDescription, tableEmptyMessage, tableRowCount } from "./table-empty";
import { syncTableFold } from "./table-fold";
import { syncTableReorder } from "./table-reorder";
import { syncTableSelection, tableSelectedIds, tableSelectionChange, tableSelectionFor, tableSelectionItems } from "./table-selection";
import { installSelectionGestures, type SelectionGestures } from "../../capabilities/interaction/selection-gestures";
import { syncTableSort, tableSortRequest, type TableSortRequest } from "./table-sort";
const TABLE_STRIPES = ["none", "even", "odd"] as const;
const TABLE_RADII = ROW_SURFACE_RADII;
const TABLE_DIVIDER_STYLES = ROW_SURFACE_DIVIDER_STYLES;
const TABLE_WIDTHS = ["full", "content"] as const;
const TABLE_SIZES = ["14", "16", "18"] as const;
const TABLE_REORDER_HANDLES = ["none", "invisible", "auto-hide", "visible"] as const;
const TABLE_REORDER_STYLES = ["live", "indicator"] as const;
const TABLE_SORT_DIRECTIONS = ["none", "ascending", "descending"] as const;
const TABLE_FOLDS = ["none", "stack"] as const;
const TABLE_DIVIDERS = ["all", "rows"] as const;
const TABLE_ACTIONS_VISIBILITIES = ["visible", "auto-hide"] as const;
const TABLE_COLUMN_WIDTHS = ["content", "fill", "fixed"] as const;
const TABLE_COLUMN_CONTENT_OVERFLOWS = ["wrap", "clip", "ellipsis"] as const;
const TABLE_COLUMN_WIDTH_TOKENS = [
  "track-24",
  "track-28",
  "track-32",
  "track-40",
  "track-44",
  "track-48",
  "track-56",
  "track-64",
  "track-72",
  "track-80",
  "track-84",
  "track-96",
  "track-120",
  "track-140",
  "track-160",
  "track-200",
  "track-240",
  "track-320",
  "track-360",
  "track-400",
  "track-480",
  "track-520",
  "track-600",
  "track-720",
  "track-800",
  "track-1000",
  "track-1200",
  "track-1600",
] as const;
const TABLE_DEFAULT_SIZE = "16" as const;
const TABLE_SURFACE_DEFAULT = "outlined" as const;

const TABLE_SURFACE_PROP = {
  name: "surface",
  attribute: "surface",
  type: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
  default: TABLE_SURFACE_DEFAULT,
  description:
    "Shared container surface: Table defaults to outlined; elevated adds a quiet border and soft shadow, and transparent removes background, border, and shadow. Placement and item styling are independent.",
};
export type TableStripe = (typeof TABLE_STRIPES)[number];
export type TableBorderRadius = RowSurfaceRadius;
export type TableDividerStyle = RowSurfaceDividerStyle;
export type TableWidth = (typeof TABLE_WIDTHS)[number];
export type TableSize = (typeof TABLE_SIZES)[number];
export type TableReorderHandle = (typeof TABLE_REORDER_HANDLES)[number];
export type TableReorderStyle = (typeof TABLE_REORDER_STYLES)[number];
export type TableColumnWidth = (typeof TABLE_COLUMN_WIDTHS)[number];
export type TableColumnContentOverflow = (typeof TABLE_COLUMN_CONTENT_OVERFLOWS)[number];
export type TableColumnWidthToken = (typeof TABLE_COLUMN_WIDTH_TOKENS)[number];
export type TableSortDirection = (typeof TABLE_SORT_DIRECTIONS)[number];
export type TableFold = (typeof TABLE_FOLDS)[number];
export type TableDividers = (typeof TABLE_DIVIDERS)[number];
export type TableActionsVisibility = (typeof TABLE_ACTIONS_VISIBILITIES)[number];
export type { TableSortRequest };

// Reorder cell. Each row opens with a reorder cell holding the
// row's handle, a button named for its row. The static markup writes by hand
// what n-table writes: the handle's value on the frame, and data-collapsed
// on the reorder col while the handle is off. The registry reads these as
// plain string constants, so they are concatenated, not built by a function.
const reorderTableOpen = "<table class=\"data-table\" aria-label=\"Workspace database order\"><colgroup>";
const reorderColumnOpen = "<col data-column=\"reorder\" data-width=\"fixed\" data-fixed-width=\"track-40\">";
const reorderHead =
  "<col data-column=\"page\"><col data-column=\"status\" data-width=\"content\"></colgroup>" +
  "<thead><tr><th class=\"data-table__reorder\" scope=\"col\" aria-label=\"Reorder\"></th><th scope=\"col\">Page</th><th scope=\"col\">Status</th></tr></thead><tbody>";
const reorderHandleOpen = "<td class=\"data-table__reorder\"><button type=\"button\" class=\"data-table__reorder-handle icon\" aria-label=\"Reorder ";
const reorderHandleClose = "\">drag_indicator</button></td>";
const reorderFirstRow = reorderHandleOpen + "Research notes" + reorderHandleClose + "<th scope=\"row\">Research notes</th><td>Draft</td></tr>";
const reorderOtherRows =
  "<tr>" + reorderHandleOpen + "Launch checklist" + reorderHandleClose + "<th scope=\"row\">Launch checklist</th><td>Ready</td></tr>" +
  "<tr>" + reorderHandleOpen + "Sprint retro" + reorderHandleClose + "<th scope=\"row\">Sprint retro</th><td>Review</td></tr>" +
  "</tbody></table>";
const reorderRows = "<tr>" + reorderFirstRow + reorderOtherRows;
// The first row holds its hover state, so its handle shows at rest.
const reorderRowsHover = "<tr class=\"is-hover\">" + reorderFirstRow + reorderOtherRows;

const reorderAutoHideWebComponentMarkup = "<n-table size=\"14\" reorder-handle=\"auto-hide\">" + reorderTableOpen + reorderColumnOpen + reorderHead + reorderRowsHover + "</n-table>";
const reorderAutoHideNativeMarkup = "<div class=\"data-table-scroll\" data-size=\"14\" data-reorder-handle=\"auto-hide\" data-column-sizing>" + reorderTableOpen + reorderColumnOpen + reorderHead + reorderRowsHover + "</div>";
const reorderVisibleWebComponentMarkup = "<n-table size=\"14\" reorder-handle=\"visible\">" + reorderTableOpen + reorderColumnOpen + reorderHead + reorderRows + "</n-table>";
const reorderVisibleNativeMarkup = "<div class=\"data-table-scroll\" data-size=\"14\" data-reorder-handle=\"visible\" data-column-sizing>" + reorderTableOpen + reorderColumnOpen + reorderHead + reorderRows + "</div>";

// Empty. No row in the body: the header stays and the region under it says
// so, with the product's content (an Empty without its frame) or the label.
const emptyTableOpen = "<table class=\"data-table\" aria-label=\"Articles\"><thead><tr><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\">Updated</th></tr></thead><tbody></tbody></table>";
const emptyLabelWebComponentMarkup = "<n-table size=\"14\" empty-label=\"No articles yet\">" + emptyTableOpen + "</n-table>";
const emptyLabelNativeMarkup =
  "<div class=\"data-table-scroll\" data-size=\"14\" data-column-sizing>" +
  "<table class=\"data-table\" aria-label=\"Articles\" aria-describedby=\"table-empty-label\"><thead><tr><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\">Updated</th></tr></thead><tbody></tbody></table>" +
  "<div class=\"data-table__empty\" id=\"table-empty-label\" tabindex=\"-1\"><p class=\"data-table__empty-label\">No articles yet</p></div></div>";
const emptySlotWebComponentMarkup =
  "<n-table size=\"14\">" +
  "<n-empty slot=\"empty\" border=\"false\" heading=\"No articles yet\" description=\"Articles you write show here.\"><n-button slot=\"action\" surface=\"outlined\" size=\"14\" shape=\"rectangle\" label=\"New article\"></n-button></n-empty>" +
  emptyTableOpen + "</n-table>";
const emptySlotNativeMarkup =
  "<div class=\"data-table-scroll\" data-size=\"14\" data-column-sizing>" +
  "<table class=\"data-table\" aria-label=\"Articles\" aria-describedby=\"table-empty-slot\"><thead><tr><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\">Updated</th></tr></thead><tbody></tbody></table>" +
  "<div class=\"data-table__empty\" id=\"table-empty-slot\" tabindex=\"-1\"><section class=\"empty\" data-border=\"false\"><div class=\"empty__header typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"empty__title typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">No articles yet</strong><p class=\"empty__description typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Articles you write show here.</p></div><div class=\"empty__content\"><button class=\"button button--outlined button--14 button--rectangle\" type=\"button\"><span class=\"button__label\">New article</span></button></div></section></div></div>";

const tableDefaultMarkup =
  "<table class=\"data-table\" aria-label=\"Table playground preview\"><colgroup>" +
  "<col data-column=\"column-1\" data-width=\"content\" data-content-overflow=\"clip\">" +
  "<col data-column=\"column-2\" data-width=\"fixed\" data-fixed-width=\"track-320\" data-content-overflow=\"wrap\">" +
  "<col data-column=\"column-3\" data-width=\"fixed\" data-fixed-width=\"track-320\" data-content-overflow=\"wrap\">" +
  "</colgroup><thead><tr><th scope=\"col\">Token</th><th scope=\"col\">Intent</th><th scope=\"col\">Preview</th></tr></thead><tbody>" +
  "<tr><th scope=\"row\">--foreground-default</th><td>Default text and icons.</td><td>A deliberately long typography preview value</td></tr>" +
  "<tr><th scope=\"row\">--background-dim1</th><td>Soft row striping and recessed cells.</td><td>A deliberately long surface preview value</td></tr>" +
  "</tbody></table>";

const tableDefaultNativeMarkup =
  "<div class=\"data-table-scroll\" data-radius=\"16\" data-divider-style=\"solid\" data-size=\"16\" data-column-sizing>" +
  tableDefaultMarkup +
  "</div>";

const tableDefaultWebComponentMarkup =
  "<n-table>" +
  tableDefaultMarkup +
  "</n-table>";

// Sortable headers. The colgroup declares which columns sort; the host says
// which one is sorted. The static markup shows what n-table renders in the
// header cells for the class API.
const sortableColumns =
  "<colgroup>" +
  "<col data-column=\"title\" data-sortable>" +
  "<col data-column=\"status\" data-width=\"content\" data-sortable>" +
  "<col data-column=\"updated\" data-width=\"content\" data-sortable>" +
  "<col data-column=\"author\" data-width=\"content\">" +
  "</colgroup>";

const sortableRows =
  "<tbody>" +
  "<tr><th scope=\"row\">Color tokens, start to finish</th><td>Published</td><td>2026-11-02</td><td>Nana</td></tr>" +
  "<tr><th scope=\"row\">Density without clutter</th><td>Draft</td><td>2026-11-12</td><td>Mina</td></tr>" +
  "<tr><th scope=\"row\">Motion that explains</th><td>Review</td><td>2026-10-21</td><td>Joon</td></tr>" +
  "<tr><th scope=\"row\">Tables that fit a phone</th><td>Published</td><td>2026-09-30</td><td>Nana</td></tr>" +
  "</tbody>";

const sortButtonOpen = "<button type=\"button\" class=\"data-table__sort\"><span class=\"data-table__sort-label\">";
const sortIndicatorOpen = "</span><span class=\"data-table__sort-indicator icon\" aria-hidden=\"true\">";
const sortButtonClose = "</span></button></th>";
const sortableHeaders =
  "<th scope=\"col\" aria-sort=\"ascending\">" + sortButtonOpen + "Title" + sortIndicatorOpen + "arrow_upward" + sortButtonClose +
  "<th scope=\"col\" aria-sort=\"none\">" + sortButtonOpen + "Status" + sortIndicatorOpen + "unfold_more" + sortButtonClose +
  "<th scope=\"col\" aria-sort=\"none\">" + sortButtonOpen + "Updated" + sortIndicatorOpen + "unfold_more" + sortButtonClose;

const sortableWebComponentMarkup =
  "<n-table size=\"14\" sort-column=\"title\" sort-direction=\"ascending\" data-table-demo=\"sort\">" +
  "<table class=\"data-table\" aria-label=\"Articles\">" +
  sortableColumns +
  "<thead><tr><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\">Updated</th><th scope=\"col\">Author</th></tr></thead>" +
  sortableRows +
  "</table></n-table>";

const sortableNativeMarkup =
  "<div class=\"data-table-scroll\" data-size=\"14\" data-column-sizing>" +
  "<table class=\"data-table\" aria-label=\"Articles\">" +
  sortableColumns +
  "<thead><tr>" + sortableHeaders + "<th scope=\"col\">Author</th></tr></thead>" +
  sortableRows +
  "</table></div>";

// Row actions and a hidden column. Each row ends in an actions cell with one
// icon-only Button named for its row; the Updated column is hidden through
// data-hidden on its col. The static markup also writes data-column-hidden on
// that column's cells, which n-table writes at runtime.
const actionsColumnsOpen =
  "<colgroup>" +
  "<col data-column=\"title\">" +
  "<col data-column=\"status\" data-width=\"content\">" +
  "<col data-column=\"updated\" data-width=\"content\" data-hidden>" +
  "<col data-column=\"actions\" data-width=\"content\">" +
  "</colgroup>";

const actionsWebComponentMarkup =
  "<n-table size=\"14\" data-table-demo=\"columns\">" +
  "<table class=\"data-table\" aria-label=\"Articles\">" +
  actionsColumnsOpen +
  "<thead><tr><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\">Updated</th><th class=\"data-table__actions\" scope=\"col\" aria-label=\"Actions\"></th></tr></thead>" +
  "<tbody>" +
  "<tr><th scope=\"row\">Color tokens, start to finish</th><td>Published</td><td>2026-11-02</td><td class=\"data-table__actions\"><n-button slots=\"icon-only\" icon=\"more_horiz\" surface=\"transparent\" label=\"Actions for Color tokens, start to finish\"></n-button></td></tr>" +
  "<tr><th scope=\"row\">Density without clutter</th><td>Draft</td><td>2026-11-12</td><td class=\"data-table__actions\"><n-button slots=\"icon-only\" icon=\"more_horiz\" surface=\"transparent\" label=\"Actions for Density without clutter\"></n-button></td></tr>" +
  "<tr><th scope=\"row\">Motion that explains</th><td>Review</td><td>2026-10-21</td><td class=\"data-table__actions\"><n-button slots=\"icon-only\" icon=\"more_horiz\" surface=\"transparent\" label=\"Actions for Motion that explains\"></n-button></td></tr>" +
  "</tbody></table></n-table>";

const actionsButtonOpen = "<td class=\"data-table__actions\"><button class=\"button button--transparent button--14 button--round button--icon-only\" data-slots=\"icon-only\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">more_horiz</span><span class=\"button__label button__label--visually-hidden\">Actions for ";
const actionsButtonClose = "</span></button></td></tr>";
const actionsHiddenCell = "<td data-column-hidden>";
const actionsNativeMarkup =
  "<div class=\"data-table-scroll\" data-size=\"14\" data-column-sizing>" +
  "<table class=\"data-table\" aria-label=\"Articles\">" +
  actionsColumnsOpen +
  "<thead><tr><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\" data-column-hidden>Updated</th><th class=\"data-table__actions\" scope=\"col\" aria-label=\"Actions\"></th></tr></thead>" +
  "<tbody>" +
  "<tr><th scope=\"row\">Color tokens, start to finish</th><td>Published</td>" + actionsHiddenCell + "2026-11-02</td>" + actionsButtonOpen + "Color tokens, start to finish" + actionsButtonClose +
  "<tr><th scope=\"row\">Density without clutter</th><td>Draft</td>" + actionsHiddenCell + "2026-11-12</td>" + actionsButtonOpen + "Density without clutter" + actionsButtonClose +
  "<tr><th scope=\"row\">Motion that explains</th><td>Review</td>" + actionsHiddenCell + "2026-10-21</td>" + actionsButtonOpen + "Motion that explains" + actionsButtonClose +
  "</tbody></table></div>";

// Stacked rows. The example stands in a 360 Resize Frame the reader drags
// wider, so the same table shows both layouts. The static markup writes by hand what
// n-table writes at runtime: each part's table role and each cell's
// data-column-label. A Tag keeps its own width in a stacked line, and Views
// shows where a number stands: on the value edge, in tabular figures.
const stackedColumns =
  "<colgroup>" +
  "<col data-column=\"title\">" +
  "<col data-column=\"status\" data-width=\"content\">" +
  "<col data-column=\"views\" data-width=\"content\">" +
  "<col data-column=\"updated\" data-width=\"content\">" +
  "<col data-column=\"author\" data-width=\"content\">" +
  "</colgroup>";

const stackedWebComponentMarkup =
  "<n-resize-frame width=\"360\" border=\"false\" padding=\"0\">" +
  "<n-table size=\"14\" fold=\"stack\" data-table-demo=\"fold\">" +
  "<table class=\"data-table\" aria-label=\"Articles\">" +
  stackedColumns +
  "<thead><tr><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\">Views</th><th scope=\"col\">Updated</th><th scope=\"col\">Author</th></tr></thead>" +
  "<tbody>" +
  "<tr><th scope=\"row\">Color tokens, start to finish</th><td><n-tag appearance=\"success\">Published</n-tag></td><td>12,480</td><td>2026-11-02</td><td>Nana</td></tr>" +
  "<tr><th scope=\"row\">Density without clutter</th><td><n-tag surface=\"outlined\">Draft</n-tag></td><td>860</td><td>2026-11-12</td><td>Mina</td></tr>" +
  "<tr><th scope=\"row\">Motion that explains</th><td><n-tag appearance=\"warning\">Review</n-tag></td><td>3,215</td><td>2026-10-21</td><td>Joon</td></tr>" +
  "</tbody></table></n-table></n-resize-frame>";

const stackedStatus = "<td role=\"cell\" data-column-label=\"Status\">";
const stackedViews = "</td><td role=\"cell\" data-column-label=\"Views\">";
const stackedUpdated = "</td><td role=\"cell\" data-column-label=\"Updated\">";
const stackedAuthor = "</td><td role=\"cell\" data-column-label=\"Author\">";
const stackedRowOpen = "<tr role=\"row\"><th scope=\"row\" role=\"rowheader\">";
const stackedNativeMarkup =
  "<div class=\"data-table-scroll\" data-size=\"14\" data-fold=\"stack\" data-column-sizing>" +
  "<table class=\"data-table\" role=\"table\" aria-label=\"Articles\">" +
  stackedColumns +
  "<thead role=\"rowgroup\"><tr role=\"row\"><th scope=\"col\" role=\"columnheader\">Title</th><th scope=\"col\" role=\"columnheader\">Status</th><th scope=\"col\" role=\"columnheader\">Views</th><th scope=\"col\" role=\"columnheader\">Updated</th><th scope=\"col\" role=\"columnheader\">Author</th></tr></thead>" +
  "<tbody role=\"rowgroup\">" +
  stackedRowOpen + "Color tokens, start to finish</th>" + stackedStatus + "<span class=\"tag tag--14\" data-appearance=\"success\">Published</span>" + stackedViews + "12,480" + stackedUpdated + "2026-11-02" + stackedAuthor + "Nana</td></tr>" +
  stackedRowOpen + "Density without clutter</th>" + stackedStatus + "<span class=\"tag tag--14 tag--outlined\">Draft</span>" + stackedViews + "860" + stackedUpdated + "2026-11-12" + stackedAuthor + "Mina</td></tr>" +
  stackedRowOpen + "Motion that explains</th>" + stackedStatus + "<span class=\"tag tag--14\" data-appearance=\"warning\">Review</span>" + stackedViews + "3,215" + stackedUpdated + "2026-10-21" + stackedAuthor + "Joon</td></tr>" +
  "</tbody></table></div>";

// Row selection. The web component markup puts one n-checkbox in each
// selection cell and n-table names and drives them; the static markup writes
// the Checkbox class API by hand, with the same names.
const selectCheckbox = "<n-checkbox show-label=\"false\" click-area=\"control\"></n-checkbox>";
const selectableColumns =
  "<colgroup>" +
  "<col data-column=\"select\" data-width=\"fixed\" data-fixed-width=\"track-48\">" +
  "<col data-column=\"title\">" +
  "<col data-column=\"status\" data-width=\"content\">" +
  "<col data-column=\"updated\" data-width=\"content\">" +
  "</colgroup>";

const selectableWebComponentMarkup =
  "<n-table size=\"14\" selectable data-table-demo=\"selection\">" +
  "<table class=\"data-table\" aria-label=\"Articles\">" +
  selectableColumns +
  "<thead><tr><th class=\"data-table__select\" scope=\"col\">" + selectCheckbox + "</th><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\">Updated</th></tr></thead>" +
  "<tbody>" +
  "<tr data-row-id=\"article-1\" data-selected><td class=\"data-table__select\">" + selectCheckbox + "</td><th scope=\"row\">Color tokens, start to finish</th><td>Published</td><td>2026-11-02</td></tr>" +
  "<tr data-row-id=\"article-2\"><td class=\"data-table__select\">" + selectCheckbox + "</td><th scope=\"row\">Density without clutter</th><td>Draft</td><td>2026-11-12</td></tr>" +
  "<tr data-row-id=\"article-3\"><td class=\"data-table__select\">" + selectCheckbox + "</td><th scope=\"row\">Motion that explains</th><td>Review</td><td>2026-10-21</td></tr>" +
  "<tr data-row-id=\"article-4\"><td class=\"data-table__select\">" + selectCheckbox + "</td><th scope=\"row\">Tables that fit a phone</th><td>Published</td><td>2026-09-30</td></tr>" +
  "</tbody></table></n-table>";

const selectBoxOpen = "<span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" ";
const selectBoxUnchecked = selectBoxOpen + "data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label>";
const selectBoxChecked = selectBoxOpen + "data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label>";
const selectBoxMixed = selectBoxOpen + "data-unchecked data-indeterminate><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label>";
const selectableNativeMarkup =
  "<div class=\"data-table-scroll\" data-size=\"14\" data-column-sizing>" +
  "<table class=\"data-table\" aria-label=\"Articles\">" +
  selectableColumns +
  "<thead><tr><th class=\"data-table__select\" scope=\"col\"><label class=\"checkbox-field\" for=\"table-selectable-all\"><span class=\"checkbox\" data-unchecked data-indeterminate><input class=\"checkbox__native\" id=\"table-selectable-all\" type=\"checkbox\" aria-checked=\"mixed\" aria-label=\"Select all rows\">" + selectBoxMixed + "</th><th scope=\"col\">Title</th><th scope=\"col\">Status</th><th scope=\"col\">Updated</th></tr></thead>" +
  "<tbody>" +
  "<tr data-row-id=\"article-1\" data-selected><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-selectable-1\"><span class=\"checkbox\" data-checked><input class=\"checkbox__native\" id=\"table-selectable-1\" type=\"checkbox\" checked aria-checked=\"true\" aria-label=\"Select Color tokens, start to finish\">" + selectBoxChecked + "</td><th scope=\"row\">Color tokens, start to finish</th><td>Published</td><td>2026-11-02</td></tr>" +
  "<tr data-row-id=\"article-2\"><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-selectable-2\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-selectable-2\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Density without clutter\">" + selectBoxUnchecked + "</td><th scope=\"row\">Density without clutter</th><td>Draft</td><td>2026-11-12</td></tr>" +
  "<tr data-row-id=\"article-3\"><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-selectable-3\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-selectable-3\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Motion that explains\">" + selectBoxUnchecked + "</td><th scope=\"row\">Motion that explains</th><td>Review</td><td>2026-10-21</td></tr>" +
  "<tr data-row-id=\"article-4\"><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-selectable-4\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-selectable-4\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Tables that fit a phone\">" + selectBoxUnchecked + "</td><th scope=\"row\">Tables that fit a phone</th><td>Published</td><td>2026-09-30</td></tr>" +
  "</tbody></table></div>";

const tableRecipe = defineRecipe({
  name: "Table",
  slug: "table",
  reconciliation: {
    signals: ["table", "data-table", "datatable", "data-grid"],
  },
  tag: "n-table",
  description: "Responsive data table wrapper with table-level visual axes and default-on per-column sizing.",
  version: "6.0.0",
  source: "src/components/table/table.recipe.ts",
  livePreview: { adapter: "table" },
  previewCustomElement: true,
  summary:
    "Recipe-backed table wrapper. Web Component renders an internal .data-table-scroll container and preserves slotted native table markup; static .data-table class markup remains supported.",
  previewCss: `
.table-preview__surface {
  inline-size: var(--container-full);
  min-inline-size: var(--dimension-0);
  padding: var(--spacing-16);
  overflow-x: auto;
  box-sizing: border-box;
}

.table-preview__surface > .data-table-scroll,
.table-preview__surface > n-table,
.data-table__preview-items > .data-table-scroll,
.data-table__preview-items > n-table {
  inline-size: var(--container-full);
}

.table-preview__surface .data-table:not(.data-table--matrix) {
  min-inline-size: min(var(--container-720), var(--container-full));
}

.table-preview__swatch {
  display: inline-block;
  inline-size: var(--dimension-48);
  block-size: var(--dimension-20);
  border-radius: var(--border-radius-6);
  vertical-align: middle;
}

.table-preview__cell,
.table-preview__value {
  display: grid;
  min-block-size: var(--row-height, var(--container-96));
  place-items: center;
  padding: var(--spacing-24) var(--spacing-16);
}

.table-preview__value {
  padding-block: var(--spacing-0);
}

[data-playground-id="table-playground"] [data-table-column-control] {
  inline-size: var(--container-full);
}

/* The Stacked rows example stands under its caption on the article's whole
   line, so its Resize Frame reaches past 600, where the rows unstack. */
.preview-table[data-preview="stacked-rows"] .data-table--preview > tbody > tr {
  display: grid;
}
.preview-table[data-preview="stacked-rows"] .data-table--preview > tbody > tr > :is(th, td) {
  display: block;
  width: auto;
}
.preview-table[data-preview="stacked-rows"] .data-table--preview > tbody > tr > th[scope="row"] {
  white-space: normal;
  border-inline-end: 0;
  border-bottom: var(--border-width-1) solid var(--border-a20);
}

/* fold=stack measures the Table's own inline size, so it lends no content
   width to the centered stage: the stage holds it in the 360 Resize Frame of
   the Stacked rows example, which takes the stage's line, rows stacked, and
   the reader drags it wider. */
[data-playground-id="table-playground"] .playground__preview:has(> n-resize-frame) {
  inline-size: var(--container-full);
}

[data-playground-id="table-playground"] [data-table-column-control][hidden] {
  display: none;
}

[data-playground-id="table-playground"] [data-table-column-control]:has(:is(n-select, n-toggle-group)[data-prop$="Mode"][value="content"]) :is([data-table-column-option="fixed"], [data-table-column-option="fill"]),
[data-playground-id="table-playground"] [data-table-column-control]:has(:is(n-select, n-toggle-group)[data-prop$="Mode"][value="fixed"]) [data-table-column-option="fill"],
[data-playground-id="table-playground"] [data-table-column-control]:has(:is(n-select, n-toggle-group)[data-prop$="Mode"][value="fixed"]) [data-table-column-option="flexible"],
[data-playground-id="table-playground"] [data-table-column-control]:has(:is(n-select, n-toggle-group)[data-prop$="Mode"][value="fill"]) [data-table-column-option="fixed"] {
  display: none;
}
  `,
  props: [
    TABLE_SURFACE_PROP,
    {
      name: "stripe",
      type: ["none", "even", "odd"],
      default: "none",
      description: "Optional row striping.",
    },
    {
      name: "borderRadius",
      attribute: "border-radius",
      type: ["0", "4", "8", "12", "16", "24", "32", "800"],
      default: "16",
      description: "Shared row-surface frame radius. Omitted uses 16 at every size, the block radius Code, Media, and Callout use, so a Table matches the blocks around it. An explicit value overrides it. The HTML attribute is border-radius. Inside a Content Layout that sets a border-radius, the layout's value is painted.",
    },
    {
      name: "dividerStyle",
      type: ["solid", "dashed", "none"],
      default: "solid",
      description:
        "Shared row-surface separator style. The HTML attribute is divider-style.",
    },
    {
      name: "dividers",
      type: [...TABLE_DIVIDERS],
      default: "all",
      typeName: "TableDividers",
      systemIndex: true,
      description:
        "Which internal lines the Table draws. all draws a line between rows and between columns; rows draws only the lines between rows, so the columns read by their alignment, as in a file list. The outer frame stays either way.",
    },
    {
      name: "actionsVisibility",
      attribute: "actions-visibility",
      type: [...TABLE_ACTIONS_VISIBILITIES],
      default: "visible",
      typeName: "TableActionsVisibility",
      systemIndex: true,
      description:
        "When a row's action control in its .data-table__actions cell shows. visible keeps it in view. auto-hide shows it while the pointer is over the row, while the row has keyboard focus, and while the control's menu is open; it stays in the tab order, and a device without hover always shows it. The HTML attribute is actions-visibility.",
    },
    {
      name: "width",
      type: ["full", "content"],
      default: "full",
      description: "Layout width axis.",
    },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size in pixels. Padding, internal spacing, and related anatomy follow the selected size. An omitted size follows the nearest size context, else 16." },
    {
      name: "reorderHandle",
      type: ["none", "invisible", "auto-hide", "visible"],
      default: "none",
      description:
        "Whether rows move, and what a person grabs to move one. none: nothing moves and no handle shows. invisible: no handle shows, the reorder column is collapsed and the row itself is grabbed. auto-hide: the handle stands in the reorder column, hidden at rest, and shows on row hover or keyboard focus; a device that cannot hover always shows it. visible: stands in the reorder column, always shown. The HTML attribute is reorder-handle.",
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
    {
      name: "columnSizing",
      type: "boolean",
      default: true,
      description:
        "Enables per-column sizing and content-overflow policies declared by native colgroup markup. It is on by default; set the property to false to opt out. The HTML attribute is column-sizing.",
    },
    {
      name: "fold",
      type: [...TABLE_FOLDS],
      default: "none",
      systemIndex: true,
            description:
        "How rows answer a narrow Table. none keeps the columns at every width and scrolls sideways. stack turns each body row into a block below 600px of the Table's own inline size: the header row leaves (a selectable Table keeps its select all Checkbox, labelled, at the top), the row header leads the block, and every other cell shows its column header beside its value. Needs width=full, since the fold measures the Table's own width.",
    },
    {
      name: "selectable",
      type: "boolean",
      default: false,
      systemIndex: true,
            description:
        "Turns on row selection. The n-checkbox authored in each .data-table__select cell becomes a selection control: the one in the header row selects all rows and shows indeterminate while only some are selected; one in a body row selects its row. A row is selected while its tr carries data-selected and is named by data-row-id; the consumer can set data-selected at any time and the Checkboxes follow.",
    },
    {
      name: "interactive",
      type: "boolean",
      default: false,
      systemIndex: true,
      description:
        "Hover and press feedback on body rows, for a Table whose rows a person acts on: selects, opens, or acts from. Visual feedback only, as on Card: the controls in a row keep the keyboard and the action, and the row is never a button. Without it a row is informational and shows no hover; a reorder handle gives its own.",
    },
    {
      name: "emptyLabel",
      attribute: "empty-label",
      type: "string",
      default: "Nothing here yet",
      playgroundControl: false,
      description:
        "What a Table with no rows says under its header when the empty slot holds nothing. Write it for the product's noun and language (No articles yet). The HTML attribute is empty-label.",
    },
    {
      name: "sortColumn",
      attribute: "sort-column",
      type: "string",
      default: "",
      systemIndex: true,
      playgroundControl: false,
      description:
        "Name of the sorted column: the data-column of a col that also carries data-sortable. Empty means no column is sorted. Only this column reports sortDirection; every other sortable header reports none. The HTML attribute is sort-column.",
    },
    {
      name: "sortDirection",
      attribute: "sort-direction",
      type: [...TABLE_SORT_DIRECTIONS],
      default: "none",
      systemIndex: true,
      playgroundControl: false,
      description:
        "Order the sortColumn shows: its header cell takes aria-sort and the matching arrow. The consumer sets it after sorting the rows; the Table never reorders rows itself. The HTML attribute is sort-direction.",
    },
  ],
  variants: {
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    kind: ["data", "matrix", "tokens"],
    stripe: ["none", "even", "odd"],
    borderRadius: ["0", "4", "8", "12", "16", "24", "32", "800"],
    dividerStyle: ["solid", "dashed", "none"],
    dividers: [...TABLE_DIVIDERS],
    actionsVisibility: [...TABLE_ACTIONS_VISIBILITIES],
    width: ["full", "content"],
    size: ["14", "16", "18"],
    reorderHandle: ["none", "invisible", "auto-hide", "visible"],
    reorderStyle: ["live", "indicator"],
    dropDot: ["start", "both", "none"],
    fold: [...TABLE_FOLDS],
    sortDirection: [...TABLE_SORT_DIRECTIONS],
  },
  sizeRelations: {
    "axis": "size",
    "anchor": "textTypography",
    "relations": {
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
      }
    },
    "invariants": {
      "activationTarget": "--target-size-32"
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the table: cell padding, row tracks, and cell type",
      markers: ['.data-table-scroll[data-size="{size}"]', '.data-table[data-size="{size}"]'],
    },
  },
  playgroundDefaults: { surface: TABLE_SURFACE_DEFAULT },
  defaults: {
    surface: TABLE_SURFACE_DEFAULT,
    kind: "data",
    stripe: "none",
    borderRadius: "16",
    dividerStyle: "solid",
    dividers: "all",
    actionsVisibility: "visible",
    width: "full",
    size: "16",
    reorderHandle: "none",
    reorderStyle: "live",
    dropDot: "start",
    columnSizing: "true",
    fold: "none",
    selectable: "false",
    interactive: "false",
    sortDirection: "none",
    emptyLabel: "Nothing here yet",
  },
  slots: [
    {
      name: "default",
      description: "Native table markup using the .data-table class.",
      className: "data-table",
      element: "table",
    },
    {
      name: "empty",
      description: "What the Table shows under its header while its bodies hold no row: an n-empty with border=false (a heading, a description, and the action that adds the first row or clears the filters), or the product's own words. With nothing here the Table shows emptyLabel. The Table cannot tell a collection with nothing in it from a query that matches nothing, so the product gives the content for the case it is in.",
      className: "data-table__empty",
      element: "div",
    },
  ],
  tokens: {},
  states: ["default", "empty", "selected", "sorted", "column-hidden", "hover", "active", "focus-visible"],
  events: [
    {
      name: "table-selection-change",
      detail: "{ selected: string[] }",
      description:
        "Fires when a selection Checkbox is toggled, before the rows change. selected lists the data-row-id of every row that is selected once the change applies, in row order. The Table then sets data-selected on the rows itself; call preventDefault() to refuse the change and set data-selected yourself.",
    },
    {
      name: "table-sort",
      detail: '{ column: string; direction: "ascending" | "descending" }',
      description:
        "Fires when a sortable header is pressed with the pointer, Enter or Space. column is the header's data-column name; direction is the order asked for: ascending first, then the opposite of the column's current order. The Table changes nothing itself: sort the rows, then set sort-column and sort-direction.",
    },
  ],
  capabilities: {
    surface: {
      containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY,
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        states: ["reorder-hover", "sort-header-hover", "sort-header-pressing"],
        selection: "tr[data-selected] paints --background-dim1, one step lighter than the header's --background-dim2; retain row checkbox",
      },
      rowSurface: {
        source: "src/capabilities/surface/row-surface/_index.scss",
        attributes: ["size", "radius", "divider-style"],
        textSelector: ".data-table tbody :is(th, td)",
      },
    },
    interaction: {
      nativeStructure: "table",
      scrollWrapper: "data-table-scroll",
      rowSelection: "tr[data-selected]",
      rowSelectionControls: {
        source: "src/components/table/table-selection.ts",
        hostAttribute: "selectable",
        cellClass: "data-table__select",
        control: "n-checkbox",
        rowIdAttribute: "data-row-id",
        rowLabelAttribute: "data-row-label",
        selectedAttribute: "data-selected",
        selectAll: "thead .data-table__select; indeterminate while some rows are selected",
        names: { selectAll: "Select all rows", row: "Select {row label}" },
        event: "table-selection-change",
        consumerControlled: "data-selected on tr",
      },
      reorderHandle: {
        source: "src/capabilities/interaction/reorder-handle/_index.scss",
        attribute: "reorder-handle",
        values: ["none", "invisible", "auto-hide", "visible"],
        cellSource: "src/components/table/table-reorder.ts",
        cellClass: "data-table__reorder",
        handleClass: "data-table__reorder-handle",
        handleElement: "button",
        position: "first cell of the row, at the inline start, before the selection cell",
        column: "open at its col's fixed width (track-40) while the handle is on (auto-hide or visible); data-collapsed on the col, no width, while the handle is off",
        names: { header: "Reorder", handle: "Reorder {row label}" },
        patternOwnsBehavior: false,
      },
      rowActions: {
        source: "src/components/table/table-actions.ts",
        cellClass: "data-table__actions",
        position: "last cell of the row, or the cell right after the row header (a file list); the control sits at the cell's inline end",
        holds: ["n-button[slots='icon-only']", "n-dropdown-menu"],
        headerName: "aria-label on th.data-table__actions; n-table writes Actions when the cell is empty and unnamed",
        controlName: "the control's own label, naming the row",
        excludedFromRowLabel: true,
      },
      columnVisibility: {
        source: "src/components/table/table-actions.ts",
        columnAttribute: "data-hidden",
        appliedCellAttribute: "data-column-hidden",
        chooser: "not part of the Table; the consumer sets data-hidden",
      },
      fold: {
        source: "src/components/table/table-fold.ts",
        attribute: "fold",
        classAttribute: "data-fold",
        values: ["none", "stack"],
        container: "table / inline-size on .data-table-scroll",
        below: "600px of the Table's own inline size",
        cellLabelAttribute: "data-column-label",
        leadCell: "first th of the body row",
        roles: ["table", "rowgroup", "row", "columnheader", "rowheader", "cell"],
        requiresWidth: "full",
      },
      sortHeaders: {
        source: "src/components/table/table-sort.ts",
        columnAttribute: "data-sortable",
        columnNameAttribute: "data-column",
        hostAttributes: ["sort-column", "sort-direction"],
        directionValues: ["none", "ascending", "descending"],
        headerAttribute: "aria-sort",
        buttonClass: "data-table__sort",
        labelClass: "data-table__sort-label",
        indicatorClass: "data-table__sort-indicator icon",
        indicatorGlyphs: { none: "unfold_more", ascending: "arrow_upward", descending: "arrow_downward" },
        event: "table-sort",
        sortsRows: false,
      },
      columnSizing: {
        source: "src/components/table/table-column-sizing.ts",
        attribute: "column-sizing",
        classAttribute: "data-column-sizing",
        columnElement: "col",
        widthAttribute: "data-width",
        widthValues: ["content", "fill", "fixed"],
        fixedWidthAttribute: "data-fixed-width",
        fillWeightAttribute: "data-fill-weight",
        minWidthAttribute: "data-min-width",
        maxWidthAttribute: "data-max-width",
        contentOverflowAttribute: "data-content-overflow",
        contentOverflowValues: ["wrap", "clip", "ellipsis"],
        appliedCellAttribute: "data-column-content-overflow",
        tokenFamily: "track",
        classRuntimeImport:
          "nanaos/web-components/table-column-sizing",
      },
    },
  },
  accessibility: {
    ariaRequirements: [
      "Slotted content should be a native table.",
      "Use th scope attributes when headers are not obvious.",
      "Provide a caption or surrounding heading when context is not visible.",
      "Checkbox controls inside table cells must have explicit accessible names.",
      "Reorder affordances are managed by interaction/reorder-handle, including drag/drop, keyboard movement, and announcements; table styling remains separate.",
      "A reorder handle is a native button named for its row, Reorder plus the row label; n-table names a handle its author left unnamed. The reorder column's header cell has a name: th.data-table__reorder carries aria-label (n-table writes Reorder when the cell is empty and unnamed). The reorder cell is never part of a row's label.",
      "The handle takes focus in every form: with auto-hide it shows while its row holds focus. Arrow Up and Arrow Down on a focused handle move the row, so dragging is never the only way to reorder.",
      "The actions column's header cell has a name: th.data-table__actions carries aria-label (n-table writes Actions when the cell is empty and unnamed). Each row's control names itself and its row, for example Actions for Color tokens; the actions cell is never part of a row's label.",
      "A hidden column's header and cells are display: none, so they leave the accessibility tree together.",
      "With fold=stack every part of the table states its role (table, rowgroup, row, columnheader, rowheader, cell), because a stacked row is no longer display: table-row and a browser may drop its native table semantics. An authored role stays.",
      "A stacked cell prints its column header (data-column-label) before its value as generated content, so the label is read with the cell. While rows are stacked the header row shows only its selection cell: the select all Checkbox, with its name (Select all rows) shown as its visible label.",
      "With selectable, every selection Checkbox has a name: Select all rows in the header cell, and Select plus the row label in a body cell. The row label is data-row-label, else the row header cell, else the first data cell; text inside aria-hidden parts is left out. A Checkbox authored with its own label attribute keeps it.",
      "The header Checkbox reports mixed (indeterminate) while some, not all, rows are selected. Row selection is carried by the Checkbox state; rows of a native table take no aria-selected.",
      "A sortable column's header cell holds one native button around its label and carries aria-sort: ascending or descending on the sorted column, none on every other sortable column. Only one column is sorted at a time.",
      "The sort direction glyph is aria-hidden; aria-sort carries the order and the header label names the button.",
      "A Table with no rows keeps its header row and shows the empty region under it. The region is the table's description (n-table adds its id to the table's aria-describedby and keeps the author's ids), so a person who lands on the table hears that it is empty. A Table that becomes empty after it was first drawn says the region's words once in a polite status region (WCAG 4.1.3); one that loads empty says nothing.",
      "With no row to select the header Checkbox is disabled. The empty region takes scripted focus (tabindex -1): focus handed to an empty Table goes to the first control in the region, such as the action that adds a row, else to the region itself, never to the page (WCAG 2.4.3).",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "sortHeader.Enter": "Ask for the next order of that column (table-sort).",
      "sortHeader.Space": "Ask for the next order of that column (table-sort).",
      "selectCheckbox.Space": "Toggle the row, or every row from the header cell (table-selection-change).",
      "selectCheckbox.Shift + Space": "Set every row from the last one toggled to this one to the state this one would take (table-selection-change). Shift+click does the same with a pointer.",
      "reorderHandle.ArrowUp": "Move the row up one place.",
      "reorderHandle.ArrowDown": "Move the row down one place.",
      "row.Alt + ArrowUp / ArrowDown": "Move the row from any control inside it, unless the keys already mean something there (a text field, a select).",
      "row.Escape": "With reorder-style indicator: put a held row back.",
    },
    requiresNativeTableSemantics: true,
    captionRecommendedWhenContextIsNotVisible: true,
    ariaLabelRecommendedForUncaptionedStandaloneTables: true,
  },
  semantics: {
    frame: {
      element: "div",
      class: "data-table-scroll",
      purpose: "Owns outer border, radius, overflow, and instance-level presentation variables.",
    },
    table: {
      element: "table",
      class: "data-table",
      requiredChildren: ["thead", "tbody"],
    },
    reorderCell: {
      element: "th | td",
      class: "data-table__reorder",
      purpose: "Reorder cell, first in the row: th in the header row carrying the column's name in aria-label, td in each body row holding the row's handle as its only child. Its column is open while the handle is on (auto-hide or visible) and collapsed, with no width, while the handle is off.",
      requiredChildren: ["button.data-table__reorder-handle.icon[type='button']"],
    },
    reorderHandle: {
      element: "button",
      class: "data-table__reorder-handle icon",
      purpose: "The row's handle, the only child of the row's reorder cell, named Reorder plus the row label.",
      requiredAttributes: ["type='button'"],
      capability: "interaction/reorder-handle",
    },
    actionsCell: {
      element: "th | td",
      class: "data-table__actions",
      purpose: "Row actions cell, last in the row or right after the row header: th in the header row carrying the column's name in aria-label, td in each body row holding one icon-only n-button or one n-dropdown-menu as its only child.",
      requiredChildren: ["n-button[slots='icon-only'][label] | n-dropdown-menu[label]"],
    },
    stackedCell: {
      element: "th | td",
      purpose: "Body cell of a fold=stack Table. n-table writes its column's header text to data-column-label, which the stacked layout prints beside the value; the first row header of the row leads the block and takes no label.",
      optionalAttributes: ["data-column-label", "role"],
    },
    selectCell: {
      element: "th | td",
      class: "data-table__select",
      purpose: "Selection cell: th in the header row for select all, td first in each body row. It holds one n-checkbox as its only child; n-table names it unless it carries a label attribute.",
      requiredChildren: ["n-checkbox[show-label='false'][click-area='control']"],
    },
    row: {
      element: "tr",
      purpose: "Body row. data-row-id names it in table-selection-change, data-selected marks it selected, and data-row-label overrides the label taken from its row header.",
      optionalAttributes: ["data-row-id", "data-row-label", "data-selected"],
    },
    sortButton: {
      element: "button",
      class: "data-table__sort",
      purpose: "Native button n-table places inside the header cell of a sortable column. Its ::before stretches the target and the focus ring over the whole cell.",
      requiredAttributes: ["type='button'"],
      requiredChildren: [".data-table__sort-label", ".data-table__sort-indicator.icon[aria-hidden='true']"],
      activation: ["click", "Enter", "Space"],
    },
    column: {
      element: "col",
      requiredParent: "colgroup",
      widthAttribute: "data-width",
      widthValues: ["content", "fill", "fixed"],
      contentOverflowAttribute: "data-content-overflow",
      contentOverflowValues: ["wrap", "clip", "ellipsis"],
      optionalAttributes: ["data-column", "data-sortable", "data-hidden", "data-collapsed", "data-fixed-width", "data-fill-weight", "data-min-width", "data-max-width", "data-content-overflow"],
    },
  },
  constraints: [
    "Use n-table as a wrapper only; keep the data structure native.",
    "A Table with no row in any tbody is empty: it keeps its header row and draws the empty region under it, inside the frame and after the table, at least 160 tall. Nothing is written into the table's bodies, so a framework that renders the rows keeps them to itself. Fill slot=empty with an n-empty that has border=false, worded for the case the product is in (nothing yet, or nothing that matches the filters), or set emptyLabel for one line of text.",
    "While rows are loading give the Table rows (Skeleton rows) or do not draw it: a Table with no rows says it is empty. Whether the Table is drawn at all when a collection has never held anything is the page's choice (the Collection template shows an Empty in its place); the Table never removes itself.",
    "Matrix and token table variants remain static class API modifiers on .data-table.",
    "Size 14, 16, or 18 anchors the base text and coordinates padding, internal spacing, and related anatomy. An omitted size follows the nearest size context, else 16.",
    "border-radius uses the shared row-surface values 0, 4, 8, 12, 16, 24, 32, and 800. Omitted uses 16 at every size, the block radius Code, Media, and Callout use.",
    "dividerStyle uses the shared row-surface values solid, dashed, and none. It controls internal cell dividers without removing the outer frame.",
    "Selectable rows use [data-selected] on native tr elements.",
    "Selectable rows take the shared selection gestures (src/capabilities/interaction/selection-gestures): Shift+click or Shift+Space on a row's Checkbox sets every row from the last one toggled to that one, and a press on a row's Checkbox dragged across other rows sweeps them to the state the press gave (Escape puts them back; the list scrolls at its edge; a touch press still scrolls). Each step fires one table-selection-change.",
    "dividers rows drops the lines between columns and keeps the lines between rows and the outer frame. actions-visibility auto-hide shows a row's .data-table__actions control on row hover, keyboard focus in the row, or while its menu is open, and always where the device cannot hover; it is the Tree's actions-visibility.",
    "Selected cells consume shared Surface State fill, including on striped rows. Persistent row checkboxes remain visible while reorder hover changes the fill. Informational rows do not acquire hover or pressing feedback; frame and dividers belong to the table surface.",
    "Rows are informational by default and do not receive hover feedback. The reorderHandle capability is the only table-level row interaction that adds a row hover affordance.",
    "reorderHandle values are none, invisible, auto-hide, or visible; it consumes the shared interaction/reorder-handle capability. Use auto-hide unless the handle should stay in view on every device. invisible shows no handle and collapses the reorder column: a press on the row that travels, or a finger held on it, picks the row up, and a control inside the row keeps its own press. Tab reaches the row’s visually hidden move button, outlines the row, and Up or Down moves it.",
    "reorderStyle is live or indicator. live moves the held row with the pointer while the other rows make room. indicator leaves every row in place until the release: the held row dims, a copy of it at its cells' widths follows the pointer, and a line with a ring at its start shows where it will land; Escape puts it back.",
    "auto-hide hides the handle at rest where the device can hover and shows it on row hover or keyboard focus; a device that cannot hover (hover: none) always shows it. auto-hide and visible stand in the reorder column, in the same place with the same look. The frame's data-reorder-handle carries the value.",
    "Change order opens a Dialog after a reorderable Table. Each command moves the row within its own table body and preserves the selection.",
    "Rows that opt into reorderHandle open with a reorder cell: a td.data-table__reorder first in each body row, before the selection cell, holding one button.data-table__reorder-handle.icon (type='button') as its only child, and in the header row a th.data-table__reorder with no visible text. n-table names an unnamed handle Reorder plus the row label and an empty header cell Reorder; write aria-label yourself for another language. Drag/drop logic, keyboard movement and announcements are provided by interaction/reorder-handle.",
    "Give the reorder column a fixed track-40 col. The cell has no padding and keeps the row height: the handle's 32 target sits inside the 40, 48 or 56 row track. While the handle is on (auto-hide or visible) the column is open; while it is off, n-table writes data-collapsed on that col and column sizing gives it no width. Class API markup writes data-collapsed by hand.",
    "Per-column sizing is enabled by default on n-table and can be disabled through the component property; class API consumers opt in through data-column-sizing on .data-table-scroll/.data-table.",
    "Class API consumers import nanaos/web-components/table-column-sizing once to enable measurement and weighted fill behavior.",
    "Declare one col element per logical column inside colgroup. data-width accepts content, fill, or fixed; columns without data-width behave as fill.",
    "Fixed columns require data-fixed-width and use that one exact width in authored markup. Do not combine fixed sizing with minimum or maximum bounds.",
    "Content and fill columns may use data-min-width and data-max-width as optional bounds. All width values accept track token names such as track-96, never raw CSS lengths.",
    "When content and fixed columns are narrower than their host, remaining inline space is shared across content columns; fixed columns remain fixed so intrinsic token maps do not leave an empty trailing lane.",
    "data-content-overflow accepts wrap, clip, or ellipsis per logical column. Omitted values preserve the default wrapping behavior.",
    "Wrap shows the complete value across multiple lines. Clip and ellipsis keep a single visual line while preserving the complete DOM text.",
    "A cell spanning columns with different content-overflow values falls back to wrap so essential content is not hidden unexpectedly.",
    "Use clip and ellipsis for text-like cells, not columns whose hidden overflow could conceal interactive controls.",
    "Multiple fill columns share the remaining inline size by data-fill-weight; omitted or invalid weights resolve to 1.",
    "Column sizing preserves native table semantics and uses horizontal overflow when constrained columns exceed the available inline size.",
    "Column resizing by pointer is not part of this API.",
    "Row actions live in one cell per row marked .data-table__actions, the last cell of the row, or the cell right after the row header so the control stands beside the name it acts on and before the other columns (a file list, with dividers rows and actions-visibility auto-hide). Stacked, the cell stands at the end of the block's first line either way. It is a td holding one icon-only n-button (slots='icon-only', surface='transparent') or one n-dropdown-menu as its only child, and in the header row a th.data-table__actions with no visible text. Give its column data-width='content'. The cell has no block padding and keeps the row height: a 32, 40 or 44px control sits in the 40, 48 or 56px row track.",
    "Name the actions control for its row through its own label (Actions for Color tokens), never Actions alone on every row. The header cell takes aria-label; n-table writes Actions when it is empty and unnamed, so write aria-label yourself for another language. The actions cell never names its row and takes no column label in the stacked layout, where it stands at the end of the block's first line.",
    "A column hides through data-hidden on its col and shows again when the attribute leaves (data-hidden='false' also reads as shown). n-table marks every header and body cell that lies only in hidden columns with data-column-hidden, so the column leaves as a whole; a cell that spans a hidden and a shown column stays. Class API markup writes data-column-hidden on the cells by hand.",
    "Column sizing gives a hidden column no width and no share of the remaining space, and re-measures when data-hidden changes. The Table offers no column chooser: the control that sets data-hidden belongs to the consumer.",
    "fold is none by default: a wide table scrolls sideways inside its frame. fold=stack declares the frame its own inline-size container and, below 600px of it, lays every body row out as a block: the header row leaves, the row's first th leads the block, and each other cell is one line of its column header (data-column-label) and its value. It needs width=full: inline-size containment would collapse a width=content Table, so the container is not declared for one.",
    "With fold=stack n-table writes data-column-label on every body cell from the lowest header cell over its column (text inside aria-hidden parts is left out) and states each part's table role, at every width. Class API markup with data-fold='stack' on .data-table-scroll writes both by hand.",
    "While rows are stacked the header row shows only its selection cell, so sortable headers are out of reach there; a list that must sort in a narrow frame offers that control outside the table. The select all Checkbox stays at the top of the rows on the header's fill with its label shown, so a selection is made or cleared in one press at every width. A row's own selection Checkbox stays, before the leading row header.",
    "While rows are stacked, column sizing stands down (no column widths, no clip or ellipsis: values wrap) and returns when the frame is wide again. fold=stack is not combined with reorderHandle.",
    "A stacked line reads as a name and value pair, as a Description List does: every value, a number included, starts on the value column's start edge and keeps its own width (a Tag, Badge, Button or Avatar never stretches across the column), and figures are tabular, so digits line up from block to block.",
    "Row selection is opt-in through selectable. Author one .data-table__select cell per row (a th in the header row, a td first in each body row) holding one n-checkbox with show-label='false' and click-area='control' as its only child. n-table creates no Checkbox; it drives the ones authored there. Without a label attribute a Checkbox is named Select all rows or Select plus the row label; write the label attribute for another language or wording.",
    "A body row takes part in selection when its tr has data-row-id and its selection cell holds an n-checkbox; the id must be stable across server renders. data-row-label names the row when its row header text is not the right name.",
    "tr[data-selected] is the one source of truth. The consumer sets or removes it (any value but 'false' selects the row; data-selected='false' reads as not selected, like no attribute) and the Checkboxes, the header's checked and indeterminate state, and the selected fill follow.",
    "Toggling a Checkbox fires table-selection-change with { selected } first, then n-table sets data-selected on the rows. preventDefault() refuses the change, and the Checkbox returns to the row's state. The header Checkbox selects or clears every row whose Checkbox is not disabled.",
    "A selection cell around n-checkbox has no padding and keeps the row height: the Checkbox's 32px target sits inside the 40, 48 or 56 row track. Give its column a fixed track-48 col.",
    "A column sorts when its col carries data-sortable and a data-column name. n-table moves that column's header content into a native button (.data-table__sort), adds the direction glyph and sets aria-sort on the th. Author the th as plain text or elements. A framework that adds or removes header child nodes after the first render authors the button itself: a direct child button.data-table__sort holding span.data-table__sort-label is adopted as it is.",
    "sort-column names the sorted column and sort-direction its order (none, ascending, descending). Only that column shows an arrow (arrow_upward, arrow_downward) and reads foreground-default; every other sortable header shows unfold_more in foreground-dim4 and aria-sort='none'. Hover, keyboard focus and press bring the label and the glyph to foreground-default.",
    "The Table does not sort. Pressing a sortable header fires table-sort with { column, direction } and changes nothing; the consumer sorts the rows, on the server or the client, then sets sort-column and sort-direction.",
    "A sortable header keeps the cell's geometry and the row height: the whole cell is the target, the hover and press fill, and the inset focus ring.",
    "Class API markup writes the same result by hand: aria-sort on the th, and inside it button.data-table__sort holding span.data-table__sort-label and span.data-table__sort-indicator.icon[aria-hidden='true'] with the glyph name.",
  ],
  packageTypes: [

    "TableBorderRadius",
    "TableDividerStyle",
    "TableDividers",
    "TableActionsVisibility",
    "TableColumnWidth",
    "TableColumnContentOverflow",
    "TableColumnWidthToken",
    "TableSortRequest",
  ],
  examples: [
    {
      id: "empty",
      title: "Empty, with an Empty and its action",
      group: "Empty",
      props: { size: "14" },
      html: emptySlotNativeMarkup,
      webComponentHtml: emptySlotWebComponentMarkup,
    },
    {
      id: "empty-label",
      title: "Empty, one line of text",
      group: "Empty",
      props: { size: "14", emptyLabel: "No articles yet" },
      html: emptyLabelNativeMarkup,
      webComponentHtml: emptyLabelWebComponentMarkup,
    },
    {
      id: "default",
      title: "Default",
      group: "Data",
      props: { stripe: "none", borderRadius: "16", dividerStyle: "solid", width: "full", size: "16", surface: "outlined", reorderHandle: "none", columnSizing: "true" },
      html: tableDefaultNativeMarkup,
      webComponentHtml: tableDefaultWebComponentMarkup,
    },
    {
      id: "striped",
      title: "Striped density 4",
      group: "Data",
      props: { stripe: "even", borderRadius: "16", size: "14" },
      html: "<div class=\"data-table-scroll\" data-size=\"14\" data-stripe=\"even\"><table class=\"data-table\"><thead><tr><th scope=\"col\">Token</th><th scope=\"col\">Value</th></tr></thead><tbody><tr><td>foreground.default</td><td>Text</td></tr><tr><td>background.default</td><td>Surface</td></tr></tbody></table></div>",
      webComponentHtml: "<n-table size=\"14\" stripe=\"even\"><table class=\"data-table\"><thead><tr><th scope=\"col\">Token</th><th scope=\"col\">Value</th></tr></thead><tbody><tr><td>foreground.default</td><td>Text</td></tr><tr><td>background.default</td><td>Surface</td></tr></tbody></table></n-table>",
    },
    {
      id: "surface-transparent",
      title: "No container",
      group: "Data",
      props: { stripe: "none", borderRadius: "16", size: "14", surface: "transparent" },
      html: "<div class=\"data-table-scroll\" data-container-surface=\"transparent\"><table class=\"data-table\"><thead><tr><th scope=\"col\">Part</th><th scope=\"col\">Requirement</th><th scope=\"col\">Reason</th></tr></thead><tbody><tr><td>Visible items</td><td>Use Tag or Chip</td><td>Keeps the compact item surface consistent.</td></tr><tr><td>Overflow panel</td><td>Place after visible items</td><td>Expanded items move up into the local reading flow.</td></tr></tbody></table></div>",
      webComponentHtml: "<n-table surface=\"transparent\"><table class=\"data-table\"><thead><tr><th scope=\"col\">Part</th><th scope=\"col\">Requirement</th><th scope=\"col\">Reason</th></tr></thead><tbody><tr><td>Visible items</td><td>Use Tag or Chip</td><td>Keeps the compact item surface consistent.</td></tr><tr><td>Overflow panel</td><td>Place after visible items</td><td>Expanded items move up into the local reading flow.</td></tr></tbody></table></n-table>",
    },
    {
      id: "column-sizing",
      title: "Column sizing",
      group: "Data",
      props: { stripe: "none", borderRadius: "16", size: "14", surface: "outlined", columnSizing: "true" },
      html: "<div class=\"data-table-scroll\" data-column-sizing><table class=\"data-table\" aria-label=\"Column sizing\"><colgroup><col data-column=\"key\" data-width=\"content\" data-content-overflow=\"wrap\"><col data-column=\"description\" data-width=\"fill\" data-fill-weight=\"2\" data-min-width=\"track-160\" data-content-overflow=\"ellipsis\"><col data-column=\"status\" data-width=\"fixed\" data-fixed-width=\"track-96\" data-content-overflow=\"clip\"></colgroup><thead><tr><th scope=\"col\">Key</th><th scope=\"col\">Description</th><th scope=\"col\">Status</th></tr></thead><tbody><tr><th scope=\"row\">table.width</th><td>Controls the whole table width independently from its column allocation.</td><td>Stable</td></tr><tr><th scope=\"row\">column.width</th><td>Allocates content, fill, or fixed inline size to one logical column.</td><td>New</td></tr></tbody></table></div>",
      webComponentHtml: "<n-table column-sizing><table class=\"data-table\" aria-label=\"Column sizing\"><colgroup><col data-column=\"key\" data-width=\"content\" data-content-overflow=\"wrap\"><col data-column=\"description\" data-width=\"fill\" data-fill-weight=\"2\" data-min-width=\"track-160\" data-content-overflow=\"ellipsis\"><col data-column=\"status\" data-width=\"fixed\" data-fixed-width=\"track-96\" data-content-overflow=\"clip\"></colgroup><thead><tr><th scope=\"col\">Key</th><th scope=\"col\">Description</th><th scope=\"col\">Status</th></tr></thead><tbody><tr><th scope=\"row\">table.width</th><td>Controls the whole table width independently from its column allocation.</td><td>Stable</td></tr><tr><th scope=\"row\">column.width</th><td>Allocates content, fill, or fixed inline size to one logical column.</td><td>New</td></tr></tbody></table></n-table>",
    },
    {
      id: "selection",
      title: "Selection",
      group: "Data",
      props: { stripe: "none", borderRadius: "16", width: "content", size: "14", surface: "outlined" },
      html: "<div class=\"data-table-scroll\" data-width=\"content\" data-size=\"14\"><table class=\"data-table data-table--selection\" aria-label=\"Team member selection\"><thead><tr><th class=\"data-table__select\" scope=\"col\"><label class=\"checkbox-field\" for=\"table-select-all-checkbox\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-select-all-checkbox\" name=\"table-select-all-checkbox\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select all rows\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></th><th class=\"data-table__name\" scope=\"col\">Name</th><th class=\"data-table__email\" scope=\"col\">Email</th><th class=\"data-table__role\" scope=\"col\">Role</th></tr></thead><tbody><tr data-selected><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-row-1-checkbox\"><span class=\"checkbox\" data-checked><input class=\"checkbox__native\" id=\"table-row-1-checkbox\" name=\"table-row-1-checkbox\" type=\"checkbox\" checked aria-checked=\"true\" aria-label=\"Select Sarah Chen\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Sarah Chen</th><td class=\"data-table__email\">sarah.chen@example.com</td><td class=\"data-table__role\">Admin</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-row-2-checkbox\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-row-2-checkbox\" name=\"table-row-2-checkbox\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Marcus Rodriguez\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Marcus Rodriguez</th><td class=\"data-table__email\">marcus.rodriguez@example.com</td><td class=\"data-table__role\">User</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-row-3-checkbox\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-row-3-checkbox\" name=\"table-row-3-checkbox\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Priya Patel\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Priya Patel</th><td class=\"data-table__email\">priya.patel@example.com</td><td class=\"data-table__role\">User</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-row-4-checkbox\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-row-4-checkbox\" name=\"table-row-4-checkbox\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select David Kim\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">David Kim</th><td class=\"data-table__email\">david.kim@example.com</td><td class=\"data-table__role\">Editor</td></tr></tbody></table></div>",
      webComponentHtml: "<n-table width=\"content\" size=\"14\"><table class=\"data-table data-table--selection\" aria-label=\"Team member selection\"><thead><tr><th class=\"data-table__select\" scope=\"col\"><label class=\"checkbox-field\" for=\"table-select-all-checkbox\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-select-all-checkbox\" name=\"table-select-all-checkbox\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select all rows\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></th><th class=\"data-table__name\" scope=\"col\">Name</th><th class=\"data-table__email\" scope=\"col\">Email</th><th class=\"data-table__role\" scope=\"col\">Role</th></tr></thead><tbody><tr data-selected><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-row-1-checkbox\"><span class=\"checkbox\" data-checked><input class=\"checkbox__native\" id=\"table-row-1-checkbox\" name=\"table-row-1-checkbox\" type=\"checkbox\" checked aria-checked=\"true\" aria-label=\"Select Sarah Chen\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-checked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Sarah Chen</th><td class=\"data-table__email\">sarah.chen@example.com</td><td class=\"data-table__role\">Admin</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-row-2-checkbox\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-row-2-checkbox\" name=\"table-row-2-checkbox\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Marcus Rodriguez\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Marcus Rodriguez</th><td class=\"data-table__email\">marcus.rodriguez@example.com</td><td class=\"data-table__role\">User</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-row-3-checkbox\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-row-3-checkbox\" name=\"table-row-3-checkbox\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select Priya Patel\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">Priya Patel</th><td class=\"data-table__email\">priya.patel@example.com</td><td class=\"data-table__role\">User</td></tr><tr><td class=\"data-table__select\"><label class=\"checkbox-field\" for=\"table-row-4-checkbox\"><span class=\"checkbox\" data-unchecked><input class=\"checkbox__native\" id=\"table-row-4-checkbox\" name=\"table-row-4-checkbox\" type=\"checkbox\" aria-checked=\"false\" aria-label=\"Select David Kim\"><span class=\"checkbox__box\" aria-hidden=\"true\"><span class=\"checkbox__indicator\" data-unchecked><span class=\"icon\" aria-hidden=\"true\">check</span></span></span></span></label></td><th class=\"data-table__name\" scope=\"row\">David Kim</th><td class=\"data-table__email\">david.kim@example.com</td><td class=\"data-table__role\">Editor</td></tr></tbody></table></n-table>",
    },
    {
      id: "sortable-headers",
      title: "Sortable headers",
      group: "Interaction",
      props: { size: "14", sortColumn: "title", sortDirection: "ascending" },
      html: sortableNativeMarkup,
      webComponentHtml: sortableWebComponentMarkup,
    },
    {
      id: "row-selection",
      title: "Row selection",
      group: "Interaction",
      props: { size: "14", selectable: "true" },
      html: selectableNativeMarkup,
      webComponentHtml: selectableWebComponentMarkup,
    },
    {
      id: "stacked-rows",
      title: "In a 360 frame",
      group: "Stacked rows",
      props: { size: "14", fold: "stack" },
      html: stackedNativeMarkup,
      webComponentHtml: stackedWebComponentMarkup,
    },
    {
      id: "row-actions-hidden-column",
      title: "Actions, hidden column",
      group: "Interaction",
      props: { size: "14" },
      html: actionsNativeMarkup,
      webComponentHtml: actionsWebComponentMarkup,
    },
    {
      id: "reorder-handle-auto-hide",
      title: "Reorder handle, auto-hide",
      group: "Interaction",
      props: { size: "14", reorderHandle: "auto-hide" },
      html: reorderAutoHideNativeMarkup,
      webComponentHtml: reorderAutoHideWebComponentMarkup,
    },
    {
      id: "reorder-handle-visible",
      title: "Reorder handle, visible",
      group: "Interaction",
      props: { size: "14", reorderHandle: "visible" },
      html: reorderVisibleNativeMarkup,
      webComponentHtml: reorderVisibleWebComponentMarkup,
    },
  ],
});

export class NTable extends NanaosElement {
  static readonly tag = "n-table";

  @property({ reflect: true }) surface?: ContainerStyle;
  @property({ reflect: true }) stripe: TableStripe = "none";
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: TableBorderRadius;
  @property({ attribute: "divider-style", reflect: true }) dividerStyle?: TableDividerStyle;
  /** all draws lines between rows and between columns; rows draws only the lines between rows. */
  @property({ reflect: true }) dividers: TableDividers = "all";
  /** auto-hide keeps a row's action control out of sight until the row is hovered or has keyboard focus. */
  @property({ attribute: "actions-visibility", reflect: true }) actionsVisibility: TableActionsVisibility = "visible";
  @property({ reflect: true }) width: TableWidth = "full";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ attribute: "size", reflect: true }) size?: TableSize;
  @property({ attribute: "reorder-handle", reflect: true }) reorderHandle: TableReorderHandle = "none";
  @property({ attribute: "reorder-style", reflect: true }) reorderStyle: TableReorderStyle = "live";
  /** The dots of the line where a held row will land (Drop place). */
  @property({ attribute: "drop-dot", reflect: true }) dropDot: "start" | "both" | "none" = "start";
  @property({ type: Boolean, attribute: "column-sizing", reflect: true }) columnSizing = true;
  /** How rows answer a narrow Table: none keeps columns, stack turns rows into blocks below 600px. */
  @property() fold: TableFold = "none";
  /** Row selection: the n-checkbox in every .data-table__select cell follows tr[data-selected]. */
  @property({ type: Boolean, reflect: true }) selectable = false;
  /** Hover and press feedback on body rows a person acts on; visual only. */
  @property({ type: Boolean, reflect: true }) interactive = false;
  /** The data-column name of the sorted column; empty when no column is sorted. */
  @property({ attribute: "sort-column" }) sortColumn = "";
  /** The order the sorted column shows. The consumer sets it; the Table never sorts. */
  @property({ attribute: "sort-direction" }) sortDirection: TableSortDirection = "none";
  /** What a Table with no rows says when the product gives it nothing for the empty slot. */
  @property({ attribute: "empty-label" }) emptyLabel = "Nothing here yet";

  private static instances = 0;
  private readonly emptyId = `table-${++NTable.instances}-empty`;
  // No row in any body. The first look draws the region without a word; a
  // Table that becomes empty later says so once.
  @state() private empty = false;
  @state() private emptyStatus = "";
  private emptyKnown = false;
  private announceEmpty = false;
  // The region held focus when rows came back (its own action added one).
  private emptyHeldFocus = false;

  private tableObserver?: MutationObserver;
  private observedTable: HTMLTableElement | null = null;
  // Shift+click, Shift+Space and a sweep across the rows' Checkboxes.
  private gestures?: SelectionGestures;

  private watchGestures(): void {
    this.gestures ??= installSelectionGestures(this, {
      items: () => {
        const table = this.selectable ? ownTable(this) : null;
        return table ? tableSelectionItems(table) : [];
      },
      selected: () => {
        const table = ownTable(this);
        return table ? tableSelectedIds(table) : [];
      },
      request: (next) => {
        const table = this.selectable ? ownTable(this) : null;
        if (!table) return;
        const change = tableSelectionFor(table, new Set(next));
        if (this.emit<{ selected: string[] }>("table-selection-change", { selected: change.selected })) change.apply();
        this.syncTable();
      },
    });
  }

  private normalizeOption<T extends string>(value: string | undefined, options: readonly T[], fallback: T): T {
    return options.includes(value as T) ? value as T : fallback;
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    initTableColumnSizing();
    refreshTableColumnSizing(this);
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    refreshTableColumnSizing(this);
    this.syncTable();
  }

  // A host moved in the document keeps its render, so it takes up watching
  // its table again here.
  override connectedCallback(): void {
    super.connectedCallback();
    this.watchGestures();
    if (this.hasUpdated) this.syncTable();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    refreshTableColumnSizing(false);
    this.tableObserver?.disconnect();
    this.observedTable = null;
    this.gestures?.disconnect();
    this.gestures = undefined;
  }

  // The handle value the frame renders: an unknown value is none.
  private renderedReorderHandle(): TableReorderHandle {
    return this.normalizeOption(this.reorderHandle, TABLE_REORDER_HANDLES, "none");
  }

  // Brings the authored table in step with the host: the cells of hidden
  // columns, header cells of sortable columns, the selection Checkboxes, the
  // actions header name, the reorder cells, and the roles and labels of a stacking table. It runs after every render and whenever the table's own markup
  // changes (a server render that replaces rows, a framework that rewrites a
  // header), and writes only what differs, so it settles in one pass.
  private syncTable(): void {
    const table = ownTable(this);
    this.observeTable(table);
    if (!table) return;
    syncTableColumnVisibility(table);
    syncTableSort(table, this.sortColumn, this.normalizeOption(this.sortDirection, TABLE_SORT_DIRECTIONS, "none"));
    syncTableActionsHeader(table);
    // The reorder column is open only while a handle shows in it.
    syncTableReorder(table, this.renderedReorderHandle() === "auto-hide" || this.renderedReorderHandle() === "visible");
    if (this.selectable) syncTableSelection(table);
    syncTableFold(table, this.fold === "stack");
    this.syncEmpty(table);
    // The writes above are this element's own; they need no second pass.
    this.tableObserver?.takeRecords();
  }

  // The empty region is drawn by the render, so this runs twice when the
  // rows run out: the first pass asks for the region, the pass after its
  // render ties it to the table and says it.
  private syncEmpty(table: HTMLTableElement): void {
    const empty = tableRowCount(table) === 0;
    const region = this.querySelector<HTMLElement>(":scope > .data-table-scroll > .data-table__empty");
    if (empty !== this.empty) {
      this.announceEmpty = empty && this.emptyKnown;
      // The region leaves with the next render. Focus inside it (on the action
      // that added the row, or on the message) would be lost with it.
      this.emptyHeldFocus = !empty && Boolean(region?.contains(document.activeElement));
      this.empty = empty;
    }
    this.emptyKnown = true;
    syncTableEmptyDescription(table, this.emptyId, Boolean(region));
    if (region && this.announceEmpty) {
      this.announceEmpty = false;
      this.emptyStatus = tableEmptyMessage(region);
    } else if (!region && this.emptyStatus) {
      this.emptyStatus = "";
    }
    if (!region && this.emptyHeldFocus) {
      this.emptyHeldFocus = false;
      // Unless the product has already put focus somewhere, it goes to the
      // Table's first control, on the rows that are back (WCAG 2.4.3).
      const frame = table.parentElement;
      const active = document.activeElement;
      if (frame && (!active || active === document.body)) getFocusLanding(frame)?.focus();
    }
  }

  private observeTable(table: HTMLTableElement | null): void {
    if (table === this.observedTable) return;
    this.tableObserver?.disconnect();
    this.observedTable = table;
    if (!table || typeof MutationObserver !== "function") return;
    // A cell can hold another n-table (the catalog's preview tables do), so
    // changes inside a nested table are that table's business.
    this.tableObserver ??= new MutationObserver((records) => {
      if (records.some((record) => (record.target instanceof Element ? record.target : record.target.parentElement)?.closest("table") === this.observedTable)) this.syncTable();
    });
    this.tableObserver.observe(table, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["data-column", "data-sortable", "data-hidden", "data-row-id", "data-row-label", "data-selected", "disabled", "label", "scope", "colspan", "rowspan"],
    });
  }

  private handleClick = (event: MouseEvent): void => {
    const table = ownTable(this);
    const request = table ? tableSortRequest(table, event.target) : null;
    if (request) this.emit<TableSortRequest>("table-sort", request);
  };

  // A selection Checkbox was toggled. The rows change only when the consumer
  // lets the event through; either way every box is brought back to the rows.
  private handleCheckboxChange = (event: Event): void => {
    const table = this.selectable ? ownTable(this) : null;
    const change = table ? tableSelectionChange(table, event.target) : null;
    if (!change) return;
    if (this.emit<{ selected: string[] }>("table-selection-change", { selected: change.selected })) change.apply();
    this.syncTable();
  };

  render() {

    const stripe = this.normalizeOption(this.stripe, TABLE_STRIPES, "none");
    const radius = this.borderRadius && TABLE_RADII.includes(this.borderRadius)
      ? this.borderRadius
      : undefined;
    const dividerStyle = this.normalizeOption(
      this.dividerStyle,
      TABLE_DIVIDER_STYLES,
      ROW_SURFACE_DEFAULTS.dividerStyle,
    );
    const width = this.normalizeOption(this.width, TABLE_WIDTHS, "full");
    const size = this.size == null ? undefined : this.normalizeOption(this.size, TABLE_SIZES, TABLE_DEFAULT_SIZE);
    const reorderHandle = this.renderedReorderHandle();
    const fold = this.normalizeOption(this.fold, TABLE_FOLDS, "none");
    const dividers = this.normalizeOption(this.dividers, TABLE_DIVIDERS, "all");
    const actionsVisibility = this.normalizeOption(this.actionsVisibility, TABLE_ACTIONS_VISIBILITIES, "visible");
    const surface: Record<string, string | undefined> = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface, TABLE_SURFACE_DEFAULT);

    // The empty region: the product's content, else the label. It takes scripted
    // focus (tabindex -1), so focus handed to an empty Table has a place to land.
    const content = this.empty ? this.slotted("empty") : [];
    const region = this.empty
      ? html`<div class="data-table__empty" id=${this.emptyId} tabindex="-1">${content.length ? content : html`<p class="data-table__empty-label">${this.emptyLabel}</p>`}</div>`
      : nothing;

    return html`<div class="data-table-scroll" data-container-surface=${ifDefined(surface["data-container-surface"])} data-surface=${ifDefined(surface["data-surface"])} data-stripe=${ifDefined(stripe === "none" ? undefined : stripe)} data-radius=${ifDefined(radius)} data-divider-style=${dividerStyle} data-dividers=${ifDefined(dividers === "all" ? undefined : dividers)} data-actions-visibility=${ifDefined(actionsVisibility === "visible" ? undefined : actionsVisibility)} data-width=${ifDefined(width === "full" ? undefined : width)} data-size=${ifDefined(size)} data-reorder-handle=${ifDefined(reorderHandle === "none" ? undefined : reorderHandle)} data-reorder-style=${ifDefined(reorderHandle === "none" ? undefined : this.normalizeOption(this.reorderStyle, TABLE_REORDER_STYLES, "live"))} data-column-sizing=${ifDefined(this.columnSizing ? "" : undefined)} data-fold=${ifDefined(fold === "none" ? undefined : fold)} data-interactive=${ifDefined(this.interactive ? "" : undefined)} @click=${this.handleClick} @checkbox-change=${this.handleCheckboxChange}>${this.slotted()}${region}</div><div class="data-table__status" role="status">${this.emptyStatus}</div>${reorderHandle !== "none" && !this.empty
      ? reorderDialogButton(this.host, () => Array.from(ownTable(this.host)?.tBodies ?? []).flatMap(body => Array.from(body.rows)))
      : nothing}`;
  }
}
