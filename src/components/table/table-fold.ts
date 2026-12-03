// =============================================================================
// Table fold: stack
//
// With fold="stack" the stylesheet turns each body row into a block while the
// frame is narrower than 600px. Two things the stylesheet cannot do are done
// here, at every width, so nothing changes at the moment the layout folds:
//
// - Roles. A row that is no longer display: table-row can lose its table
//   semantics in a browser's accessibility tree, so every part of the table
//   states the role it already has natively.
// - Labels. Every body cell carries its column's header text in
//   data-column-label, which the stacked layout prints beside the value. The
//   leading row header and the reorder, selection and action cells take no label.
// =============================================================================

import { cellPlaces, isControlCell, rowGroups, visibleText } from "./table-columns";

// What n-table wrote on each part, so turning the fold off takes back exactly
// that, and a role or label the author wrote (before or since) stays.
const ROLE = Symbol.for("nanaos.table.fold-role.v1");
const LABEL = Symbol.for("nanaos.table.fold-label.v1");

type Marked = Element & { [ROLE]?: string; [LABEL]?: string };

function setRole(element: Marked, role: string): void {
  const current = element.getAttribute("role");
  if (current === role) return;
  // A role the author wrote is the author's decision.
  if (current !== null && current !== element[ROLE]) return;
  element.setAttribute("role", role);
  element[ROLE] = role;
}

function clearRole(element: Marked): void {
  if (element[ROLE] !== undefined && element.getAttribute("role") === element[ROLE]) element.removeAttribute("role");
  delete element[ROLE];
}

function setLabel(cell: Marked, label: string): void {
  if (!label) {
    clearLabel(cell);
    return;
  }
  if (cell.getAttribute("data-column-label") !== label) cell.setAttribute("data-column-label", label);
  cell[LABEL] = label;
}

function clearLabel(cell: Marked): void {
  if (cell[LABEL] !== undefined && cell.getAttribute("data-column-label") === cell[LABEL]) cell.removeAttribute("data-column-label");
  delete cell[LABEL];
}

function cellRole(cell: HTMLTableCellElement, inHead: boolean): string {
  if (cell.tagName !== "TH") return "cell";
  const scope = cell.getAttribute("scope");
  if (scope === "col" || scope === "colgroup") return "columnheader";
  if (scope === "row" || scope === "rowgroup") return "rowheader";
  return inHead ? "columnheader" : "rowheader";
}

// The header text of each logical column: the lowest header cell over it.
function columnLabels(table: HTMLTableElement): string[] {
  const labels: string[] = [];
  if (!table.tHead) return labels;
  for (const places of cellPlaces(table.tHead)) {
    for (const { cell, column, span } of places) {
      const label = visibleText(cell);
      for (let offset = 0; offset < span; offset += 1) labels[column + offset] = label;
    }
  }
  return labels;
}

// The first row header leads the block; control cells stand beside it.
function takesLabel(cell: HTMLTableCellElement, lead: HTMLTableCellElement | undefined): boolean {
  return cell !== lead && !isControlCell(cell);
}

/** Writes, or with `stack` off takes back, the roles and the cell labels the stacked layout reads. */
export function syncTableFold(table: HTMLTableElement, stack: boolean): void {
  const groups = rowGroups(table);
  if (!stack) {
    clearRole(table);
    for (const group of groups) {
      clearRole(group);
      for (const row of Array.from(group.rows)) {
        clearRole(row);
        for (const cell of Array.from(row.cells)) {
          clearRole(cell);
          clearLabel(cell);
        }
      }
    }
    return;
  }

  const labels = columnLabels(table);
  setRole(table, "table");
  for (const group of groups) {
    const inHead = group === table.tHead;
    setRole(group, "rowgroup");
    const rows = Array.from(group.rows);
    cellPlaces(group).forEach((places, index) => {
      const row = rows[index];
      if (row) setRole(row, "row");
      const lead = inHead ? undefined : places.find(({ cell }) => cell.tagName === "TH")?.cell;
      for (const { cell, column } of places) {
        setRole(cell, cellRole(cell, inHead));
        if (inHead || !takesLabel(cell, lead)) clearLabel(cell);
        else setLabel(cell, labels[column] ?? "");
      }
    });
  }
}
