/**
 * Footer's catalog-owned live-preview adapter.
 *
 * The transport owns the window and the message envelope. This module owns
 * only the Footer document fixture: a quiet structural main landmark followed
 * by the authored Footer markup. The main remains in document order but is
 * collapsed in the linked view so the pattern is visible on first paint. The
 * adapter deliberately does not interpret a synthetic viewport value;
 * container queries resolve against the real top-level document width.
 */

import {
  mountFooterPreviewLayout,
  renderFooterPreviewMarkup,
} from "../../../src/patterns/footer/footer.preview-runtime.js";

export const FOOTER_LIVE_PREVIEW_FIXTURE = "footer-live-preview";

const THEMES = new Set(["light", "dark"]);
const DEFAULT_THEME = "light";

const makeFallbackSnapshot = () => ({
  revision: 0,
  values: {
    regions: "directory baseline",
    baselineLayout: "center",
    directoryListHeight: "320",
    leadingDivider: "false",
    background: "false",
  },
  markup: renderFooterPreviewMarkup({
    revision: 0,
    theme: DEFAULT_THEME,
  }, { mode: "linked" }),
  theme: DEFAULT_THEME,
});

/**
 * Keep the fixture content text-free. The structural main stays in the DOM so
 * the document order remains explicit, but the linked preview should reveal
 * the Footer immediately rather than making the user scroll through a blank
 * simulated page.
 */
const PLACEHOLDER_MAIN_MARKUP = `
  <main class="footer-live-preview__main" data-footer-live-preview-main aria-hidden="true">
    <div class="footer-live-preview__placeholder" data-footer-live-preview-placeholder></div>
    <div class="footer-live-preview__placeholder" data-footer-live-preview-placeholder></div>
    <div class="footer-live-preview__placeholder" data-footer-live-preview-placeholder></div>
    <div class="footer-live-preview__placeholder" data-footer-live-preview-placeholder></div>
  </main>
`;

/**
 * Fixture-only CSS. It uses the published semantic/container tokens and leaves
 * the actual Footer anatomy to src/patterns/footer/_index.scss.
 */
const FIXTURE_STYLE = `
  [data-footer-live-preview-root] {
    margin: var(--spacing-0);
    min-block-size: var(--container-full);
  }

  .${FOOTER_LIVE_PREVIEW_FIXTURE} {
    display: flex;
    flex-direction: column;
    inline-size: var(--container-full);
    min-block-size: var(--container-full);
    color: var(--foreground-default);
  }

  .${FOOTER_LIVE_PREVIEW_FIXTURE}__main {
    display: none;
  }

  .${FOOTER_LIVE_PREVIEW_FIXTURE}__placeholder {
    min-block-size: var(--container-160);
    visibility: hidden;
  }

  /* The Footer is an inline-size container, so it has no intrinsic width:
     the canvas centers its items, and only an explicit width keeps it from
     collapsing to its padding. n-footer is display: contents. */
  .${FOOTER_LIVE_PREVIEW_FIXTURE} > n-footer > .footer {
    inline-size: var(--container-full);
    margin-block-start: var(--spacing-0);
  }
`;

const isSafeRevision = (value) =>
  Number.isSafeInteger(value) && value >= 0;

const readTheme = (value, fallback = DEFAULT_THEME) => {
  const candidate = String(value ?? "").toLowerCase();
  return THEMES.has(candidate) ? candidate : fallback;
};

const resolveDocument = (root) => {
  if (root?.nodeType === 9) return root;
  return root?.ownerDocument || globalThis.document || null;
};

const resolveRoot = (root, ownerDocument) => {
  if (root?.nodeType === 9) return root.body;
  if (root) return root;
  return ownerDocument?.body || null;
};

const readViewport = (ownerWindow) => ({
  width: Number.isFinite(ownerWindow?.innerWidth) ? ownerWindow.innerWidth : 0,
  height: Number.isFinite(ownerWindow?.innerHeight) ? ownerWindow.innerHeight : 0,
});

const setDatasetValue = (element, key, value) => {
  if (!element?.dataset) return;
  element.dataset[key] = String(value);
};

const removeDatasetValue = (element, key) => {
  if (!element?.dataset) return;
  delete element.dataset[key];
};

const makeSnapshotResult = (snapshot, viewport, applied, reason = "") => ({
  applied,
  ...(reason ? { reason } : {}),
  revision: snapshot?.revision,
  values: snapshot?.values && typeof snapshot.values === "object"
    ? snapshot.values
    : {},
  theme: snapshot?.theme,
  viewport: { ...viewport },
});

/**
 * Normalize the small cross-window payload without making Footer's control
 * model a public runtime API. `values.viewport`, when present, is retained as
 * data for the caller but never affects layout or markup selection.
 */
