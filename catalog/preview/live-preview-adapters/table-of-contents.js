/** The Catalog owns the synchronized article and Table of Contents markup. */

import {
  TABLE_OF_CONTENTS_PLAYGROUND_SECTIONS,
  TABLE_OF_CONTENTS_PLAYGROUND_TITLE,
  renderTableOfContentsPlaygroundArticleMarkup,
} from "../../../src/catalog/pages/components/table-of-contents-playground.mjs";

export const TABLE_OF_CONTENTS_LIVE_PREVIEW_STATE_VERSION = 1;

const DEFAULT_THEME = "light";
const THEMES = new Set(["light", "dark"]);
const DEFAULT_ROWS = TABLE_OF_CONTENTS_PLAYGROUND_SECTIONS.map(({ id, kind, label }, index) => `<a class="table-of-contents__link${kind === "h2" ? "" : " table-of-contents__link-sub"} list__item${index === 0 ? " is-current" : ""}" href="#${id}"${index === 0 ? ' aria-current="location"' : ""}><span class="list__item-label">${label}</span></a>`).join("\n    ");
const DEFAULT_MARKUP = `<div class="toc-playground-layout">
  <article class="toc-playground-article" aria-labelledby="${TABLE_OF_CONTENTS_PLAYGROUND_TITLE.id}">
    ${renderTableOfContentsPlaygroundArticleMarkup()}
  </article>
  <n-table-of-contents label="Example sections" mode="rail" panel="all" position="content-right" slots="label">
    ${DEFAULT_ROWS}
  </n-table-of-contents>
</div>`;

const FIXTURE_STYLE = `
  html[data-toc-linked-mode="true"],
  html[data-toc-linked-mode="true"] body {
    min-block-size: 100dvh;
    margin: var(--spacing-0);
    padding: var(--spacing-0);
  }

  [data-toc-live-preview-root] {
    display: block;
    box-sizing: border-box;
    inline-size: var(--container-full);
    min-block-size: 100dvh;
    background: var(--background-dim2);
    color: var(--foreground-default);
  }

  .toc-live-preview {
    box-sizing: border-box;
    inline-size: min(var(--container-full), var(--container-1200));
    min-block-size: 100dvh;
    margin-inline: auto;
    padding: var(--spacing-40);
  }

  .toc-playground-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(var(--track-96), var(--track-240));
    align-items: start;
    gap: var(--spacing-32);
    inline-size: min(var(--container-full), var(--container-1200));
    margin-inline: auto;
  }

  .toc-playground-article {
    grid-column: 1 / -1;
    inline-size: min(var(--container-full), var(--container-720));
    min-inline-size: var(--dimension-0);
    max-inline-size: var(--container-720);
    justify-self: center;
  }

  .toc-playground-layout > n-table-of-contents {
    grid-column: 2;
    grid-row: 1;
    min-inline-size: var(--dimension-0);
  }
`;

const isSafeRevision = value => Number.isSafeInteger(value) && value >= 0;
const readTheme = value => THEMES.has(String(value ?? "").toLowerCase())
  ? String(value).toLowerCase()
  : DEFAULT_THEME;

export function normalizeTableOfContentsPreviewSnapshot(snapshot = {}) {
  const source = snapshot && typeof snapshot === "object" ? snapshot : {};
  return {
    version: TABLE_OF_CONTENTS_LIVE_PREVIEW_STATE_VERSION,
    revision: isSafeRevision(source.revision) ? source.revision : 0,
    values: source.values && typeof source.values === "object" ? { ...source.values } : {},
    markup: typeof source.markup === "string" && source.markup.trim()
      ? source.markup
      : DEFAULT_MARKUP,
    theme: readTheme(source.theme ?? source.values?.theme),
  };
}

const resolveDocument = (root, requestedDocument) =>
  requestedDocument || root?.ownerDocument || (typeof document !== "undefined" ? document : null);

