// AUTO-GENERATED from src/components/table/table-column-sizing.ts. Do not edit by hand.
// @ts-nocheck
// =============================================================================
// Table column sizing runtime
//
// Native table markup remains the semantic source of truth. Consumers opt in
// on the Table host/wrapper and describe each logical column through <col>:
//
//   <n-table column-sizing>
//     <table class="data-table">
//       <colgroup>
//         <col data-width="content">
//         <col data-width="fill" data-fill-weight="2">
//         <col data-width="fixed" data-fixed-width="track-96" data-content-overflow="ellipsis">
//       </colgroup>
//       ...
//     </table>
//   </n-table>
//
// Width constraints accept track token names only. The runtime
// measures content columns synchronously, then distributes the remaining inline
// size across fill columns. A shared global state prevents duplicate observers
// when an application imports both <n-table> and the standalone class API.
// =============================================================================

const ACTIVE_ROOT_SELECTOR = [
  "n-table[column-sizing]",
  ".data-table-scroll[data-column-sizing]",
  ".data-table[data-column-sizing]",
].join(", ");
const COLUMN_SELECTOR = ":scope > colgroup > col";
const COLUMN_ATTRIBUTE_FILTER = [
  "data-hidden",
  "data-collapsed",
  "data-width",
  "data-fixed-width",
  "data-fill-weight",
  "data-min-width",
  "data-max-width",
  "data-content-overflow",
];
const WIDTH_MODES = new Set(["content", "fill", "fixed"]);
const CONTENT_OVERFLOW_MODES = new Set(["wrap", "clip", "ellipsis"]);
const CELL_CONTENT_OVERFLOW_ATTRIBUTE = "data-column-content-overflow";
const TRACK_TOKEN_PATTERN = /^track-(?:24|28|32|40|44|48|56|64|72|80|84|96|120|140|160|200|240|320|360|400|480|520|600|720|800|1000|1200|1600)$/;
const GLOBAL_KEY =
  typeof Symbol === "function"
    ? Symbol.for("nanaos.tableColumnSizing")
    : "__nanaosTableColumnSizing__";

const shared =
  globalThis[GLOBAL_KEY] ??
  (globalThis[GLOBAL_KEY] = {
    controllers: new Set(),
    initialized: false,
    refreshQueued: false,
    relayout: false,
    documentObserver: null,
  });

function activeTableFor(root) {
  if (root.matches?.("table.data-table")) return root;
  return root.querySelector?.("table.data-table") ?? null;
}

function preferredRootFor(table) {
  const host = table.closest("n-table[column-sizing]");
  if (host) return host;
  const wrapper = table.closest(".data-table-scroll[data-column-sizing]");
  if (wrapper) return wrapper;
  return table.matches(".data-table[data-column-sizing]") ? table : null;
}

function scrollContainerFor(root, table) {
  if (root.matches?.(".data-table-scroll")) return root;
  return root.querySelector?.(".data-table-scroll") ?? table.parentElement ?? root;
}

