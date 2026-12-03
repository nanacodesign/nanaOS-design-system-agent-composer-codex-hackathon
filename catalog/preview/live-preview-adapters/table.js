/**
 * Table adapter for the catalog's detached Live Preview.
 *
 * The Catalog Playground owns the controls and rendered table markup. This
 * adapter owns only the real-document fixture, so the linked window preserves
 * native table semantics while allowing the table to use the actual viewport.
 */

import "../../../src/capabilities/interaction/reorder-handle/reorder-handle.js";
import { CONTAINER_STYLE_VALUES } from "../../assets/js/container-style-values.js";
import { sortTableDemoRows } from "../../assets/js/table-demo-sort.js";

export const TABLE_LIVE_PREVIEW_STATE_VERSION = 1;

const THEMES = new Set(["light", "dark"]);
const SURFACES = new Set(CONTAINER_STYLE_VALUES);
const STRIPES = new Set(["none", "even", "odd"]);
const RADII = new Set(["0", "8", "16", "24", "32", "800"]);
const DIVIDER_STYLES = new Set(["solid", "dashed", "none"]);
const WIDTHS = new Set(["full", "content"]);
const SIZES = new Set(["14", "16", "18"]);
const REORDER_HANDLES = new Set(["none", "auto-hide", "visible"]);
const DEFAULT_THEME = "light";

const DEFAULT_VALUES = Object.freeze({
  surface: "outlined",
  stripe: "none",
  borderRadius: "16",
  dividerStyle: "solid",
  width: "full",
  size: "16",
  reorderHandle: "none",
  columnSizing: true,
});

const DEFAULT_MARKUP = `<n-table stripe="none" border-radius="16" divider-style="solid" width="full" size="16" surface="outlined" reorder-handle="none" column-sizing>
  <table class="data-table" aria-label="Table live preview">
    <colgroup>
      <col data-column="column-1" data-width="content" data-content-overflow="clip">
      <col data-column="column-2" data-width="fixed" data-fixed-width="track-320" data-content-overflow="wrap">
      <col data-column="column-3" data-width="fixed" data-fixed-width="track-320" data-content-overflow="wrap">
    </colgroup>
    <thead>
      <tr><th scope="col">Token</th><th scope="col">Intent</th><th scope="col">Preview</th></tr>
    </thead>
    <tbody>
      <tr><th scope="row">--foreground-default</th><td>Default text and icons.</td><td>A deliberately long typography preview value</td></tr>
      <tr><th scope="row">--background-dim1</th><td>Soft row striping and recessed cells.</td><td>A deliberately long surface preview value</td></tr>
    </tbody>
  </table>
</n-table>`;

const FIXTURE_STYLE = `
  html[data-table-linked-mode="true"],
  html[data-table-linked-mode="true"] body {
    min-block-size: 100dvh;
    margin: var(--spacing-0);
    padding: var(--spacing-0);
  }

  [data-table-live-preview-root] {
    display: block;
    box-sizing: border-box;
    inline-size: var(--container-full);
    min-block-size: 100dvh;
    color: var(--foreground-default);
  }

  /* The fixture is the canvas: one automatic Surface rung, like the
     Playground viewport, so the Table levels as on the inline stage
. */
  .table-live-preview {
    box-sizing: border-box;
    inline-size: var(--container-full);
    min-inline-size: var(--dimension-0);
    min-block-size: 100dvh;
    padding: var(--spacing-40);
    overflow-x: auto;
  }

  .table-live-preview > :is(n-table, .data-table-scroll, table.data-table) {
    min-inline-size: var(--dimension-0);
    max-inline-size: var(--container-full);
  }

  .table-live-preview > n-table,
  .table-live-preview > .data-table-scroll {
    overflow-x: auto;
  }

  .table-live-preview .data-table:not(.data-table--matrix) {
    min-inline-size: min(var(--container-720), var(--container-full));
  }
`;

const isSafeRevision = (value) => Number.isSafeInteger(value) && value >= 0;

const readEnum = (value, allowed, fallback) => {
  const candidate = String(value ?? "");
  return allowed.has(candidate) ? candidate : fallback;
};

const readBoolean = (value, fallback) => {
  if (typeof value === "boolean") return value;
  if (String(value ?? "").toLowerCase() === "true") return true;
  if (String(value ?? "").toLowerCase() === "false") return false;
  return fallback;
};

