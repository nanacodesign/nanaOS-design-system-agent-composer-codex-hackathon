// =============================================================================
// Table row selection
//
// With `selectable` on the host, the Checkbox host authored in each cell
// marked .data-table__select is a selection control: the one in the header
// row selects all rows, the one in a body row selects its row. The rows stay
// the source of truth: a row is selected while its <tr> carries data-selected,
// and it is named by data-row-id. n-table keeps every Checkbox in step with
// the rows, names the ones the author left unnamed, and reports a change
// through table-selection-change. The consumer can set data-selected at any
// time. n-table creates no Checkbox: the consumer instantiates the host.
// =============================================================================

import { rowLabel } from "./table-columns";

export type TableSelectionChange = {
  /** Ids of the rows that are selected once the change applies, in row order. */
  selected: string[];
  /** Writes the change to the rows. Skipped when the consumer cancels the event. */
  apply: () => void;
};

type CheckboxHost = HTMLElement & { checked: boolean; indeterminate: boolean; disabled: boolean; label: string };
type SelectableRow = { row: HTMLTableRowElement; id: string; cell: HTMLTableCellElement; checkbox: CheckboxHost };

const SELECT_CLASS = "data-table__select";
// Marks a header Checkbox this module disabled because no row can be selected.
const NO_ROWS = "data-table-no-rows";

function selectCell(row: HTMLTableRowElement | undefined): HTMLTableCellElement | null {
  return (row ? Array.from(row.cells).find((cell) => cell.classList.contains(SELECT_CLASS)) : null) ?? null;
}

function checkboxIn(cell: HTMLTableCellElement | null): CheckboxHost | null {
  return cell?.querySelector<CheckboxHost>(":scope > n-checkbox") ?? null;
}

// data-selected with any value but "false" (the literal false a framework
// writes for a boolean) selects the row. The Table's styles read the same rule.
function isSelected(row: HTMLTableRowElement): boolean {
  const marker = row.getAttribute("data-selected");
  return marker !== null && marker !== "false";
}

function setSelected(row: HTMLTableRowElement, selected: boolean): void {
  if (selected === isSelected(row)) return;
  // Selecting writes the bare attribute, so a "false" left by the consumer
  // never survives; clearing removes it.
  if (selected) row.setAttribute("data-selected", "");
  else row.removeAttribute("data-selected");
}

function headCell(table: HTMLTableElement): HTMLTableCellElement | null {
  return Array.from(table.tHead?.rows ?? []).map(selectCell).find((cell) => cell != null) ?? null;
}

// Rows that take part: a data-row-id and a Checkbox in the selection cell.
function selectableRows(table: HTMLTableElement): SelectableRow[] {
  const rows: SelectableRow[] = [];
  for (const row of Array.from(table.tBodies).flatMap((body) => Array.from(body.rows))) {
    const cell = selectCell(row);
    const checkbox = checkboxIn(cell);
    const id = row.getAttribute("data-row-id");
    if (cell && checkbox && id) rows.push({ row, id, cell, checkbox });
  }
  return rows;
}

function assign<Key extends "checked" | "indeterminate" | "label">(checkbox: CheckboxHost, key: Key, value: CheckboxHost[Key]): void {
  if (checkbox[key] !== value) checkbox[key] = value;
}

// A label attribute the author wrote (another language, another wording)
// stays; a Checkbox without one is named here.
function name(checkbox: CheckboxHost, label: string): void {
  if (!checkbox.hasAttribute("label")) assign(checkbox, "label", label);
}

/** Brings every selection Checkbox in step with the rows. */
export function syncTableSelection(table: HTMLTableElement): void {
  const rows = selectableRows(table);
  for (const { row, cell, checkbox } of rows) {
    assign(checkbox, "checked", isSelected(row));
    assign(checkbox, "indeterminate", false);
    name(checkbox, `Select ${rowLabel(row)}`.trim());
  }

  const all = checkboxIn(headCell(table));
  if (!all) return;
  // With no row to select the header Checkbox is off. The attribute is written
  // here, not left to the Checkbox's next render, so focus handed to the Table
  // in the same turn already passes it by. A Checkbox the author disabled is
  // left as it is.
  if (rows.length === 0 && !all.disabled) {
    all.setAttribute(NO_ROWS, "");
    all.setAttribute("disabled", "");
  } else if (rows.length > 0 && all.hasAttribute(NO_ROWS)) {
    all.removeAttribute(NO_ROWS);
    all.removeAttribute("disabled");
  }
  // A row whose Checkbox is disabled keeps its state and stays out of the count.
  const open = rows.filter(({ checkbox }) => !checkbox.disabled);
  const selected = open.filter(({ row }) => isSelected(row)).length;
  assign(all, "checked", open.length > 0 && selected === open.length);
  assign(all, "indeterminate", selected > 0 && selected < open.length);
  name(all, "Select all rows");
}

/** The body rows that take part, in row order, for the shared selection gestures. */
export function tableSelectionItems(table: HTMLTableElement): Array<{ id: string; control: Element; target: Element; disabled: boolean }> {
  return selectableRows(table).map(({ row, id, checkbox }) => ({ id, control: checkbox, target: row, disabled: checkbox.disabled }));
}

/** The ids of the selected rows, in row order. */
export function tableSelectedIds(table: HTMLTableElement): string[] {
  return selectableRows(table).filter(({ row }) => isSelected(row)).map(({ id }) => id);
}

/**
 * The change a range or a sweep asks for: the rows whose id is in `ids` are
 * selected, the others are not. A row whose Checkbox is disabled keeps its state.
 */
export function tableSelectionFor(table: HTMLTableElement, ids: ReadonlySet<string>): TableSelectionChange {
  const rows = selectableRows(table);
  const next = new Map(rows.map(({ row, id, checkbox }) => [row, checkbox.disabled ? isSelected(row) : ids.has(id)]));
  return {
    selected: rows.filter(({ row }) => next.get(row)).map(({ id }) => id),
    apply: () => {
      for (const [row, selected] of next) setSelected(row, selected);
    },
  };
}

/**
 * The selection a toggled Checkbox asks for. The header Checkbox selects or
 * clears every row that is not disabled; a row Checkbox changes its own row.
 * Null when the target is not one of this table's selection Checkboxes.
 */
export function tableSelectionChange(table: HTMLTableElement, target: EventTarget | null): TableSelectionChange | null {
  const checkbox = target instanceof Element ? target.closest<CheckboxHost>("n-checkbox") : null;
  const cell = checkbox?.parentElement;
  if (!checkbox || !(cell instanceof HTMLTableCellElement) || !cell.classList.contains(SELECT_CLASS) || cell.closest("table") !== table) return null;

  const rows = selectableRows(table);
  const next = new Map(rows.map(({ row }) => [row, isSelected(row)]));
  if (cell === headCell(table)) {
    for (const { row, checkbox: box } of rows) if (!box.disabled) next.set(row, checkbox.checked);
  } else {
    const row = cell.parentElement;
    if (!(row instanceof HTMLTableRowElement) || !next.has(row)) return null;
    next.set(row, checkbox.checked);
  }

  return {
    selected: rows.filter(({ row }) => next.get(row)).map(({ id }) => id),
    apply: () => {
      for (const [row, selected] of next) setSelected(row, selected);
    },
  };
}
