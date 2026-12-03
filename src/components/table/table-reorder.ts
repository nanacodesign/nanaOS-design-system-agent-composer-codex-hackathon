// =============================================================================
// Table reorder cell
//
// A reorderable row's handle lives in a cell of its own, the row's leading
// cell, marked .data-table__reorder. The handle is the shared reorder-handle
// capability's handle, a button; drag, keyboard movement and announcements
// stay with that capability. Three duties follow the authored markup here:
//
// - Names. An empty, unnamed header cell of the reorder column is named
//   Reorder, and a handle button its author left unnamed is named for its
//   row, Reorder plus the row label.
// - The column. While the handle is on (auto-hide or visible, in the same cell
//   with the same look) the column is open at the width its <col>
//   declares. While the handle is off, the column is collapsed: n-table writes
//   data-collapsed on its <col>, so column sizing gives it no width.
// =============================================================================

import { cellPlaces, columnElements, nameEmptyHeader, rowLabel } from "./table-columns";

const REORDER_CLASS = "data-table__reorder";
const HANDLE_SELECTOR = ":scope > button.data-table__reorder-handle";
// Mark the names n-table wrote, so an authored name is never replaced.
const HEADER_NAMED = Symbol.for("nanaos.table.reorder-header.v1");
const HANDLE_NAMED = Symbol.for("nanaos.table.reorder-handle.v1");

type NamedHandle = HTMLButtonElement & { [HANDLE_NAMED]?: string };

function reorderCell(row: HTMLTableRowElement): HTMLTableCellElement | null {
  return Array.from(row.cells).find((cell) => cell.classList.contains(REORDER_CLASS)) ?? null;
}

function bodyRows(table: HTMLTableElement): HTMLTableRowElement[] {
  return Array.from(table.tBodies).flatMap((body) => Array.from(body.rows));
}

// The <col> of the reorder column: the logical column the first reorder cell
// starts in, read from the header row, else the body.
function reorderColumn(table: HTMLTableElement): HTMLTableColElement | undefined {
  for (const group of [table.tHead, ...Array.from(table.tBodies)]) {
    if (!group) continue;
    for (const places of cellPlaces(group)) {
      const place = places.find(({ cell }) => cell.classList.contains(REORDER_CLASS));
      if (place) return columnElements(table)[place.column];
    }
  }
  return undefined;
}

function nameHandle(handle: NamedHandle, name: string): void {
  const authored = handle[HANDLE_NAMED] === undefined && (handle.hasAttribute("aria-label") || handle.hasAttribute("aria-labelledby"));
  // A name the author changed after n-table wrote one is the author's too.
  if (authored || (handle[HANDLE_NAMED] !== undefined && handle.getAttribute("aria-label") !== handle[HANDLE_NAMED])) return;
  if (handle.getAttribute("aria-label") !== name) handle.setAttribute("aria-label", name);
  handle[HANDLE_NAMED] = name;
}

/**
 * Brings the reorder cells in step with the host: names the header cell and
 * the handles, and opens or collapses the reorder column. `open` is true
 * while the handle shows inside its cell.
 */
export function syncTableReorder(table: HTMLTableElement, open: boolean): void {
  for (const row of Array.from(table.tHead?.rows ?? [])) {
    const cell = reorderCell(row);
    if (cell) nameEmptyHeader(cell, "Reorder", HEADER_NAMED);
  }
  for (const row of bodyRows(table)) {
    const handle = reorderCell(row)?.querySelector<NamedHandle>(HANDLE_SELECTOR);
    if (handle) {
      nameHandle(handle, `Reorder ${rowLabel(row)}`.trim());
      if (!handle.hasAttribute("aria-keyshortcuts")) handle.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown");
    }
  }
  const column = reorderColumn(table);
  if (column && column.hasAttribute("data-collapsed") === open) column.toggleAttribute("data-collapsed", !open);
}
