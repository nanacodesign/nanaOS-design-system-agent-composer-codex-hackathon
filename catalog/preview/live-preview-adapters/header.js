import {
  mountHeaderPreview,
  normalizeHeaderPreviewState,
} from "../../../src/patterns/header/header.preview-runtime.js";

const LINKED_STYLE_ID = "nanaos-header-live-preview-style";
const LINKED_STYLE = `
html[data-header-linked-mode="true"] body {
  min-block-size: var(--container-full);
  margin: var(--spacing-0);
  padding: var(--spacing-0);
  display: block;
  background: var(--background-default);
}

[data-pattern-live-preview-root] {
  display: block;
  inline-size: var(--container-full);
  min-block-size: var(--container-full);
  padding: var(--spacing-0);
}

.header-linked-mount,
.header-linked-fixture {
  display: block;
  inline-size: var(--container-full);
  min-block-size: var(--container-full);
}

.header-linked-fixture {
  background: var(--background-default);
}

.header-linked-fixture__body {
  display: grid;
  gap: var(--spacing-24);
  padding: var(--spacing-24);
  background: var(--background-default);
}

.header-linked-fixture__section {
  display: grid;
  grid-template-rows: minmax(var(--dimension-0), 1fr);
  min-block-size: var(--container-720);
  padding-block: var(--spacing-40);
}

.header-linked-fixture__section[data-preview-surface="default"] {
  background: var(--background-default);
}

.header-linked-fixture__section[data-preview-surface="inverse"] {
  background: var(--background-inverse);
}

.header-linked-fixture__section[data-preview-surface="brand"] {
  background: var(--brand-color-primary);
}

.header-linked-grid {
  align-self: stretch;
  min-block-size: var(--container-480);
}

.header-linked-grid > .card-grid {
  block-size: var(--container-full);
  min-block-size: inherit;
}

.header-linked-card {
  display: block;
  min-block-size: var(--container-240);
  background: var(--background-dim4);
}

.header-linked-card > .card {
  block-size: var(--container-full);
  min-block-size: inherit;
  background: var(--background-dim4);
}

.header-linked-placeholder {
  display: block;
  grid-column: 1 / -1;
  inline-size: var(--container-full);
  block-size: var(--container-full);
}

.header-linked-card--wide {
  grid-column: 1 / -1;
}

.header-linked-fixture > .header {
  inline-size: var(--container-full);
}

.header--playground {
  display: grid;
  grid-template-columns: max-content minmax(var(--dimension-0), 1fr) max-content;
  align-items: center;
  gap: var(--spacing-16);
}

.header--playground::after {
  display: none;
}

.header--playground[data-center-layout="pinned"] > .header-playground__group[data-position="center"] {
  position: absolute;
  grid-column: 1 / -1;
  inset-inline-start: 50%;
  inset-block-start: 50%;
  translate: -50% -50%;
}

.header--playground[data-center-layout="fallback"] {
  grid-template-columns: max-content minmax(var(--dimension-0), 1fr) max-content;
}

.header--playground[data-center-layout="fallback"] > .header-playground__group[data-position="center"] {
  position: static;
  translate: none;
}

.header-playground__group {
  display: flex;
  align-items: center;
  gap: var(--spacing-8);
  min-inline-size: var(--dimension-0);
}

.header-playground__group[data-position="left"] {
  grid-column: 1;
  justify-content: flex-start;
}

.header-playground__group[data-position="center"] {
  grid-column: 2;
  justify-content: center;
}

.header-playground__group[data-position="right"] {
  grid-column: 3;
  justify-content: flex-end;
}

.header__actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-8);
  flex-wrap: nowrap;
}

.header--playground[data-header-overflow-menu] .header__actions > [data-mobile-placement="menu"] {
  display: none;
}

.header--playground[data-header-overflow-menu] .header__disclosure[data-header-mobile-menu] {
  display: flex;
  align-items: center;
}

.header-playground__group > .header__nav {
  margin-inline: var(--spacing-24);
  overflow-inline: auto;
}

.header--playground :is(.header__brand, .header__nav) {
  min-inline-size: var(--dimension-0);
  max-inline-size: var(--container-full);
}
`;

const readTheme = (ownerDocument, query) => {
  const requested = query?.get("theme");
  if (requested === "light" || requested === "dark") return requested;
  const current = ownerDocument?.documentElement?.dataset?.theme;
  if (current === "light" || current === "dark") return current;
  try {
    const saved = ownerDocument?.defaultView?.localStorage?.getItem("catalog-theme");
    if (saved === "dark") return "dark";
  } catch {
    // Storage can be unavailable in privacy-restricted contexts.
  }
  return "light";
};

