import {
  DEFAULT_CONTENT_LAYOUT_PLAYGROUND_STATE,
  renderContentLayoutPlaygroundPreview,
} from "../../../src/catalog/pages/patterns/content-layout-playground-renderer.mjs";
import { mountLightbox } from "../../../src/patterns/lightbox/lightbox.mjs";
import { mountCarousel } from "../../../src/patterns/carousel/carousel.mjs";

/**
 * Content Layout adapter for a catalog-owned detached Live Preview.
 *
 * The adapter owns the boundary between a catalog snapshot and the real
 * browser document. It deliberately does not own Content Layout styling:
 * the mounted markup keeps the public pattern classes and the CSS loaded by
 * the linked preview document owns their semantic-token based presentation.
 *
 * A caller normally mounts into `document.body` in a linked preview document:
 *
 *   const dispose = mountContentLayoutPreview(document.body, snapshot);
 *   // later
 *   dispose();
 */

export const CONTENT_LAYOUT_PREVIEW_STATE_VERSION = 1;

// Every lane the Content Layout recipe declares.
const LANES = new Set(["600", "720", "800", "1000", "1200", "1600", "2000", "full"]);
const CONTENT_LAYOUT_RADII = new Set(["0", "4", "8", "12", "16", "24", "32"]);
const CONTENT_TEXT_SIZES = new Set(["14", "16", "18"]);
const THEMES = new Set(["light", "dark"]);
const DEFAULT_THEME = "light";

// borderRadius has no default: a snapshot without one renders a root without
// data-border-radius, and every block keeps its own radius.
const DEFAULT_VALUES = Object.freeze({
  size: "16",
  lane: "720",
});

/**
 * Keep the disconnected linked preview aligned with the catalog Playground's
 * default content selection. A linked window can render this fallback before
 * its producer sends the first state snapshot.
 */
const renderDefaultMarkup = (values = DEFAULT_VALUES) => {
  const textSize = CONTENT_TEXT_SIZES.has(String(values.size))
    ? String(values.size)
    : DEFAULT_VALUES.size;
  const borderRadius = CONTENT_LAYOUT_RADII.has(String(values.borderRadius))
    ? String(values.borderRadius)
    : undefined;
  const lane = LANES.has(String(values.lane))
    ? String(values.lane)
    : DEFAULT_VALUES.lane;
  const markup = renderContentLayoutPlaygroundPreview({
    ...DEFAULT_CONTENT_LAYOUT_PLAYGROUND_STATE,
    appearance: values.appearance === "brand" ? "brand" : "neutral",
    size: textSize,
    borderRadius,
  });
  return markup.replace(
    /(class="content-layout"[^>]*data-lane=")[^"]*"/,
    `$1${lane}"`,
  );
};

const DEFAULT_MARKUP = renderDefaultMarkup(DEFAULT_VALUES);

const makeFallbackSnapshot = () => ({
  version: CONTENT_LAYOUT_PREVIEW_STATE_VERSION,
  revision: 0,
  values: { ...DEFAULT_VALUES },
  markup: DEFAULT_MARKUP,
  theme: DEFAULT_THEME,
});

const CHROME_SELECTORS = [
  "[data-catalog-chrome]",
  "[data-preview-chrome]",
  ".foundation-header",
  ".catalog-theme",
  ".catalog-sidebar",
  ".catalog-topbar",
  ".catalog-hero",
];

const isSafeRevision = (value) => Number.isSafeInteger(value) && value >= 0;

const normalizeEnum = (value, allowed, fallback) => {
  const normalized = String(value ?? "");
  return allowed.has(normalized) ? normalized : fallback;
};

const normalizeValues = (values = {}) => {
  const source = values && typeof values === "object" && !Array.isArray(values)
    ? values
    : {};
  return {
    ...source,
    appearance: source.appearance === "brand" ? "brand" : "neutral",
    size: normalizeEnum(source.size, CONTENT_TEXT_SIZES, DEFAULT_VALUES.size),
    lane: normalizeEnum(source.lane, LANES, DEFAULT_VALUES.lane),
    borderRadius: normalizeEnum(source.borderRadius, CONTENT_LAYOUT_RADII, undefined),
  };
};

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[character]));

