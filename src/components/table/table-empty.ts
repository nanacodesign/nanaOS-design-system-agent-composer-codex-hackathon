// =============================================================================
// Table empty body
//
// A table whose bodies hold no row says so. n-table draws the empty region
// under the header row, inside the frame, and ties it to the table as its
// description, so a person who lands on the table hears that it is empty.
// The product's rows stay the source of truth: nothing is written into the
// bodies, so a framework that renders the rows never meets a row it did not
// write.
// =============================================================================

/** Rows the product wrote in the table's bodies. */
export function tableRowCount(table: HTMLTableElement): number {
  return Array.from(table.tBodies).reduce((count, body) => count + body.rows.length, 0);
}

/**
 * Adds the empty region's id to the table's aria-describedby while the region
 * is drawn and takes it out again after, keeping the ids the author wrote.
 */
export function syncTableEmptyDescription(table: HTMLTableElement, id: string, described: boolean): void {
  const ids = (table.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  if (described === ids.includes(id)) return;
  const next = described ? [...ids, id] : ids.filter((entry) => entry !== id);
  if (next.length) table.setAttribute("aria-describedby", next.join(" "));
  else table.removeAttribute("aria-describedby");
}

/** The words of the empty region without its controls, for the announcement. */
export function tableEmptyMessage(region: Element): string {
  const copy = region.cloneNode(true) as Element;
  for (const control of Array.from(copy.querySelectorAll("button, a[href], input, select, textarea, n-button, [hidden], [aria-hidden='true']"))) control.remove();
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}
