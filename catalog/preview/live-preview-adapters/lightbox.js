import {
  mountLightboxExampleGallery,
  renderLightboxExample,
} from "../../../src/patterns/lightbox/lightbox-example.mjs";

export const LIGHTBOX_PREVIEW_STATE_VERSION = 2;

const KINDS = new Set(["counter", "numbered"]);
const THEMES = new Set(["light", "dark"]);
const DEFAULT_VALUES = Object.freeze({ paginationKind: "counter" });
const DEFAULT_THEME = "light";
const DEFAULT_MARKUP = renderLightboxExample(DEFAULT_VALUES.paginationKind);

const safeRevision = (value) => Number.isSafeInteger(value) && value >= 0;

const normalizeKind = (value) => {
  const candidate = String(value ?? "");
  return KINDS.has(candidate) ? candidate : DEFAULT_VALUES.paginationKind;
};

const normalizeTheme = (value) => {
  const candidate = String(value ?? "").toLowerCase();
  return THEMES.has(candidate) ? candidate : DEFAULT_THEME;
};

const resolveDocument = (root, requestedDocument) =>
  requestedDocument || root?.ownerDocument || globalThis.document || null;

const resolveRoot = (root, ownerDocument) =>
  root?.nodeType === 9 ? root.body : root || ownerDocument?.body || null;

