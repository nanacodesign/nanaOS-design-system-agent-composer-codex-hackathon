// =============================================================================
// Table columns
//
// Shared reading of the native table an n-table wraps: the table itself, its
// <col> declarations, and the logical column every cell starts in. A preview
// table can hold another n-table inside a cell, so everything here walks the
// table's own sections, rows and cells and never searches its descendants.
// =============================================================================

export type TableCellPlace = {
  cell: HTMLTableCellElement;
  /** Zero-based logical column the cell starts in. */
  column: number;
  /** Number of logical columns the cell covers. */
  span: number;
};

/** The native table projected into this host's own frame. */
export function ownTable(host: Element): HTMLTableElement | null {
  const table = host.querySelector(":scope > .data-table-scroll > table");
  return table instanceof HTMLTableElement ? table : null;
}

/** One <col> per logical column, in column order. */
export function columnElements(table: HTMLTableElement): HTMLTableColElement[] {
  return Array.from(table.querySelectorAll<HTMLTableColElement>(":scope > colgroup > col"));
}

/** The column's public name, declared as data-column on its <col>. */
export function columnName(column: Element | undefined): string {
  return column?.getAttribute("data-column")?.trim() ?? "";
}

/** A presence attribute that also reads "false" as off, as host booleans do. */
export function flag(element: Element | undefined, name: string): boolean {
  const value = element?.getAttribute(name);
  return value != null && value !== "false";
}

/**
 * The words a reader sees in a cell. Text inside aria-hidden parts (a reorder
 * handle glyph, a sort arrow) is not part of a name or a label.
 */
export function visibleText(element: Element): string {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let text = "";
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const hidden = node.parentElement?.closest('[aria-hidden="true"]');
    if (hidden && element.contains(hidden)) continue;
    text += node.nodeValue ?? "";
  }
  return text.replace(/\s+/g, " ").trim();
}

// Cells that hold a control of the row, not its data: the reorder, selection
// and actions cells. They never name the row and take no column label.
const CONTROL_CELL_CLASSES = ["data-table__reorder", "data-table__select", "data-table__actions"];

/** True for the reorder, selection and actions cells. */
export function isControlCell(cell: Element): boolean {
  return CONTROL_CELL_CLASSES.some((name) => cell.classList.contains(name));
}

/**
 * The name of a body row: data-row-label when the row declares one, else its
 * row header, else its first data cell. Control cells never name the row.
 */
export function rowLabel(row: HTMLTableRowElement): string {
  const declared = row.getAttribute("data-row-label")?.trim();
  if (declared) return declared;
  const cells = Array.from(row.cells).filter((cell) => !isControlCell(cell));
  const lead = cells.find((cell) => cell.tagName === "TH") ?? cells[0];
  return lead ? visibleText(lead) : "";
}

/**
 * Names a control column's header cell when its author left it empty and
 * unnamed, and takes the name back when the author fills or names the cell.
 * `mark` remembers the name n-table wrote, so an authored one is never replaced.
 */
export function nameEmptyHeader(cell: HTMLTableCellElement, name: string, mark: symbol): void {
  const marked = cell as HTMLTableCellElement & { [key: symbol]: true | undefined };
  const authored = !marked[mark] && (cell.hasAttribute("aria-label") || cell.hasAttribute("aria-labelledby"));
  if (authored) return;
  if (visibleText(cell)) {
    if (marked[mark]) {
      cell.removeAttribute("aria-label");
      delete marked[mark];
    }
    return;
  }
  if (cell.getAttribute("aria-label") !== name) cell.setAttribute("aria-label", name);
  marked[mark] = true;
}

/** The table's row groups in document order: thead, each tbody, tfoot. */
export function rowGroups(table: HTMLTableElement): HTMLTableSectionElement[] {
  return [table.tHead, ...Array.from(table.tBodies), table.tFoot].filter(
    (group): group is HTMLTableSectionElement => group != null,
  );
}

/**
 * Every row of one row group with the logical column each cell starts in.
 * colspan widens a cell; rowspan keeps its columns taken in the rows below,
 * so the cells after it start further along.
 */
export function cellPlaces(group: HTMLTableSectionElement): TableCellPlace[][] {
  const taken: number[] = [];
  return Array.from(group.rows).map((row) => {
    const places: TableCellPlace[] = [];
    let column = 0;
    for (const cell of Array.from(row.cells)) {
      const span = Math.max(1, cell.colSpan || 1);
      while (Array.from({ length: span }, (_, offset) => taken[column + offset] ?? 0).some((rows) => rows > 0)) column += 1;
      places.push({ cell, column, span });
      const rows = cell.getAttribute("rowspan") === "0" ? Infinity : Math.max(1, cell.rowSpan || 1);
      if (rows > 1) {
        for (let offset = 0; offset < span; offset += 1) taken[column + offset] = Math.max(taken[column + offset] ?? 0, rows);
      }
      column += span;
    }
    for (let index = 0; index < taken.length; index += 1) {
      const rows = taken[index] ?? 0;
      taken[index] = rows === Infinity ? Infinity : Math.max(0, rows - 1);
    }
    return places;
  });
}