const readTemplateValue = (values, path) => {
  const result = path.split(".").reduce((current, key) => {
    if (!current || typeof current !== "object") return undefined;
    return current[key];
  }, values);
  return result === undefined || result === null ? "" : result;
};

const interpolateMarkup = (markup, values) => String(markup).replace(
  /{{\s*([a-zA-Z0-9_.-]+)\s*}}/g,
  (_, path) => escapeHtml(readTemplateValue(values, path)),
);

const getDocument = (root, requestedDocument) => requestedDocument
  || root?.ownerDocument
  || (typeof document !== "undefined" ? document : null);

const isElement = (value) => Boolean(value && value.nodeType === 1);

const parseMarkup = (ownerDocument, markup) => {
  const template = ownerDocument.createElement("template");
  template.innerHTML = markup;

  // Canonical preview files are HTML documents, while catalog snapshots are
  // normally a body fragment. Neither the document chrome nor executable
  // content belongs in a live adapter mount.
  template.content.querySelectorAll(
    "script, style, link, meta, base, title, " + CHROME_SELECTORS.join(", "),
  ).forEach((element) => element.remove());

  return template.content;
};

const appendFragmentToDocument = (ownerDocument, mountRoot, fragment) => {
  const topLevelElements = [...fragment.children];
  const existingMain = topLevelElements.length === 1
    && topLevelElements[0].tagName.toLowerCase() === "main"
    ? topLevelElements[0]
    : null;

  if (existingMain) {
    existingMain.dataset.contentLayoutLiveDocument = "true";
    existingMain.dataset.contentLayoutScrollContainer = "document";
    mountRoot.append(existingMain);
    return existingMain;
  }

  const main = ownerDocument.createElement("main");
  main.className = "content-layout-live-preview__document";
  main.dataset.contentLayoutLiveDocument = "true";
  main.dataset.contentLayoutScrollContainer = "document";
  main.append(fragment);
  mountRoot.append(main);
  return main;
};

const restoreAttribute = (element, name, previousValue) => {
  if (!element) return;
  if (previousValue === null) element.removeAttribute(name);
  else element.setAttribute(name, previousValue);
};

/**
 * Normalize the transport payload.
 *
 * `values` is intentionally preserved so a producer can add pattern-owned
 * values later. The adapter consumes `appearance`, `size` (the text size),
 * `lane` and `borderRadius`. Markup stays producer-owned and is interpolated
 * only at documented `{{value}}` placeholders.
 */
export function normalizeContentLayoutPreviewSnapshot(snapshot = {}) {
  const source = snapshot && typeof snapshot === "object" ? snapshot : {};
  const sourceValues = source.values && typeof source.values === "object"
    ? source.values
    : {};
  const values = normalizeValues(sourceValues);
  const theme = normalizeEnum(
    source.theme ?? values.theme,
    THEMES,
    "light",
  );

  return {
    version: CONTENT_LAYOUT_PREVIEW_STATE_VERSION,
    revision: isSafeRevision(source.revision) ? source.revision : 0,
    values,
    markup: typeof source.markup === "string" && source.markup.trim()
      ? source.markup
      : renderDefaultMarkup(values),
    theme,
  };
}

/**
 * Render a snapshot's markup fragment. This export is useful to a catalog
 * controller that needs to show the exact same markup in an output panel.
 */
export function renderContentLayoutPreviewMarkup(markup, values = {}) {
  const normalizedValues = normalizeValues(values);
  const sourceMarkup = typeof markup === "string" && markup.trim()
    ? markup
    : renderDefaultMarkup(normalizedValues);
  return interpolateMarkup(sourceMarkup, normalizedValues);
}

/**
 * Mount Content Layout into a real document root.
 *
 * The return value is an idempotent disposer function, matching the Header
 * preview runtime convention. It also exposes `dispose`, `root`, `document`,
 * and `snapshot` properties for integrations that prefer an object-like
 * handle. The root's previous child nodes and document theme are restored on
 * dispose, which makes repeated adapter mounts safe in tests and HMR.
 *
 * @param {Element} root A top-level detached-preview root, normally body.
 * @param {object} snapshot `{revision, values, markup, theme}`.
 * @param {object} [options]
 * @param {Document} [options.document] Owner document override for tests.
 * @param {string} [options.title] Linked document title.
 * @param {(detail: {width: number, height: number, revision: number}) => void} [options.onViewportChange]
 * @returns {Function & {dispose: Function, root: Element, document: Document, snapshot: object}}
 */