const setTheme = (ownerDocument, theme) => {
  if (theme !== "light" && theme !== "dark") return;
  ownerDocument.documentElement.dataset.theme = theme;
  try {
    ownerDocument.defaultView?.localStorage?.setItem("catalog-theme", theme);
  } catch {
    // The live document still updates when storage is unavailable.
  }
};

const ensureLinkedStyle = (ownerDocument) => {
  const existing = ownerDocument.getElementById(LINKED_STYLE_ID);
  if (existing) return existing;
  const style = ownerDocument.createElement("style");
  style.id = LINKED_STYLE_ID;
  style.textContent = LINKED_STYLE;
  ownerDocument.head?.append(style);
  return style;
};

/**
 * Standard adapter API for the Header pattern. The generic linked shell owns
 * the BroadcastChannel connection; this object owns only the Header fixture,
 * state application, and runtime disposer.
 */
export function createLivePreviewAdapter(root, options = {}) {
  const ownerDocument = options.document || root?.ownerDocument || globalThis.document;
  if (!root || !ownerDocument) {
    throw new TypeError("Header live-preview adapter requires a document root");
  }

  const existingStyle = ownerDocument.getElementById(LINKED_STYLE_ID);
  const style = ensureLinkedStyle(ownerDocument);
  const ownsStyle = !existingStyle;
  const html = ownerDocument.documentElement;
  html.dataset.headerLinkedMode = "true";
  const mountRoot = ownerDocument.createElement("div");
  mountRoot.className = "header-linked-mount";
  mountRoot.dataset.headerLinkedMount = "true";
  root.replaceChildren(mountRoot);

  const initialTheme = readTheme(ownerDocument, options.query);
  setTheme(ownerDocument, initialTheme);
  const initial = normalizeHeaderPreviewState({ theme: initialTheme });
  let authoredTheme = initial.theme;
  let transientAudience = "agent";
  let latestRevision = -1;
  let latestSnapshot = initial;
  let disposed = false;
  let disposePreview = mountHeaderPreview(mountRoot, initial, {
    mode: "linked",
    audience: transientAudience,
  });

  const applySnapshot = (incomingState) => {
    if (disposed) return { applied: false, reason: "disposed" };
    if (!incomingState || typeof incomingState !== "object") {
      return { applied: false, reason: "empty" };
    }
    const nextState = normalizeHeaderPreviewState(incomingState);
    if (nextState.revision <= latestRevision) {
      return { applied: false, reason: "stale", revision: nextState.revision };
    }
    const audienceSelector = mountRoot.querySelector(
      "n-binary-selector[data-audience-selector]",
    );
    const currentAudience = audienceSelector?.value
      || audienceSelector?.getAttribute("value");
    if (currentAudience === "agent" || currentAudience === "human") {
      transientAudience = currentAudience;
    }
    const currentTheme = html.dataset.theme;
    let effectiveTheme = currentTheme === "dark" ? "dark" : "light";
    if (nextState.theme !== authoredTheme) {
      effectiveTheme = nextState.theme;
    }
    authoredTheme = nextState.theme;
    disposePreview?.();
    disposePreview = mountHeaderPreview(mountRoot, {
      ...nextState,
      theme: effectiveTheme,
    }, {
      mode: "linked",
      audience: transientAudience,
    });
    latestRevision = nextState.revision;
    latestSnapshot = { ...nextState, theme: effectiveTheme };
    mountRoot.dataset.headerAppliedRevision = String(nextState.revision ?? 0);
    setTheme(ownerDocument, effectiveTheme);
    try {
      options.onApplied?.({ revision: nextState.revision, theme: effectiveTheme });
    } catch {
      // Reporting must not turn an applied Header state into a transport error.
    }
    return {
      applied: true,
      revision: nextState.revision,
      theme: effectiveTheme,
    };
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    disposePreview?.();
    root.replaceChildren();
    delete html.dataset.headerLinkedMode;
    if (ownsStyle) style?.remove?.();
    latestSnapshot = null;
  };

  return {
    applySnapshot,
    dispose,
    get revision() { return latestRevision; },
    get snapshot() { return latestSnapshot; },
    get mountRoot() { return mountRoot; },
  };
}

export const patternId = "header";
export default { patternId, createLivePreviewAdapter };