function readLayoutTokenPx(element, value) {
  if (!value || !TRACK_TOKEN_PATTERN.test(value)) return null;
  const resolved = parseFloat(
    getComputedStyle(element).getPropertyValue(`--${value}`),
  );
  return Number.isFinite(resolved) && resolved >= 0 ? resolved : null;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function saveInlineStyle(element, properties) {
  return Object.fromEntries(
    properties.map((property) => [property, element.style[property]]),
  );
}

function restoreInlineStyle(element, snapshot) {
  Object.entries(snapshot).forEach(([property, value]) => {
    element.style[property] = value;
  });
}

function measureIntrinsicWidths(table, columns) {
  const tableProperties = ["width", "minWidth", "maxWidth", "tableLayout"];
  const tableStyle = saveInlineStyle(table, tableProperties);
  const columnStyles = columns.map((column) =>
    saveInlineStyle(column, ["width", "minWidth", "maxWidth"]),
  );

  table.style.width = "max-content";
  table.style.minWidth = "0";
  table.style.maxWidth = "none";
  table.style.tableLayout = "auto";
  columns.forEach((column) => {
    column.style.width = "";
    column.style.minWidth = "";
    column.style.maxWidth = "";
  });

  // Reading the cell boxes forces layout before the original inline styles
  // are restored. The entire measurement happens in one task, so it does not
  // produce a painted intermediate state.
  const widths = columnWidthsFromCells(table, columns);

  columns.forEach((column, index) =>
    restoreInlineStyle(column, columnStyles[index]),
  );
  restoreInlineStyle(table, tableStyle);
  return widths;
}

// Under table-layout:auto every cell that spans one column is as wide as its
// column, so a column's width is read from such a cell. WebKit gives a <col> no
// box (getBoundingClientRect() is 0 wide), so measuring <col> made every content
// column 0 wide in Safari and handed the whole lane to the fill column. A column
// whose every cell spans several columns falls back to its <col> box.
function columnWidthsFromCells(table, columns) {
  const widths = columns.map(() => null);
  let rowGroup = null;
  let occupied = [];
  for (const row of Array.from(table.rows)) {
    if (row.parentElement !== rowGroup) {
      rowGroup = row.parentElement;
      occupied = [];
    }

    let logicalColumn = 0;
    Array.from(row.cells).forEach((cell) => {
      const columnSpan = Math.max(1, cell.colSpan || 1);
      logicalColumn = nextAvailableColumn(occupied, logicalColumn, columnSpan);
      if (columnSpan === 1 && logicalColumn < widths.length && widths[logicalColumn] == null) {
        widths[logicalColumn] = Math.max(0, cell.getBoundingClientRect().width);
      }

      const rowSpan = cell.getAttribute("rowspan") === "0"
        ? Infinity
        : Math.max(1, cell.rowSpan || 1);
      if (rowSpan > 1) {
        for (let offset = 0; offset < columnSpan; offset += 1) {
          const index = logicalColumn + offset;
          occupied[index] = Math.max(occupied[index] ?? 0, rowSpan);
        }
      }
      logicalColumn += columnSpan;
    });

    occupied = occupied.map((remaining) =>
      remaining === Infinity ? Infinity : Math.max(0, remaining - 1),
    );
    if (widths.every((width) => width != null)) break;
  }

  return widths.map((width, index) =>
    width ?? Math.max(0, columns[index].getBoundingClientRect().width),
  );
}

function distributeAdditionalWidths(entries, widths, remaining) {
  let extra = Math.max(0, remaining);
  let active = entries.filter(({ definition, index }) =>
    definition.mode !== "fixed" && definition.max - widths[index] > 0.01,
  );

  while (extra > 0.01 && active.length) {
    const totalWeight = active.reduce(
      (sum, { definition }) => sum + definition.weight,
      0,
    );
    if (totalWeight <= 0) break;

    let consumed = 0;
    const nextActive = [];
    active.forEach(({ definition, index }) => {
      const share = extra * (definition.weight / totalWeight);
      const capacity = definition.max - widths[index];
      const addition = Math.min(share, capacity);
      widths[index] += addition;
      consumed += addition;
      if (capacity - addition > 0.01) {
        nextActive.push({ definition, index });
      }
    });

    if (consumed <= 0.01) break;
    extra -= consumed;
    active = nextActive;
  }

  return extra;
}

// A <col data-hidden> hides its column (n-table marks its cells
// data-column-hidden; class API markup writes that by hand). "false" reads as
// shown, as host booleans do.
function isHiddenColumn(column) {
  const value = column.getAttribute("data-hidden");
  return value != null && value !== "false";
}

// A <col data-collapsed> keeps its cells and takes no width: the Table's
// reorder column while its handle is off (n-table writes it; class API markup
// writes it by hand).
function isCollapsedColumn(column) {
  const value = column.getAttribute("data-collapsed");
  return value != null && value !== "false";
}

function columnDefinition(root, column, intrinsic) {
  // A hidden or collapsed column takes no width and no share of the remaining lane.
  if (isHiddenColumn(column) || isCollapsedColumn(column)) {
    return { column, mode: "fixed", min: 0, max: 0, weight: 1, width: 0 };
  }

  const requestedMode = column.getAttribute("data-width") || "fill";
  const mode = WIDTH_MODES.has(requestedMode) ? requestedMode : "fill";
  const min = readLayoutTokenPx(root, column.getAttribute("data-min-width")) ?? 0;
  const resolvedMax =
    readLayoutTokenPx(root, column.getAttribute("data-max-width")) ?? Infinity;
  const max = Math.max(min, resolvedMax);
  const fixed = readLayoutTokenPx(
    root,
    column.getAttribute("data-fixed-width"),
  );
  const rawWeight = Number(column.getAttribute("data-fill-weight") || 1);
  const weight = Number.isFinite(rawWeight) && rawWeight > 0 ? rawWeight : 1;

  let base = intrinsic;
  if (mode === "fixed" && fixed != null) base = fixed;
  if (mode === "fill") base = min;

  return {
    column,
    mode,
    min,
    max,
    weight,
    width: clamp(base, min, max),
  };
}

function availableInlineSize(root, table) {
  const container = scrollContainerFor(root, table);
  return Math.max(0, container?.clientWidth ?? root.clientWidth ?? 0);
}

function clearColumnContentOverflow(cells) {
  cells.forEach((cell) => {
    cell.removeAttribute(CELL_CONTENT_OVERFLOW_ATTRIBUTE);
  });
  cells.clear();
}

function nextAvailableColumn(occupied, start, span) {
  let candidate = start;
  while (true) {
    while ((occupied[candidate] ?? 0) > 0) candidate += 1;
    const blockedOffset = Array.from(
      { length: span },
      (_, offset) => offset,
    ).find((offset) => (occupied[candidate + offset] ?? 0) > 0);
    if (blockedOffset == null) return candidate;
    candidate += blockedOffset + 1;
  }
}

function overflowForSpan(modes, start, span) {
  const covered = Array.from(
    { length: span },
    (_, offset) => modes[start + offset] ?? "wrap",
  );
  const first = covered[0] ?? "wrap";
  return covered.every((mode) => mode === first) ? first : "wrap";
}

// Writes a cell's overflow attribute only when it changes: rewriting every
// cell invalidated the whole table's style before each measurement.
function applyColumnContentOverflow(table, columns, trackedCells) {
  const modes = columns.map((column) => {
    const requested = column.getAttribute("data-content-overflow");
    return CONTENT_OVERFLOW_MODES.has(requested) ? requested : null;
  });
  if (!modes.some(Boolean)) {
    clearColumnContentOverflow(trackedCells);
    return;
  }

  const seen = new Set();
  let rowGroup = null;
  let occupied = [];
  Array.from(table.rows).forEach((row) => {
    if (row.parentElement !== rowGroup) {
      rowGroup = row.parentElement;
      occupied = [];
    }

    let logicalColumn = 0;
    Array.from(row.cells).forEach((cell) => {
      const columnSpan = Math.max(1, cell.colSpan || 1);
      logicalColumn = nextAvailableColumn(
        occupied,
        logicalColumn,
        columnSpan,
      );
      const coveredModes = Array.from(
        { length: columnSpan },
        (_, offset) => modes[logicalColumn + offset],
      );
      if (coveredModes.some((mode) => mode != null)) {
        const overflow = overflowForSpan(modes, logicalColumn, columnSpan);
        if (cell.getAttribute(CELL_CONTENT_OVERFLOW_ATTRIBUTE) !== overflow) {
          cell.setAttribute(CELL_CONTENT_OVERFLOW_ATTRIBUTE, overflow);
        }
        trackedCells.add(cell);
        seen.add(cell);
      }

      const rowSpan = cell.getAttribute("rowspan") === "0"
        ? Infinity
        : Math.max(1, cell.rowSpan || 1);
      if (rowSpan > 1) {
        for (let offset = 0; offset < columnSpan; offset += 1) {
          const index = logicalColumn + offset;
          occupied[index] = Math.max(occupied[index] ?? 0, rowSpan);
        }
      }
      logicalColumn += columnSpan;
    });

    occupied = occupied.map((remaining) =>
      remaining === Infinity ? Infinity : Math.max(0, remaining - 1),
    );
  });

  // Cells that left the table or lost their column's mode drop the attribute.
  trackedCells.forEach((cell) => {
    if (seen.has(cell)) return;
    cell.removeAttribute(CELL_CONTENT_OVERFLOW_ATTRIBUTE);
    trackedCells.delete(cell);
  });
}

// A table with fold="stack" in a narrow frame is laid out as stacked rows, not
// as columns (its computed display is no longer table). Its widths then
// belong to the stylesheet until it is a table again.
function isColumnLayout(table) {
  return getComputedStyle(table).display === "table";
}

function releaseColumnLayout(table, trackedCells) {
  table.querySelectorAll(COLUMN_SELECTOR).forEach((column) => {
    column.style.width = "";
  });
  clearColumnContentOverflow(trackedCells);
  table.style.width = "";
  table.style.minWidth = "";
  table.style.tableLayout = "";
  table.removeAttribute("data-column-sizing-ready");
}

function applyColumnLayout(root, table, trackedCells) {
  const columns = Array.from(table.querySelectorAll(COLUMN_SELECTOR));
  if (!columns.length) {
    clearColumnContentOverflow(trackedCells);
    table.removeAttribute("data-column-sizing-ready");
    return;
  }

  applyColumnContentOverflow(table, columns, trackedCells);
  const intrinsicWidths = measureIntrinsicWidths(table, columns);
  const definitions = columns.map((column, index) =>
    columnDefinition(root, column, intrinsicWidths[index] ?? 0),
  );
  const available = availableInlineSize(root, table);
  const widths = definitions.map((definition) =>
    definition.mode === "fill" ? definition.min : definition.width,
  );
  const target = Math.max(available, widths.reduce((sum, width) => sum + width, 0));
  const entries = definitions.map((definition, index) => ({ definition, index }));
  let remaining = target - widths.reduce((sum, width) => sum + width, 0);

  // Fill columns get the remaining lane first, preserving their declared
  // weights. If they are absent or capped, intrinsic content columns absorb
  // the leftover space so content-sized maps do not leave a dead trailing lane.
  remaining = distributeAdditionalWidths(
    entries.filter(({ definition }) => definition.mode === "fill"),
    widths,
    remaining,
  );
  distributeAdditionalWidths(
    entries.filter(({ definition }) => definition.mode === "content"),
    widths,
    remaining,
  );

  definitions.forEach((definition, index) => {
    definition.column.style.width = `${widths[index]}px`;
  });

  const total = widths.reduce((sum, width) => sum + width, 0);

  table.style.width = `${total}px`;
  table.style.minWidth = `${total}px`;
  table.style.tableLayout = "fixed";
  table.setAttribute("data-column-sizing-ready", "");
}

function createController(root, table) {
  let frame = 0;
  let destroyed = false;
  const contentOverflowCells = new Set();

  const layout = () => {
    frame = 0;
    if (destroyed || !root.isConnected || !table.isConnected) return;
    if (preferredRootFor(table) !== root) return;
    if (!isColumnLayout(table)) {
      releaseColumnLayout(table, contentOverflowCells);
      return;
    }
    applyColumnLayout(root, table, contentOverflowCells);
  };
  const schedule = () => {
    if (frame || destroyed) return;
    frame = requestAnimationFrame(layout);
  };
  // A resize that folds the table into stacked rows releases the column
  // widths at once, so no frame paints the stacked rows at the old widths.
  const resized = () => {
    if (!destroyed && table.isConnected && !isColumnLayout(table)) {
      releaseColumnLayout(table, contentOverflowCells);
      return;
    }
    schedule();
  };
  const resizeObserver =
    typeof ResizeObserver === "function" ? new ResizeObserver(resized) : null;
  const mutationObserver =
    typeof MutationObserver === "function"
      ? new MutationObserver(schedule)
      : null;

  resizeObserver?.observe(scrollContainerFor(root, table));
  mutationObserver?.observe(table, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: COLUMN_ATTRIBUTE_FILTER,
  });
  // `loadingdone` reports every finished font load; reading `fonts.ready`
  // would recalculate style and layout synchronously for each table.
  const fonts = document.fonts;
  fonts?.addEventListener?.("loadingdone", schedule);
  schedule();

  return {
    root,
    table,
    schedule,
    destroy() {
      destroyed = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      fonts?.removeEventListener?.("loadingdone", schedule);
      releaseColumnLayout(table, contentOverflowCells);
    },
  };
}