export function mountContentLayoutPreview(root, snapshot = {}, options = {}) {
  if (!isElement(root)) {
    throw new TypeError("mountContentLayoutPreview requires an Element root");
  }

  const ownerDocument = getDocument(root, options.document);
  if (!ownerDocument?.createElement) {
    throw new TypeError("mountContentLayoutPreview requires an owner document");
  }

  const previousDisposer = root.__contentLayoutPreviewDisposer;
  previousDisposer?.();

  const normalized = normalizeContentLayoutPreviewSnapshot(snapshot);
  const ownerWindow = ownerDocument.defaultView || globalThis;
  const previousChildren = [...root.childNodes];
  const previousRootClass = root.getAttribute("class");
  const previousRootState = root.getAttribute("data-content-layout-live-preview");
  const previousRootRevision = root.getAttribute("data-content-layout-applied-revision");
  const previousRootSize = root.getAttribute("data-content-layout-size");
  const previousRootBorderRadius = root.getAttribute("data-content-layout-border-radius");
  const previousRootTheme = root.getAttribute("data-content-layout-theme");
  const html = ownerDocument.documentElement;
  const body = ownerDocument.body;
  const previousHtmlTheme = html?.getAttribute("data-theme") ?? null;
  const previousPreviewEmbed = html?.getAttribute("data-preview-embed") ?? null;
  const previousTitle = ownerDocument.title;
  const previousBodyStyle = body?.getAttribute("style") ?? null;
  const listeners = [];
  let disposed = false;
  let lightboxController = null;
  const carouselControllers = [];

  const on = (target, event, listener, listenerOptions) => {
    if (!target?.addEventListener) return;
    target.addEventListener(event, listener, listenerOptions);
    listeners.push(() => target.removeEventListener(event, listener, listenerOptions));
  };

  root.classList.add("content-layout-live-preview-root");
  root.setAttribute("data-content-layout-live-preview", "true");
  root.setAttribute("data-content-layout-applied-revision", String(normalized.revision));
  root.setAttribute("data-content-layout-size", normalized.values.size);
  if (normalized.values.borderRadius === undefined) root.removeAttribute("data-content-layout-border-radius");
  else root.setAttribute("data-content-layout-border-radius", normalized.values.borderRadius);
  root.setAttribute("data-content-layout-theme", normalized.theme);

  // A linked preview is a document, not a framed catalog stage. Removing the
  // embed marker prevents shared preview chrome from applying its framed-page
  // rules when the canonical CSS happens to be loaded in this document.
  html?.removeAttribute("data-preview-embed");
  if (html) html.dataset.theme = normalized.theme;

  if (options.title) ownerDocument.title = options.title;

  // When the body itself is the mount root, keep scrolling on the browser
  // document. Every value here is a semantic token or a CSS keyword; no
  // preview-specific pixel geometry is introduced by the adapter.
  if (body && root === body) {
    body.style.display = "block";
    body.style.padding = "var(--spacing-0)";
    body.style.margin = "var(--spacing-0)";
    body.style.gap = "var(--spacing-0)";
    body.style.overflowX = "auto";
    body.style.overflowY = "auto";
    body.style.color = "var(--foreground-default)";
  }

  const renderedMarkup = renderContentLayoutPreviewMarkup(
    normalized.markup,
    normalized.values,
  );
  const fragment = parseMarkup(ownerDocument, renderedMarkup);
  root.replaceChildren();
  const documentRoot = appendFragmentToDocument(ownerDocument, root, fragment);
  // The document's main is the canvas: one automatic Surface rung like the
  // Playground viewport, so the Cards inside level against it. The
  // body keeps the package's unlayered base paint, which no rung can replace.
  documentRoot.setAttribute("data-surface", "");
  documentRoot.style.minBlockSize = "100dvh";
  const contentLayout = documentRoot.matches?.(".content-layout")
    ? documentRoot
    : documentRoot.querySelector?.(".content-layout");
  if (contentLayout) {
    // The pattern root owns these axes. A producer may send a fragment with
    // stale or missing attributes, so apply the normalized snapshot at the
    // actual rendered root as well as on the mount element.
    contentLayout.setAttribute("data-lane", normalized.values.lane);
    contentLayout.setAttribute("data-size", normalized.values.size);
    contentLayout.setAttribute("data-appearance", normalized.values.appearance);
    // Only a given border-radius is written; without one, the blocks keep their own.
    if (normalized.values.borderRadius === undefined) contentLayout.removeAttribute("data-border-radius");
    else contentLayout.setAttribute("data-border-radius", normalized.values.borderRadius);
    contentLayout.dataset.contentLayoutLivePreview = "true";
    contentLayout.dataset.contentLayoutAppliedRevision = String(normalized.revision);
    contentLayout.dataset.contentLayoutSize = normalized.values.size;
  }

  for (const carousel of documentRoot.querySelectorAll?.("[data-carousel]") ?? []) {
    carouselControllers.push(mountCarousel(carousel));
  }

  const lightboxDialog = documentRoot.querySelector?.("[data-content-layout-lightbox-dialog]");
  const lightboxRoot = documentRoot.querySelector?.("[data-content-layout-lightbox-root]");
  const lightboxTriggers = [...(documentRoot.querySelectorAll?.("[data-content-layout-lightbox-trigger]") ?? [])];
  if (lightboxDialog && lightboxRoot && lightboxTriggers.length) {
    lightboxController = mountLightbox(lightboxRoot, {
      dialog: lightboxDialog,
      items: lightboxTriggers.map((element) => {
        const image = element.querySelector("img");
        const caption = element.dataset.caption;
        return {
          src: image?.currentSrc || image?.src || "",
          alt: image?.alt || "",
          ...(caption ? { caption } : {}),
        };
      }),
      triggers: lightboxTriggers.map((element, itemIndex) => ({ element, itemIndex })),
    });
  }

  const reportViewport = () => {
    if (disposed || typeof options.onViewportChange !== "function") return;
    const width = Number(ownerWindow.innerWidth);
    const height = Number(ownerWindow.innerHeight);
    if (!Number.isFinite(width) || !Number.isFinite(height)) return;
    options.onViewportChange({
      width,
      height,
      revision: normalized.revision,
    });
  };
  on(ownerWindow, "resize", reportViewport);
  reportViewport();

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    listeners.splice(0).forEach((remove) => remove());
    lightboxController?.destroy();
    lightboxController = null;
    carouselControllers.splice(0).forEach((controller) => controller.destroy());

    // A stale disposer must never restore over a newer adapter mount.
    if (root.__contentLayoutPreviewDisposer !== dispose) return;
    root.replaceChildren(...previousChildren);
    restoreAttribute(root, "class", previousRootClass);
    restoreAttribute(root, "data-content-layout-live-preview", previousRootState);
    restoreAttribute(root, "data-content-layout-applied-revision", previousRootRevision);
    restoreAttribute(root, "data-content-layout-size", previousRootSize);
    restoreAttribute(root, "data-content-layout-border-radius", previousRootBorderRadius);
    restoreAttribute(root, "data-content-layout-theme", previousRootTheme);
    restoreAttribute(html, "data-theme", previousHtmlTheme);
    restoreAttribute(html, "data-preview-embed", previousPreviewEmbed);
    if (body) restoreAttribute(body, "style", previousBodyStyle);
    ownerDocument.title = previousTitle;
    delete root.__contentLayoutPreviewDisposer;
  };

  dispose.dispose = dispose;
  dispose.root = root;
  dispose.document = ownerDocument;
  dispose.snapshot = normalized;
  root.__contentLayoutPreviewDisposer = dispose;
  return dispose;
}

