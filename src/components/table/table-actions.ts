// =============================================================================
// Table row actions and column visibility
//
// Two small duties that follow the authored markup:
//
// - Row actions. A cell marked .data-table__actions holds one icon-only Button
//   or one Dropdown Menu. It is the row's last cell, or the cell right after
//   the row header, so the control stands beside the name it acts on. The control names itself;
//   the header cell of that column must have a name too, so an empty, unnamed
//   th.data-table__actions is named here.
// - Column visibility. A <col data-hidden> hides its column: every header and
//   body cell that lies only in hidden columns is marked data-column-hidden,
//   so header and cells leave together. n-table reflects the attribute; a
//   chooser that sets it belongs to the consumer.
// =============================================================================

import { cellPlaces, columnElements, flag, nameEmptyHeader, rowGroups } from "./table-columns";

// Marks the header name n-table wrote, so an authored name is never replaced.
const NAMED = Symbol.for("nanaos.table.actions-header.v1");

/** Names the header cell of the actions column when its author left it empty and unnamed. */
export function syncTableActionsHeader(table: HTMLTableElement): void {
  for (const row of Array.from(table.tHead?.rows ?? [])) {
    for (const cell of Array.from(row.cells)) {
      if (cell.classList.contains("data-table__actions")) nameEmptyHeader(cell, "Actions", NAMED);
    }
  }
}

/** Marks the cells of every hidden column, and clears the mark when the column shows again. */
export function syncTableColumnVisibility(table: HTMLTableElement): void {
  const hidden = columnElements(table).map((column) => flag(column, "data-hidden"));
  for (const group of rowGroups(table)) {
    for (const places of cellPlaces(group)) {
      for (const { cell, column, span } of places) {
        // A cell that spans a hidden and a shown column stays.
        const gone = Array.from({ length: span }, (_, offset) => hidden[column + offset] === true).every(Boolean);
        if (cell.hasAttribute("data-column-hidden") !== gone) cell.toggleAttribute("data-column-hidden", gone);
      }
    }
  }
}