export function normalizeLightboxPreviewSnapshot(snapshot = {}) {
  const source = snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
    ? snapshot
    : {};
  const sourceValues = source.values && typeof source.values === "object" && !Array.isArray(source.values)
    ? source.values
    : {};
  const paginationKind = normalizeKind(sourceValues.paginationKind);
  const sourceMarkup = typeof source.markup === "string" && source.markup.trim()
    ? source.markup
    : DEFAULT_MARKUP;
  const markup = sourceMarkup.replace(
    /(data-lightbox-pagination-kind=")[^"]*(")/,
    `$1${paginationKind}$2`,
  );

  return {
    version: LIGHTBOX_PREVIEW_STATE_VERSION,
    revision: safeRevision(source.revision) ? source.revision : 0,
    values: { ...sourceValues, paginationKind },
    markup,
    theme: normalizeTheme(source.theme ?? sourceValues.theme),
  };
}

const parseMarkup = (ownerDocument, markup) => {
  const template = ownerDocument.createElement("template");
  template.innerHTML = markup;
  template.content.querySelectorAll(
    "script, style, link, meta, base, title, iframe, object, embed, [data-catalog-chrome], [data-preview-chrome]",
  ).forEach((element) => element.remove());
  template.content.querySelectorAll("*").forEach((element) => {
    [...element.attributes].forEach((attribute) => {
      if (/^on/i.test(attribute.name)) element.removeAttribute(attribute.name);
      if (/^(?:href|src|xlink:href)$/i.test(attribute.name)
        && /^\s*javascript:/i.test(attribute.value)) {
        element.removeAttribute(attribute.name);
      }
    });
  });
  return template.content;
};

const restoreAttribute = (element, name, previousValue) => {
  if (!element) return;
  if (previousValue === null) element.removeAttribute(name);
  else element.setAttribute(name, previousValue);
};

const readViewport = (ownerWindow) => ({
  width: Number.isFinite(ownerWindow?.innerWidth) ? ownerWindow.innerWidth : 0,
  height: Number.isFinite(ownerWindow?.innerHeight) ? ownerWindow.innerHeight : 0,
});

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
    throw new TypeError("Lightbox live-preview adapter requires a document root");
  }

  const ownerWindow = ownerDocument.defaultView || globalThis;
  const html = ownerDocument.documentElement;
  const previousRootState = mountRoot.getAttribute("data-lightbox-live-preview");
  const previousRootRevision = mountRoot.getAttribute("data-lightbox-applied-revision");
  const previousRootTheme = mountRoot.getAttribute("data-lightbox-theme");
  const previousHtmlMode = html?.getAttribute("data-lightbox-linked-mode") ?? null;
  const previousHtmlTheme = html?.getAttribute("data-theme") ?? null;
  const previousTitle = ownerDocument.title;
  const fixture = ownerDocument.createElement("main");
  fixture.className = "lightbox-live-preview";
  fixture.setAttribute("data-lightbox-live-preview-root", "true");
  const stylesheet = ownerDocument.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL(
    "../../../src/patterns/lightbox/lightbox-example.css",
    import.meta.url,
  ).href;
  stylesheet.dataset.lightboxLivePreviewStyle = "true";
  ownerDocument.head?.append(stylesheet);
  mountRoot.append(fixture);
  mountRoot.setAttribute("data-lightbox-live-preview", "true");

  let mounted = null;
  let latestRevision = -1;
  let latestSnapshot = null;
  let latestViewport = readViewport(ownerWindow);
  let disposed = false;

  const applySnapshot = (incomingSnapshot) => {
    if (disposed) {
      return snapshotResult(incomingSnapshot, latestViewport, false, "disposed");
    }
    const snapshot = normalizeLightboxPreviewSnapshot(incomingSnapshot);
    if (snapshot.revision <= latestRevision) {
      return snapshotResult(snapshot, latestViewport, false, "stale");
    }

    const fragment = parseMarkup(ownerDocument, snapshot.markup);
    const gallery = fragment.querySelector("[data-lightbox-gallery]");
    if (!gallery || !gallery.querySelector("[data-lightbox-root]") || !gallery.querySelector("n-dialog")) {
      return snapshotResult(snapshot, latestViewport, false, "missing-lightbox");
    }

    mounted?.controller?.destroy();
    mounted?.dialog?.remove();
    // An adopting host reads the kind from the gallery, not from options.
    gallery.dataset.lightboxPaginationKind = snapshot.values.paginationKind;
    fixture.replaceChildren(fragment);
    // The frame registers every element first, so an adopting n-lightbox mounts
    // its gallery from the element bundle, a separate module copy; mounting it
    // here as well binds every trigger and key twice. Its Dialog is still
    // inside the gallery until it portals, so keep it for removal.
    mounted = gallery.closest("n-lightbox")
      ? { controller: null, dialog: gallery.querySelector("n-dialog") }
      : mountLightboxExampleGallery(gallery, {
        paginationKind: snapshot.values.paginationKind,
      });
    latestRevision = snapshot.revision;
    latestSnapshot = snapshot;
    latestViewport = readViewport(ownerWindow);
    html?.setAttribute("data-lightbox-linked-mode", "true");
    html?.setAttribute("data-theme", snapshot.theme);
    mountRoot.setAttribute("data-lightbox-applied-revision", String(snapshot.revision));
    mountRoot.setAttribute("data-lightbox-theme", snapshot.theme);
    fixture.setAttribute("data-lightbox-live-preview-revision", String(snapshot.revision));
    if (options.title) ownerDocument.title = options.title;

    try {
      options.onApplied?.({
        revision: snapshot.revision,
        values: snapshot.values,
        theme: snapshot.theme,
        viewport: { ...latestViewport },
      });
    } catch {
      // Status observers must not interrupt the linked preview.
    }
    return snapshotResult(snapshot, latestViewport, true);
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    mounted?.controller?.destroy();
    mounted?.dialog?.remove();
    mounted = null;
    fixture.remove();
    stylesheet.remove();
    restoreAttribute(mountRoot, "data-lightbox-live-preview", previousRootState);
    restoreAttribute(mountRoot, "data-lightbox-applied-revision", previousRootRevision);
    restoreAttribute(mountRoot, "data-lightbox-theme", previousRootTheme);
    restoreAttribute(html, "data-lightbox-linked-mode", previousHtmlMode);
    restoreAttribute(html, "data-theme", previousHtmlTheme);
    ownerDocument.title = previousTitle;
    latestSnapshot = null;
  };

  return {
    applySnapshot,
    dispose,
    fallbackSnapshot: normalizeLightboxPreviewSnapshot(),
    get revision() { return latestRevision < 0 ? 0 : latestRevision; },
    get snapshot() { return latestSnapshot; },
  };
}

export default { createLivePreviewAdapter };