const resolvePreviewDocument = (root) => {
  if (root?.nodeType === 9) return root;
  return root?.ownerDocument
    || (typeof document !== "undefined" ? document : null);
};

const resolvePreviewRoot = (root, ownerDocument) => {
  if (root?.nodeType === 9) return root.body;
  return root || ownerDocument?.body || null;
};

const readPreviewViewport = (ownerWindow) => ({
  width: Number.isFinite(ownerWindow?.innerWidth) ? ownerWindow.innerWidth : 0,
  height: Number.isFinite(ownerWindow?.innerHeight) ? ownerWindow.innerHeight : 0,
});

const reportPreviewCallback = (callback, payload) => {
  if (typeof callback !== "function") return;
  try {
    callback(payload);
  } catch {
    // Reporting is observational and must not break the linked preview.
  }
};

const setPreviewDatasetValue = (element, key, value) => {
  if (!element?.dataset) return;
  element.dataset[key] = String(value);
};

const removePreviewDatasetValue = (element, key) => {
  if (!element?.dataset) return;
  delete element.dataset[key];
};

const makePreviewApplyResult = (snapshot, viewport, applied, reason = "") => ({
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
 * Standard adapter contract consumed by the shared live-preview core.
 *
 *   const adapter = createLivePreviewAdapter(document.body);
 *   adapter.applySnapshot({ revision, values, markup, theme });
 *   adapter.dispose();
 *
 * Revisions are monotonic for the lifetime of this adapter; stale or
 * duplicate snapshots do not rerender.
 * `onApplied` and `onViewportChange` are read-only integration callbacks.
 */
export function createLivePreviewAdapter(root, options = {}) {
  const ownerDocument = resolvePreviewDocument(root);
  const mountRoot = resolvePreviewRoot(root, ownerDocument);
  if (!ownerDocument || !mountRoot) {
    throw new TypeError("Content Layout live preview adapter requires a document root");
  }

  const ownerWindow = ownerDocument.defaultView || globalThis;
  const { onApplied, onViewportChange, ...mountOptions } = options;
  let disposed = false;
  let latestRevision = -1;
  let latestSnapshot = null;
  let latestViewport = readPreviewViewport(ownerWindow);
  let currentMountDispose = null;

  const syncViewport = () => {
    if (disposed) return latestViewport;
    latestViewport = readPreviewViewport(ownerWindow);
    setPreviewDatasetValue(mountRoot, "contentLayoutLivePreviewViewportWidth", latestViewport.width);
    setPreviewDatasetValue(mountRoot, "contentLayoutLivePreviewViewportHeight", latestViewport.height);
    reportPreviewCallback(onViewportChange, {
      ...latestViewport,
      revision: latestRevision < 0 ? 0 : latestRevision,
    });
    return latestViewport;
  };

  const handleResize = () => {
    syncViewport();
  };

  ownerWindow.addEventListener?.("resize", handleResize);
  setPreviewDatasetValue(mountRoot, "contentLayoutLivePreviewAdapter", "true");
  syncViewport();

  const applySnapshot = (incomingSnapshot) => {
    if (disposed) {
      return makePreviewApplyResult(incomingSnapshot, latestViewport, false, "disposed");
    }

    const snapshot = normalizeContentLayoutPreviewSnapshot(incomingSnapshot);
    if (snapshot.revision <= latestRevision) {
      return makePreviewApplyResult(snapshot, latestViewport, false, "stale");
    }

    // Explicitly replace the previous mount handle before applying the next
    // revision. This keeps the adapter lifecycle clear to the shared core and
    // prevents stale resize/listener work from surviving an update.
    currentMountDispose?.();
    currentMountDispose = mountContentLayoutPreview(mountRoot, snapshot, {
      ...mountOptions,
      document: ownerDocument,
    });

    latestSnapshot = snapshot;
    latestRevision = snapshot.revision;
    const viewport = syncViewport();
    reportPreviewCallback(onApplied, {
      revision: snapshot.revision,
      values: snapshot.values,
      theme: snapshot.theme,
      viewport: { ...viewport },
    });

    return makePreviewApplyResult(snapshot, viewport, true);
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    ownerWindow.removeEventListener?.("resize", handleResize);
    currentMountDispose?.();
    currentMountDispose = null;
    removePreviewDatasetValue(mountRoot, "contentLayoutLivePreviewAdapter");
    removePreviewDatasetValue(mountRoot, "contentLayoutLivePreviewViewportWidth");
    removePreviewDatasetValue(mountRoot, "contentLayoutLivePreviewViewportHeight");
    latestSnapshot = null;
  };

  return {
    applySnapshot,
    // Keep a directly opened or temporarily disconnected preview useful until
    // the catalog sends its first revisioned Playground snapshot.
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