const readValues = (values = {}) => {
  const source = values && typeof values === "object" && !Array.isArray(values)
    ? values
    : {};
  return {
    ...source,
    surface: readEnum(source.surface, SURFACES, DEFAULT_VALUES.surface),
    stripe: readEnum(source.stripe, STRIPES, DEFAULT_VALUES.stripe),
    borderRadius: readEnum(source.borderRadius, RADII, DEFAULT_VALUES.borderRadius),
    dividerStyle: readEnum(source.dividerStyle, DIVIDER_STYLES, DEFAULT_VALUES.dividerStyle),
    width: readEnum(source.width, WIDTHS, DEFAULT_VALUES.width),
    size: readEnum(source.size, SIZES, DEFAULT_VALUES.size),
    reorderHandle: readEnum(source.reorderHandle, REORDER_HANDLES, DEFAULT_VALUES.reorderHandle),
    columnSizing: readBoolean(source.columnSizing, DEFAULT_VALUES.columnSizing),
  };
};

const readTheme = (value) => readEnum(String(value ?? "").toLowerCase(), THEMES, DEFAULT_THEME);

export function normalizeTablePreviewSnapshot(snapshot = {}) {
  const source = snapshot && typeof snapshot === "object" ? snapshot : {};
  const values = readValues(source.values);
  return {
    version: TABLE_LIVE_PREVIEW_STATE_VERSION,
    revision: isSafeRevision(source.revision) ? source.revision : 0,
    values,
    markup: typeof source.markup === "string" && source.markup.trim()
      ? source.markup
      : DEFAULT_MARKUP,
    theme: readTheme(source.theme ?? values.theme),
  };
}

const makeFallbackSnapshot = () => normalizeTablePreviewSnapshot();

const resolveDocument = (root, requestedDocument) =>
  requestedDocument
  || root?.ownerDocument
  || (typeof document !== "undefined" ? document : null);

const resolveRoot = (root, ownerDocument) => {
  if (root?.nodeType === 9) return root.body;
  return root || ownerDocument?.body || null;
};

const readViewport = (ownerWindow) => ({
  width: Number.isFinite(ownerWindow?.innerWidth) ? ownerWindow.innerWidth : 0,
  height: Number.isFinite(ownerWindow?.innerHeight) ? ownerWindow.innerHeight : 0,
});

const setDatasetValue = (element, key, value) => {
  if (element?.dataset) element.dataset[key] = String(value);
};

const restoreAttribute = (element, name, previousValue) => {
  if (!element) return;
  if (previousValue === null) element.removeAttribute(name);
  else element.setAttribute(name, previousValue);
};

const parseMarkup = (ownerDocument, markup) => {
  const template = ownerDocument.createElement("template");
  template.innerHTML = markup;
  template.content
    .querySelectorAll?.(
      "script, style, link, meta, base, title, [data-catalog-chrome], [data-preview-chrome]",
    )
    .forEach((element) => element.remove());
  return template.content;
};

const snapshotResult = (snapshot, viewport, applied, reason = "") => ({
  applied,
  ...(reason ? { reason } : {}),
  revision: snapshot?.revision ?? 0,
  values: snapshot?.values ?? {},
  theme: snapshot?.theme ?? DEFAULT_THEME,
  viewport: { ...viewport },
});

