// =============================================================================
// Table sort headers
//
// A column is sortable when its <col> carries data-sortable and a data-column
// name. n-table then gives that column's header cell a native button around
// its label, a direction glyph, and aria-sort. The host's sort-column and
// sort-direction say which column is sorted; pressing a header only asks for
// an order through the table-sort event. The table never reorders rows.
// =============================================================================

import { cellPlaces, columnElements, columnName, flag } from "./table-columns";

export type TableSortDirection = "none" | "ascending" | "descending";
export type TableSortRequest = { column: string; direction: "ascending" | "descending" };

const SORT_SELECTOR = ":scope > button.data-table__sort";
const INDICATOR_SELECTOR = ":scope > .data-table__sort-indicator";
const GLYPHS: Record<TableSortDirection, string> = {
  none: "unfold_more",
  ascending: "arrow_upward",
  descending: "arrow_downward",
};
// Marks the buttons n-table created, so a column that stops being sortable
// gets its authored header content back. An authored button stays.
const GENERATED = Symbol.for("nanaos.table.sort-button.v1");

type SortButton = HTMLButtonElement & { [GENERATED]?: true };

function sortButton(cell: HTMLTableCellElement): SortButton {
  let button = cell.querySelector<SortButton>(SORT_SELECTOR);
  if (!button) {
    const document = cell.ownerDocument;
    button = document.createElement("button");
    button.type = "button";
    button.className = "data-table__sort";
    button[GENERATED] = true;
    const label = document.createElement("span");
    label.className = "data-table__sort-label";
    label.append(...Array.from(cell.childNodes));
    button.append(label);
    cell.append(button);
  }
  if (!button.querySelector(INDICATOR_SELECTOR)) {
    const indicator = cell.ownerDocument.createElement("span");
    indicator.className = "data-table__sort-indicator icon";
    indicator.setAttribute("aria-hidden", "true");
    button.append(indicator);
  }
  return button;
}

function release(cell: HTMLTableCellElement): void {
  const button = cell.querySelector<SortButton>(SORT_SELECTOR);
  if (!button) return;
  if (button[GENERATED]) {
    const label = button.querySelector(":scope > .data-table__sort-label");
    button.replaceWith(...Array.from((label ?? button).childNodes));
  } else {
    button.querySelector(INDICATOR_SELECTOR)?.remove();
  }
  cell.removeAttribute("aria-sort");
}

/**
 * Brings every header cell in step with the <col> declarations and the
 * host's sort state. Only the named column reports a direction; the other
 * sortable columns report none.
 */
export function syncTableSort(table: HTMLTableElement, sortColumn: string, sortDirection: TableSortDirection): void {
  const head = table.tHead;
  if (!head) return;
  const columns = columnElements(table);
  for (const places of cellPlaces(head)) {
    for (const { cell, column, span } of places) {
      const declaration = span === 1 ? columns[column] : undefined;
      const name = columnName(declaration);
      if (!name || !flag(declaration, "data-sortable")) {
        release(cell);
        continue;
      }
      const direction = name === sortColumn ? sortDirection : "none";
      const indicator = sortButton(cell).querySelector(INDICATOR_SELECTOR);
      if (indicator && indicator.textContent !== GLYPHS[direction]) indicator.textContent = GLYPHS[direction];
      if (cell.getAttribute("aria-sort") !== direction) cell.setAttribute("aria-sort", direction);
    }
  }
}

/**
 * The order a pressed sort button asks for: ascending first, then the
 * opposite of the column's current direction. Null for any other target.
 */
export function tableSortRequest(table: HTMLTableElement, target: EventTarget | null): TableSortRequest | null {
  const button = target instanceof Element ? target.closest("button.data-table__sort") : null;
  const cell = button?.parentElement;
  const head = table.tHead;
  if (!head || !(cell instanceof HTMLTableCellElement) || cell.closest("table") !== table) return null;
  const columns = columnElements(table);
  for (const places of cellPlaces(head)) {
    const place = places.find((candidate) => candidate.cell === cell);
    if (!place) continue;
    const name = columnName(columns[place.column]);
    if (!name) return null;
    return { column: name, direction: cell.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending" };
  }
  return null;
}