export function normalizeFooterLivePreviewSnapshot(snapshot = {}) {
  if (!snapshot || typeof snapshot !== "object") {
    throw new TypeError("Footer live preview snapshot must be an object");
  }
  if (!isSafeRevision(snapshot.revision)) {
    throw new TypeError("Footer live preview snapshot revision must be a non-negative integer");
  }
  if (typeof snapshot.markup !== "string" || !snapshot.markup.trim()) {
    throw new TypeError("Footer live preview snapshot markup must be a non-empty string");
  }
  if (!/<footer(?:\s|>)/i.test(snapshot.markup)) {
    throw new TypeError("Footer live preview snapshot markup must contain a footer landmark");
  }

  const values = snapshot.values && typeof snapshot.values === "object"
    ? { ...snapshot.values }
    : {};
  const theme = readTheme(snapshot.theme ?? values.theme);

  return {
    revision: snapshot.revision,
    values,
    markup: snapshot.markup,
    theme,
  };
}
/**
 * Mount a Footer live preview into a dedicated document root.
 *
 * API consumed by the shared live-preview core:
 *   const adapter = createLivePreviewAdapter(document.body);
 *   adapter.applySnapshot({ revision, values, markup, theme });
 *   adapter.dispose();
 *
 * `onViewportChange` is optional read-only status reporting. It reports the
 * browser's actual `innerWidth`/`innerHeight`, including after a resize.
 */
export function createLivePreviewAdapter(root, options = {}) {
  const ownerDocument = resolveDocument(root);
  const mountRoot = resolveRoot(root, ownerDocument);
  if (!mountRoot || !ownerDocument) {
    throw new TypeError("Footer live preview adapter requires a document root");
  }

  const ownerWindow = ownerDocument.defaultView || globalThis;
  const { onApplied, onViewportChange } = options;
  let disposed = false;
  let latestRevision = -1;
  let latestSnapshot = null;
  let latestViewport = readViewport(ownerWindow);
  let fixtureMounted = false;
  let disposeLayout = () => {};

  const report = (callback, payload) => {
    if (typeof callback !== "function") return;
    try {
      callback(payload);
    } catch {
      // Reporting must never stop the preview document from rendering.
    }
  };

  const syncViewport = () => {
    if (disposed) return latestViewport;
    latestViewport = readViewport(ownerWindow);
    setDatasetValue(mountRoot, "footerLivePreviewViewportWidth", latestViewport.width);
    setDatasetValue(mountRoot, "footerLivePreviewViewportHeight", latestViewport.height);
    report(onViewportChange, { ...latestViewport, revision: latestRevision < 0 ? 0 : latestRevision });
    return latestViewport;
  };

  const handleResize = () => {
    syncViewport();
  };

  ownerWindow.addEventListener?.("resize", handleResize);
  setDatasetValue(mountRoot, "footerLivePreviewRoot", "");
  syncViewport();

  const applySnapshot = (incomingSnapshot) => {
    if (disposed) {
      return makeSnapshotResult(incomingSnapshot, latestViewport, false, "disposed");
    }

    const snapshot = normalizeFooterLivePreviewSnapshot(incomingSnapshot);
    if (snapshot.revision <= latestRevision) {
      return makeSnapshotResult(snapshot, latestViewport, false, "stale");
    }

    latestSnapshot = snapshot;
    latestRevision = snapshot.revision;
    latestViewport = readViewport(ownerWindow);

    // A linked preview owns its own document theme. The catalog remains the
    // state owner; this is just the child-document application step.
    ownerDocument.documentElement?.setAttribute("data-theme", snapshot.theme);
    if (ownerDocument.documentElement?.dataset) {
      ownerDocument.documentElement.dataset.theme = snapshot.theme;
    }

    const viewport = syncViewport();
    const fixtureMarkup = [
      `<div class="${FOOTER_LIVE_PREVIEW_FIXTURE}" data-footer-live-preview data-footer-live-preview-revision="${snapshot.revision}">`,
      `<style data-footer-live-preview-style>${FIXTURE_STYLE}</style>`,
      PLACEHOLDER_MAIN_MARKUP,
      snapshot.markup,
      "</div>",
    ].join("");

    disposeLayout();
    mountRoot.innerHTML = fixtureMarkup;
    disposeLayout = mountFooterPreviewLayout(mountRoot);
    fixtureMounted = true;
    setDatasetValue(mountRoot, "footerLivePreviewRevision", snapshot.revision);
    report(onApplied, {
      revision: snapshot.revision,
      values: snapshot.values,
      theme: snapshot.theme,
      viewport: { ...viewport },
    });

    return makeSnapshotResult(snapshot, viewport, true);
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    ownerWindow.removeEventListener?.("resize", handleResize);
    disposeLayout();
    if (fixtureMounted || mountRoot.innerHTML) {
      mountRoot.innerHTML = "";
    }
    removeDatasetValue(mountRoot, "footerLivePreviewRoot");
    removeDatasetValue(mountRoot, "footerLivePreviewRevision");
    removeDatasetValue(mountRoot, "footerLivePreviewViewportWidth");
    removeDatasetValue(mountRoot, "footerLivePreviewViewportHeight");
    latestSnapshot = null;
    fixtureMounted = false;
  };

  return {
    applySnapshot,
    // A directly opened or stale linked URL may not have a live Catalog
    // opener. Keep that document inspectable until a revisioned snapshot
    // arrives, without making the fallback part of the transport contract.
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
