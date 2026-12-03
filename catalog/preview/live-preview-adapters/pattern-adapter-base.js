/**
 * Shared foundation for Pattern Live Preview adapters.
 *
 * Provides standard document resolution, theme synchronization, markup
 * sanitization, revision tracking, viewport measurement, and lifecycle hooks.
 */

const THEMES = new Set(["light", "dark"]);
const DEFAULT_THEME = "light";

const isSafeRevision = (value) => Number.isSafeInteger(value) && value >= 0;

const readTheme = (value, fallback = DEFAULT_THEME) => {
  const candidate = String(value ?? "").toLowerCase();
  return THEMES.has(candidate) ? candidate : fallback;
};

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

export const sanitizePatternMarkup = (ownerDocument, markup) => {
  const template = ownerDocument.createElement("template");
  template.innerHTML = typeof markup === "string" ? markup : "";
  const fragment = template.content;

  fragment.querySelectorAll?.(
    "script, style, link, meta, base, title, iframe, object, embed",
  ).forEach((element) => element.remove());

  fragment.querySelectorAll?.("*").forEach((element) => {
    [...element.attributes].forEach((attribute) => {
      if (/^on/i.test(attribute.name)) element.removeAttribute(attribute.name);
      if (/^(?:href|src|xlink:href)$/i.test(attribute.name)
        && /^\s*javascript:/i.test(attribute.value)) {
        element.removeAttribute(attribute.name);
      }
    });
  });

  return fragment;
};

const defaultSnapshotResult = (snapshot, viewport, applied, reason = "") => ({
  applied,
  ...(reason ? { reason } : {}),
  revision: snapshot?.revision ?? 0,
  values: snapshot?.values && typeof snapshot.values === "object" ? snapshot.values : {},
  theme: snapshot?.theme ?? DEFAULT_THEME,
  viewport: { ...viewport },
});

