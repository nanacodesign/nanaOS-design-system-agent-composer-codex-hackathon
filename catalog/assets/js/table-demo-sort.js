/**
 * Catalog consumer for n-table's table-sort event. The Table only asks for an
 * order; a catalog demo (Preview example, Playground stage, Live Preview
 * frame) plays the product: it sorts the body rows by the asked column's cell
 * text, then sets sort-column and sort-direction on the host.
 */
export function sortTableDemoRows(host, { column, direction }) {
  const table = host?.querySelector("table");
  const body = table?.tBodies[0];
  if (!body) return false;
  const index = Array.from(table.querySelectorAll(":scope > colgroup > col")).findIndex((col) => col.dataset.column === column);
  if (index < 0) return false;
  const text = (row) => row.cells[index]?.textContent.trim() ?? "";
  const rows = Array.from(body.rows).sort((a, b) => text(a).localeCompare(text(b), "en", { numeric: true }));
  if (direction === "descending") rows.reverse();
  body.append(...rows);
  host.setAttribute("sort-column", column);
  host.setAttribute("sort-direction", direction);
  return true;
}