export function createLivePreviewAdapter(root, options = {}) {
  const ownerDocument = resolveDocument(root, options.document);
  const mountRoot = resolveRoot(root, ownerDocument);
  if (!ownerDocument || !mountRoot) {
    throw new TypeError("Table live-preview adapter requires a document root");
  }

  const ownerWindow = ownerDocument.defaultView || globalThis;
  const html = ownerDocument.documentElement;
  const body = ownerDocument.body;
  const previousChildren = [...mountRoot.childNodes];
  const previousRootState = mountRoot.getAttribute("data-table-live-preview");
  const previousRootRevision = mountRoot.getAttribute("data-table-applied-revision");
  const previousRootTheme = mountRoot.getAttribute("data-table-theme");
  const previousHtmlMode = html?.getAttribute("data-table-linked-mode") ?? null;
  const previousHtmlTheme = html?.getAttribute("data-theme") ?? null;
  const previousBodyStyle = body?.getAttribute("style") ?? null;
  const previousTitle = ownerDocument.title;
  const listeners = [];
  let disposed = false;
  let latestRevision = -1;
  let latestSnapshot = null;
  let latestViewport = readViewport(ownerWindow);

  const on = (target, event, listener) => {
    target?.addEventListener?.(event, listener);
    if (target?.removeEventListener) {
      listeners.push(() => target.removeEventListener(event, listener));
    }
  };

  const reportViewport = () => {
    if (disposed) return;
    latestViewport = readViewport(ownerWindow);
    setDatasetValue(mountRoot, "tableLivePreviewViewportWidth", latestViewport.width);
    setDatasetValue(mountRoot, "tableLivePreviewViewportHeight", latestViewport.height);
    try {
      options.onViewportChange?.({
        ...latestViewport,
        revision: latestRevision < 0 ? 0 : latestRevision,
      });
    } catch {
      // Reporting must never prevent the linked document from rendering.
    }
  };

  on(ownerWindow, "resize", reportViewport);
  // The frame plays the consumer of sortable headers, as the catalog page does.
  on(mountRoot, "table-sort", (event) => {
    const host = event.target?.closest?.("n-table");
    if (host) sortTableDemoRows(host, event.detail);
  });
  mountRoot.setAttribute("data-table-live-preview", "true");
  setDatasetValue(mountRoot, "tableLivePreviewRoot", "true");
  reportViewport();

  const applySnapshot = (incomingSnapshot) => {
    if (disposed) return snapshotResult(incomingSnapshot, latestViewport, false, "disposed");

    const snapshot = normalizeTablePreviewSnapshot(incomingSnapshot);
    if (snapshot.revision <= latestRevision) {
      return snapshotResult(snapshot, latestViewport, false, "stale");
    }

    const fragment = parseMarkup(ownerDocument, snapshot.markup);
    const table = fragment.querySelector?.("n-table, .data-table-scroll, table.data-table");
    const nativeTable = table?.matches?.("table.data-table")
      ? table
      : table?.querySelector?.("table.data-table");
    if (!table || !nativeTable) {
      return snapshotResult(snapshot, latestViewport, false, "missing-table");
    }

    latestSnapshot = snapshot;
    latestRevision = snapshot.revision;
    latestViewport = readViewport(ownerWindow);
    html?.setAttribute("data-table-linked-mode", "true");
    html?.setAttribute("data-theme", snapshot.theme);
    mountRoot.setAttribute("data-table-applied-revision", String(snapshot.revision));
    mountRoot.setAttribute("data-table-theme", snapshot.theme);
    if (options.title) ownerDocument.title = options.title;
    if (body && mountRoot === body) {
      body.style.display = "block";
      body.style.margin = "var(--spacing-0)";
      body.style.padding = "var(--spacing-0)";
      body.style.overflowX = "auto";
      body.style.overflowY = "auto";
      body.style.color = "var(--foreground-default)";
    }

    const fixture = ownerDocument.createElement("main");
    fixture.className = "table-live-preview";
    fixture.setAttribute("data-surface", "");
    fixture.setAttribute("data-table-live-preview", "true");
    fixture.setAttribute("data-table-live-preview-revision", String(snapshot.revision));
    fixture.append(fragment);
    const style = ownerDocument.createElement("style");
    style.setAttribute("data-table-live-preview-style", "true");
    style.textContent = FIXTURE_STYLE;
    mountRoot.replaceChildren(style, fixture);
    reportViewport();
    try {
      options.onApplied?.({
        revision: snapshot.revision,
        values: snapshot.values,
        theme: snapshot.theme,
        viewport: { ...latestViewport },
      });
    } catch {
      // Reporting must never prevent the linked document from rendering.
    }
    return snapshotResult(snapshot, latestViewport, true);
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    listeners.splice(0).forEach((remove) => remove());
    mountRoot.replaceChildren(...previousChildren);
    restoreAttribute(mountRoot, "data-table-live-preview", previousRootState);
    restoreAttribute(mountRoot, "data-table-applied-revision", previousRootRevision);
    restoreAttribute(mountRoot, "data-table-theme", previousRootTheme);
    if (mountRoot.dataset) {
      delete mountRoot.dataset.tableLivePreviewRoot;
      delete mountRoot.dataset.tableLivePreviewViewportWidth;
      delete mountRoot.dataset.tableLivePreviewViewportHeight;
    }
    restoreAttribute(html, "data-table-linked-mode", previousHtmlMode);
    restoreAttribute(html, "data-theme", previousHtmlTheme);
    if (body) restoreAttribute(body, "style", previousBodyStyle);
    ownerDocument.title = previousTitle;
    latestSnapshot = null;
  };

  return {
    applySnapshot,
    fallbackSnapshot: makeFallbackSnapshot(),
    dispose,
    get revision() {
      return latestRevision;
    },
    get snapshot() {
      return latestSnapshot;
    },
    get viewport() {
      return { ...latestViewport };
    },
  };
}

export const patternId = "table";
export default { patternId, createLivePreviewAdapter };