export function createStandardPatternLivePreviewAdapter(root, config = {}) {
  const {
    patternId = "pattern",
    adapterId = patternId,
    title = patternId,
    defaultMarkup = "",
    mount = null,
    unmount = null,
    stageMaxWidth = "min(var(--container-1200), var(--container-full))",
    canvas = "surface",
    customStyle = "",
    ...options
  } = config;

  const ownerDocument = resolveDocument(root, options.document);
  const mountRoot = resolveRoot(root, ownerDocument);
  if (!ownerDocument || !mountRoot) {
    throw new TypeError(`${title} live preview adapter requires a document root`);
  }

  const ownerWindow = ownerDocument.defaultView || globalThis;
  const html = ownerDocument.documentElement;
  const previousHtmlTheme = html?.getAttribute?.("data-theme") ?? null;
  let latestViewport = readViewport(ownerWindow);
  let latestRevision = -1;
  let latestSnapshot = null;
  let disposed = false;
  let activeDisposer = null;

  const previewMount = ownerDocument.createElement("div");
  previewMount.className = `pattern-live-preview-mount pattern-live-preview-mount--${patternId}`;
  previewMount.dataset.patternLivePreviewRoot = adapterId;

  // The canvas stands where the Playground viewport stands: one automatic
  // Surface rung, so the subject's own rungs level exactly as they do on the
  // inline stage. A painted wrapper between the canvas and the
  // subject would sit outside the ladder and flip its order. `canvas: "demo"`
  // keeps the fixed dim2 demo canvas for a subject whose root is a registered
  // Surface boundary (Playground), like the Sidebar demo frame.
  const demoCanvas = canvas === "demo";
  const fixtureStyle = `
    .pattern-live-preview-mount--${patternId} {
      display: block;
      box-sizing: border-box;
      inline-size: var(--container-full);
      min-block-size: 100dvh;
    }
    .pattern-live-preview-mount--${patternId} .pattern-live-preview {
      display: grid;
      place-items: center;
      box-sizing: border-box;
      inline-size: var(--container-full);
      min-block-size: 100dvh;
      padding: var(--spacing-24);
      ${demoCanvas ? "background: var(--background-dim2);" : ""}
      color: var(--foreground-default);
    }
    .pattern-live-preview-mount--${patternId} .pattern-live-preview__stage {
      display: grid;
      justify-items: center;
      box-sizing: border-box;
      inline-size: ${stageMaxWidth};
    }
    .pattern-live-preview-mount--${patternId} .pattern-live-preview__content {
      inline-size: var(--container-full);
      min-inline-size: var(--dimension-0);
    }
    ${customStyle}
  `;

  const styleElement = ownerDocument.createElement("style");
  styleElement.dataset.patternLivePreviewStyle = adapterId;
  styleElement.textContent = fixtureStyle;

  const fixture = ownerDocument.createElement("main");
  fixture.className = "pattern-live-preview";
  fixture.dataset.patternLivePreview = adapterId;
  if (!demoCanvas) fixture.setAttribute("data-surface", "");

  const stage = ownerDocument.createElement("div");
  stage.className = "pattern-live-preview__stage";

  const content = ownerDocument.createElement("div");
  content.className = "pattern-live-preview__content";
  stage.append(content);
  fixture.append(stage);
  previewMount.append(styleElement, fixture);
  mountRoot.append(previewMount);

  const applySnapshot = (incomingSnapshot) => {
    if (disposed) {
      return defaultSnapshotResult(incomingSnapshot, latestViewport, false, "disposed");
    }

    if (!incomingSnapshot || typeof incomingSnapshot !== "object" || Array.isArray(incomingSnapshot)) {
      return defaultSnapshotResult(incomingSnapshot, latestViewport, false, "invalid-snapshot");
    }

    const revision = isSafeRevision(incomingSnapshot.revision) ? incomingSnapshot.revision : 0;
    if (revision > 0 && revision <= latestRevision) {
      return defaultSnapshotResult(incomingSnapshot, latestViewport, false, "stale");
    }

    const rawMarkup = typeof incomingSnapshot.markup === "string" && incomingSnapshot.markup.trim()
      ? incomingSnapshot.markup
      : (typeof defaultMarkup === "function" ? defaultMarkup(incomingSnapshot.values) : defaultMarkup);

    const theme = readTheme(incomingSnapshot.theme ?? incomingSnapshot.values?.theme);
    const fragment = sanitizePatternMarkup(ownerDocument, rawMarkup);

    if (typeof activeDisposer === "function") {
      try {
        activeDisposer();
      } catch {
        // Observers must not prevent rerender
      }
      activeDisposer = null;
    }
    if (typeof unmount === "function") {
      try {
        unmount(content);
      } catch {
        // Disposers must not throw
      }
    }

    content.replaceChildren(fragment);
    latestRevision = revision;
    latestSnapshot = {
      revision,
      values: incomingSnapshot.values ?? {},
      markup: rawMarkup,
      theme,
    };
    latestViewport = readViewport(ownerWindow);

    if (html) html.dataset.theme = theme;
    fixture.dataset.patternLivePreviewRevision = String(revision);
    fixture.dataset.patternLivePreviewTheme = theme;

    if (typeof mount === "function") {
      try {
        const result = mount(content, {
          snapshot: latestSnapshot,
          ownerDocument,
          ownerWindow,
        });
        if (typeof result === "function") {
          activeDisposer = result;
        }
      } catch (error) {
        globalThis.__NanaosPatternLivePreviewError = error;
      }
    }

    try {
      options.onApplied?.({
        revision,
        values: latestSnapshot.values,
        theme,
        viewport: { ...latestViewport },
      });
    } catch {
      // Reporting must not interrupt rendering
    }

    return defaultSnapshotResult(latestSnapshot, latestViewport, true);
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (typeof activeDisposer === "function") {
      try {
        activeDisposer();
      } catch {
        // noop
      }
      activeDisposer = null;
    }
    if (typeof unmount === "function") {
      try {
        unmount(content);
      } catch {
        // noop
      }
    }
    previewMount.remove();
    if (previousHtmlTheme === null) html?.removeAttribute?.("data-theme");
    else html?.setAttribute?.("data-theme", previousHtmlTheme);
    latestSnapshot = null;
  };

  const fallbackMarkup = typeof defaultMarkup === "function" ? defaultMarkup({}) : defaultMarkup;
  const fallbackSnapshot = fallbackMarkup
    ? {
        revision: 0,
        values: {},
        markup: fallbackMarkup,
        theme: DEFAULT_THEME,
      }
    : null;

  return {
    applySnapshot,
    dispose,
    fallbackSnapshot,
    get revision() { return latestRevision; },
    get snapshot() { return latestSnapshot; },
    get mountRoot() { return previewMount; },
    get content() { return content; },
    get viewport() { return { ...latestViewport }; },
  };
}