const resolveRoot = (root, ownerDocument) => root?.nodeType === 9
  ? root.body
  : root || ownerDocument?.body || null;

const parseMarkup = (ownerDocument, markup) => {
  const template = ownerDocument.createElement("template");
  template.innerHTML = markup;
  template.content.querySelectorAll?.("script, style, link, meta, base, title, [data-catalog-chrome], [data-preview-chrome]")
    .forEach(element => element.remove());
  return template.content;
};

export function createLivePreviewAdapter(root, options = {}) {
  const ownerDocument = resolveDocument(root, options.document);
  const mountRoot = resolveRoot(root, ownerDocument);
  if (!ownerDocument || !mountRoot) {
    throw new TypeError("Table of Contents live-preview adapter requires a document root");
  }

  const html = ownerDocument.documentElement;
  const previousChildren = [...mountRoot.childNodes];
  const previousMode = html.getAttribute("data-toc-linked-mode");
  const previousTheme = html.getAttribute("data-theme");
  const previousRootState = mountRoot.getAttribute("data-toc-live-preview");
  const previousTitle = ownerDocument.title;
  let disposed = false;
  let latestRevision = -1;
  let latestSnapshot = null;

  const applySnapshot = incoming => {
    if (disposed) return { applied: false, reason: "disposed", revision: 0, values: {}, theme: DEFAULT_THEME };
    const snapshot = normalizeTableOfContentsPreviewSnapshot(incoming);
    if (snapshot.revision <= latestRevision) {
      return { applied: false, reason: "stale", revision: snapshot.revision, values: snapshot.values, theme: snapshot.theme };
    }

    const style = ownerDocument.createElement("style");
    style.dataset.tocLivePreviewStyle = "";
    style.textContent = FIXTURE_STYLE;
    const fixture = ownerDocument.createElement("div");
    fixture.className = "toc-live-preview recipe-playground-preview";
    fixture.dataset.tocLivePreviewRoot = "";
    fixture.dataset.tocLivePreviewRevision = String(snapshot.revision);
    const catalogMain = ownerDocument.createElement("div");
    catalogMain.className = "catalog-main";
    catalogMain.append(parseMarkup(ownerDocument, snapshot.markup));
    fixture.append(catalogMain);

    html.setAttribute("data-toc-linked-mode", "true");
    html.setAttribute("data-theme", snapshot.theme);
    mountRoot.setAttribute("data-toc-live-preview", "true");
    mountRoot.dataset.tocLivePreviewRoot = "true";
    if (options.title) ownerDocument.title = options.title;
    mountRoot.replaceChildren(style, fixture);
    latestRevision = snapshot.revision;
    latestSnapshot = snapshot;

    const result = { applied: true, revision: snapshot.revision, values: snapshot.values, theme: snapshot.theme };
    try { options.onApplied?.(result); } catch { /* Preview observers cannot block rendering. */ }
    return result;
  };

  return {
    applySnapshot,
    fallbackSnapshot: normalizeTableOfContentsPreviewSnapshot(),
    dispose() {
      if (disposed) return;
      disposed = true;
      mountRoot.replaceChildren(...previousChildren);
      if (previousMode === null) html.removeAttribute("data-toc-linked-mode");
      else html.setAttribute("data-toc-linked-mode", previousMode);
      if (previousTheme === null) html.removeAttribute("data-theme");
      else html.setAttribute("data-theme", previousTheme);
      if (previousRootState === null) mountRoot.removeAttribute("data-toc-live-preview");
      else mountRoot.setAttribute("data-toc-live-preview", previousRootState);
      delete mountRoot.dataset.tocLivePreviewRoot;
      ownerDocument.title = previousTitle;
      latestSnapshot = null;
    },
    get revision() { return latestRevision; },
    get snapshot() { return latestSnapshot; },
  };
}

export const patternId = "table-of-contents";
export default { patternId, createLivePreviewAdapter };