// Reconciles which tables are active. A controller already re-measures when
// its own table or scroll container changes, so a refresh re-measures only
// what `relayout` named: every table (true), the table under one root, or
// none. Any other DOM change used to re-measure every table on the page.
function refresh() {
  const relayout = shared.relayout ?? false;
  shared.relayout = false;
  shared.refreshQueued = false;
  if (typeof document === "undefined") return;

  const activeTables = new Map();
  document.querySelectorAll(ACTIVE_ROOT_SELECTOR).forEach((candidate) => {
    const table = activeTableFor(candidate);
    if (!table) return;
    const root = preferredRootFor(table);
    if (root) activeTables.set(table, root);
  });

  shared.controllers.forEach((controller) => {
    if (activeTables.get(controller.table) === controller.root) {
      activeTables.delete(controller.table);
      if (relayout === true || relayout === controller.root) controller.schedule();
      return;
    }
    controller.destroy();
    shared.controllers.delete(controller);
  });

  activeTables.forEach((root, table) => {
    shared.controllers.add(createController(root, table));
  });
}

function queueRefresh(relayout = false) {
  if (relayout) {
    const queued = shared.relayout;
    shared.relayout = relayout === true || (queued && queued !== relayout) ? true : relayout;
  }
  if (shared.refreshQueued || typeof queueMicrotask !== "function") return;
  shared.refreshQueued = true;
  queueMicrotask(refresh);
}

/**
 * Reconcile the active tables after a change. `relayout` also re-measures
 * every table (true, the default), the table under one root element, or
 * none (false). This file ships verbatim as the class API module, so the
 * parameter carries no type annotation.
 * @param {Element | boolean} [relayout]
 */
export function refreshTableColumnSizing(relayout) {
  queueRefresh(relayout === undefined ? true : relayout);
}

export function initTableColumnSizing() {
  if (shared.initialized || typeof document === "undefined") return;
  shared.initialized = true;
  shared.documentObserver = new MutationObserver(() => queueRefresh());
  shared.documentObserver.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["column-sizing", "data-column-sizing"],
  });
  refresh();
}

export function autoInitTableColumnSizing() {
  if (typeof document === "undefined") return;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTableColumnSizing, {
      once: true,
    });
  } else {
    initTableColumnSizing();
  }
}

autoInitTableColumnSizing();
