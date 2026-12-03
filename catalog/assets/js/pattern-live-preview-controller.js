import {
  createPatternPreviewWindowHost,
} from "./pattern-preview-window.js";
import {
  connectLivePreviewOwner,
  createLivePreviewFrameHostFactory,
  findLivePreviewOwner,
  isLivePreviewPage,
  LIVE_PREVIEW_STATUS_COPY,
  linkedPreviewDocumentUrl,
  livePreviewPageUrl,
  mountLivePreviewOwner,
  readLivePreviewRequest,
} from "./live-preview-page.js";

const CONNECTED_STATUSES = new Set([
  "connected",
  "applied",
  "viewport-size",
  "preview-status",
]);
const TERMINAL_STATUSES = new Set([
  "blocked",
  "disconnected",
  "unsupported",
  "error",
]);
const RAW_STATE_ADAPTERS = new Set(["header"]);

const isRevision = (value) => Number.isSafeInteger(value) && value >= 0;

const slugify = (value) => String(value || "")
  .trim()
  .replace(/[^a-zA-Z0-9_-]+/g, "-")
  .replace(/^-+|-+$/g, "")
  .slice(0, 80)
  .toLowerCase();

const titleize = (value) => String(value || "pattern")
  .replace(/[-_]+/g, " ")
  .replace(/\b\w/g, (character) => character.toUpperCase());

const safeStorage = (candidate) => {
  if (candidate === null) return null;
  try {
    const storage = candidate || globalThis.sessionStorage;
    if (!storage || typeof storage.getItem !== "function") return null;
    return storage;
  } catch {
    return null;
  }
};

const readStorage = (storage, key) => {
  if (!storage || !key) return "";
  try {
    return storage.getItem(key) || "";
  } catch {
    return "";
  }
};

const writeStorage = (storage, key, value) => {
  if (!storage || !key) return false;
  try {
    storage.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
};

const resolveElement = (value, ownerDocument) => {
  if (!value) return null;
  if (typeof value !== "string") return value;
  return ownerDocument?.querySelector?.(value) || null;
};

// A catalog page opens itself as the Live Preview page; that page's
// own frame then loads the linked preview document.
const defaultPreviewUrl = (ownerDocument, livePage) => (livePage
  ? linkedPreviewDocumentUrl()
  : livePreviewPageUrl(ownerDocument?.defaultView?.location || globalThis.location));

const emit = (callback, value) => {
  if (typeof callback !== "function") return;
  try {
    callback(value);
  } catch {
    // Observers must not interrupt preview transport or catalog rendering.
  }
};

const statusText = ({ title, status, width, height, reason, copy = {} }) => {
  if (typeof copy[status] === "function") {
    return copy[status]({ title, status, width, height, reason });
  }
  if (typeof copy[status] === "string") return copy[status];
  switch (status) {
    case "connecting":
      return `Opening ${title} live preview…`;
    case "connected":
    case "applied":
    case "viewport-size":
    case "preview-status":
      return Number.isFinite(width) && Number.isFinite(height)
        ? `Connected · ${Math.round(width)} × ${Math.round(height)}`
        : `${title} live preview connected.`;
    case "blocked":
      return "Popup blocked. Allow popups for this catalog and try again.";
    case "disconnected":
      return `${title} live preview disconnected.`;
    case "unsupported":
      return "Live preview is not supported in this browser.";
    case "error":
      return reason === "send-failed"
        ? `${title} live preview lost its connection.`
        : `${title} live preview could not be opened.`;
    default:
      return "";
  }
};

/**
 * Owns the Catalog-side lifecycle for a synchronized detached preview.
 *
 * The controller is intentionally agnostic about pattern state. A pattern
 * supplies `publish(state)` calls, or `readState`/`stateFromStage` callbacks
 * when the shared catalog playground emits `catalog:playground-rendered`.
 *
 * On a catalog page the launcher opens the page itself as a Live Preview
 * page. On that page the owner the URL names renders the live layout, and
 * its host navigates an embedded frame to the generic
 * `catalog/preview/pattern-live-preview.html` shell, which loads the adapter.
 */
export function createPatternLivePreviewController(options = {}) {
  const ownerDocument = options.document
    || options.root?.ownerDocument
    || globalThis.document;
  const root = resolveElement(options.root, ownerDocument)
    || resolveElement(options.owner, ownerDocument);
  const configuredPatternId = options.patternId
    || root?.dataset?.patternLivePreviewPattern
    || root?.dataset?.patternLivePreview
    || root?.dataset?.patternId
    || root?.dataset?.component;
  const patternId = String(configuredPatternId || "").trim();
  const adapterId = String(
    options.adapter
      || options.livePreviewAdapter
      || root?.dataset?.patternLivePreview
      || patternId,
  ).trim();
  const patternSlug = slugify(patternId) || "pattern";
  const title = options.title
    || root?.dataset?.patternLivePreviewLabel
    || titleize(patternId);
  // On a Live Preview page, the owner the URL names renders the live layout
  // and hosts the linked document in its own frame instead of a window.
  const livePage = isLivePreviewPage(ownerDocument);
  const liveRequest = livePage ? readLivePreviewRequest(ownerDocument) : null;
  const liveOwner = livePage
    && root
    && !findLivePreviewOwner(ownerDocument)
    && (!liveRequest.patternId || liveRequest.patternId === patternId)
    ? mountLivePreviewOwner(root, { title, patternId, adapterId })
    : null;
  // Any other owner on a live page (Page Transition Behavior has two) stays
  // idle. The new window inherited the catalog page's session storage, so a
  // host here would join the catalog's own channel and race its snapshots.
  const idleOnLivePage = Boolean(livePage && !liveOwner);
  const statusCopy = options.statusCopy ?? (liveOwner ? LIVE_PREVIEW_STATUS_COPY : undefined);
  const launchButton = resolveElement(
    options.launchButton
      || options.openButton
      || root?.querySelector?.("[data-pattern-live-preview-open]"),
    ownerDocument,
  );
  const statusElement = resolveElement(
    options.statusElement
      || options.status
      || root?.querySelector?.("[data-pattern-live-preview-status]"),
    ownerDocument,
  );
  const storage = safeStorage(options.storage);
  // The live page's frame session is distinct from the catalog session that
  // opened it: session storage is copied into the new window, and the two
  // channels must never cross.
  const sessionStorageKey = options.sessionStorageKey
    || (liveOwner
      ? `nanaos-${patternSlug}-live-preview-frame-session`
      : `nanaos-${patternSlug}-live-preview-session`);
  const storedSessionId = readStorage(storage, sessionStorageKey);
  const requestedSessionId = typeof options.sessionId === "string" && options.sessionId
    ? options.sessionId
    : liveOwner && liveRequest.sessionId
      ? `${liveRequest.sessionId}:frame`
      : storedSessionId;
  const revisionStorageKey = options.revisionStorageKey
    || ((sessionId) => `nanaos-${patternSlug}-live-preview-revision:${sessionId}`);
  const hostFactory = options.hostFactory
    || (liveOwner ? createLivePreviewFrameHostFactory(liveOwner) : createPatternPreviewWindowHost);
  // A subject that is a whole document (a Template) names it on the owner:
  // the live page's frame loads that document, which links itself to the
  // session (catalog/preview/template-live-preview.js).
  const ownDocument = livePage ? root?.dataset?.patternLivePreviewDocument : "";
  const previewUrl = options.previewUrl
    || (ownDocument ? new URL(ownDocument, ownerDocument.baseURI).href : defaultPreviewUrl(ownerDocument, livePage));

  let host = null;
  let disposed = false;
  let currentStatus = "idle";
  let previewSize = null;
  let revision = 0;
  let latestState = null;
  let resolvedSessionId = requestedSessionId || "";
  let resolvedChannelName = "";
  const initialDisabled = Boolean(launchButton?.disabled);

  const resolveRevisionKey = (sessionId) => typeof revisionStorageKey === "function"
    ? revisionStorageKey(sessionId)
    : revisionStorageKey;

  const updateButton = () => {
    if (!launchButton) return;
    const label = "Live Preview";
    const accessibleName = "Live Preview";
    const labelElement = launchButton.querySelector?.(
      "[data-pattern-live-preview-label], .button__label",
    );
    if (labelElement) labelElement.replaceChildren(label);
    launchButton.setAttribute?.("aria-label", accessibleName);
    launchButton.querySelector?.("button")?.setAttribute?.("aria-label", accessibleName);
  };

  const applyStatus = (next = {}) => {
    const { status = "idle", width, height, reason } = next;
    currentStatus = status;
    if (Number.isFinite(width) && Number.isFinite(height)) {
      previewSize = { width: Math.round(width), height: Math.round(height) };
    }
    if (CONNECTED_STATUSES.has(status)) updateButton();
    if (TERMINAL_STATUSES.has(status)) updateButton();
    if (launchButton && status === "unsupported") {
      launchButton.disabled = true;
      launchButton.setAttribute?.("disabled", "");
    } else if (launchButton && status !== "unsupported") {
      launchButton.disabled = initialDisabled;
      if (!initialDisabled) launchButton.removeAttribute?.("disabled");
    }
    if (statusElement) {
      statusElement.dataset.livePreviewStatus = status;
      if (patternSlug) {
        const datasetKey = `${patternSlug.replace(/-([a-z])/g, (_, character) => character.toUpperCase())}LivePreviewStatus`;
        statusElement.dataset[datasetKey] = status;
      }
      const text = statusText({
        title,
        status,
        width: previewSize?.width,
        height: previewSize?.height,
        reason,
        copy: statusCopy,
      });
      // Copy that names a status explicitly owns its text, even when empty,
      // so a recovered connection clears an earlier failure message.
      if (text || (statusCopy && Object.hasOwn(statusCopy, status))) {
        statusElement.textContent = text;
      }
    }
    emit(options.onStatus, {
      ...next,
      status,
      patternId,
      sessionId: host?.sessionId || requestedSessionId || "",
      width: previewSize?.width,
      height: previewSize?.height,
    });
  };

  const storedRevision = () => {
    const key = resolveRevisionKey(host?.sessionId || requestedSessionId || "");
    const value = Number(readStorage(storage, key));
    return isRevision(value) ? value : 0;
  };

  const persistRevision = () => {
    const key = resolveRevisionKey(host?.sessionId || requestedSessionId || "");
    writeStorage(storage, key, revision);
  };

  const prepareState = (state, { preserveRevision = false } = {}) => {
    if (!state || typeof state !== "object") return null;
    const nextState = { ...state };
    if (preserveRevision && isRevision(nextState.revision)) {
      revision = Math.max(revision, nextState.revision);
      persistRevision();
    } else {
      const requestedRevision = isRevision(nextState.revision)
        ? nextState.revision
        : revision + 1;
      revision = Math.max(revision + 1, requestedRevision);
      nextState.revision = revision;
      persistRevision();
    }
    return nextState;
  };

  const publish = (state, publishOptions = {}) => {
    const prepared = prepareState(state, publishOptions);
    if (!prepared || !host) return false;
    latestState = prepared;
    return Boolean(host.publish(prepared));
  };

  const renderedMarkup = (detail, stage) => {
    if (typeof detail?.rendered === "string" && detail.rendered.trim()) {
      return detail.rendered;
    }
    if (typeof detail?.rendered?.html === "string" && detail.rendered.html.trim()) {
      return detail.rendered.html;
    }
    if (typeof stage?.innerHTML === "string" && stage.innerHTML.trim()) {
      return stage.innerHTML;
    }
    return "";
  };

  const standardSnapshot = (state, detail, stage) => {
    if (!state || typeof state !== "object") return null;
    const markup = typeof state.markup === "string" && state.markup.trim()
      ? state.markup
      : renderedMarkup(detail, stage);
    if (!markup) return null;
    const snapshot = typeof state.markup === "string" && state.markup.trim()
      ? { ...state }
      : {
          values: state,
          markup,
          theme: ownerDocument?.documentElement?.dataset?.theme === "dark" ? "dark" : "light",
        };
    if (adapterId !== "component") return snapshot;
    const playground = stage?.closest?.("[data-playground-id]");
    const playgroundId = playground?.dataset?.playgroundId || `${patternSlug}-playground`;
    return {
      ...snapshot,
      componentId: slugify(playground?.dataset?.component || playgroundId.replace(/-playground$/, "")),
      playgroundId,
      // Only explicitly marked recipe fixture styles cross the preview
      // boundary. Catalog chrome and synthetic viewport CSS stay local.
      previewCss: [...(ownerDocument?.querySelectorAll?.("style[data-component-preview-style]") || [])]
        .map((style) => style.textContent || "")
        .join("\n"),
    };
  };

  const resolveEventState = (event) => {
    const detail = event?.detail && typeof event.detail === "object"
      ? event.detail
      : {};
    const stage = detail.rendered?.nodeType
      ? detail.rendered
      : event?.target?.matches?.("[data-playground-stage]")
        ? event.target
        : root?.querySelector?.("[data-playground-stage]");
    const reader = options.readState || options.getState || options.readPlaygroundState;
    const readConfiguredState = () => {
      if (typeof reader !== "function") return null;
      try {
        const result = reader({
          event,
          detail,
          root,
          stage,
          rendered: detail.rendered,
        });
        return result?.state
          && typeof result.state === "object"
          && !result.markup
          ? result.state
          : result;
      } catch {
        return null;
      }
    };
    if (detail.livePreviewSnapshot && typeof detail.livePreviewSnapshot === "object") {
      return detail.livePreviewSnapshot;
    }
    // Header's controls are pattern-specific. When a caller supplies its
    // reader, let it reconstruct the canonical Header state before falling
    // back to the generic event detail.
    if (RAW_STATE_ADAPTERS.has(adapterId)) {
      const configuredState = readConfiguredState();
      if (configuredState) return configuredState;
    }
    if (RAW_STATE_ADAPTERS.has(adapterId)) return null;
    if (detail.renderState && typeof detail.renderState === "object") {
      return standardSnapshot(detail.renderState, detail, stage);
    }
    if (detail.state && typeof detail.state === "object") {
      return standardSnapshot(detail.state, detail, stage);
    }
    if (typeof reader === "function") {
      const state = readConfiguredState();
      return standardSnapshot(state, detail, stage);
    }
    if (typeof options.stateFromStage === "function") {
      const state = options.stateFromStage(stage, { event, detail, root });
      return standardSnapshot(state, detail, stage);
    }
    return null;
  };

  const componentSnapshots = new WeakMap();
  const componentStage = (event) => event?.target?.matches?.("[data-playground-stage], [data-component-live-preview-stage]")
    ? event.target
    : null;
  const visibleComponentStage = () => [...(root?.querySelectorAll?.(
    "[data-playground-stage], [data-component-live-preview-stage]",
  ) || [])].find((stage) => !stage.closest?.("[hidden]")) || null;
  const onRendered = (event) => {
    const state = resolveEventState(event);
    if (adapterId === "component") {
      const stage = componentStage(event);
      if (state && stage) componentSnapshots.set(stage, state);
      if (stage?.closest?.("[hidden]")) return;
    }
    if (state) publish(state);
  };
  const listenForRendered = options.listen !== false;
  let themeObserver = null;
  let componentObserver = null;

  const refreshComponentSnapshot = () => {
    if (adapterId !== "component" || disposed) return;
    const stage = visibleComponentStage();
    if (!stage) return;
    const cached = componentSnapshots.get(stage);
    const state = standardSnapshot(cached || {}, {}, stage);
    if (!state) return;
    if (stage.matches?.("[data-component-live-preview-stage]")) {
      const iconAxes = [...(root?.querySelectorAll?.("[data-icon-axis]:checked") || [])]
        .map((control) => [control.dataset.iconAxis, control.value]);
      state.values = {
        icon: stage.querySelector?.(".icon")?.textContent?.trim() || "",
        ...Object.fromEntries(iconAxes),
      };
    }
    state.theme = ownerDocument?.documentElement?.dataset?.theme === "dark" ? "dark" : "light";
    if (latestState
      && latestState.markup === state.markup
      && latestState.previewCss === state.previewCss
      && latestState.componentId === state.componentId
      && latestState.playgroundId === state.playgroundId
      && latestState.theme === state.theme) return;
    publish(state);
  };

  const syncLinkedTheme = () => {
    if (RAW_STATE_ADAPTERS.has(adapterId) || !latestState) return;
    const theme = ownerDocument?.documentElement?.dataset?.theme === "dark"
      ? "dark"
      : "light";
    if (latestState.theme === theme) return;
    publish({ ...latestState, theme });
  };

  if (idleOnLivePage) {
    // No host, no session storage, no revision: this owner's launcher is
    // hidden and its subject is not the one the live page shows.
  } else if (patternId) {
    try {
      host = hostFactory({
        patternId,
        adapterId,
        previewUrl,
        windowName: options.windowName,
        pollInterval: options.pollInterval,
        sessionId: requestedSessionId,
        onStatus: applyStatus,
      });
    } catch (error) {
      applyStatus({ status: "error", reason: "host-create-failed", error });
    }
  } else {
    applyStatus({ status: "unsupported", reason: "pattern-id-missing" });
  }

  if (host?.sessionId) {
    resolvedSessionId = host.sessionId;
    resolvedChannelName = host.channelName || "";
    writeStorage(storage, sessionStorageKey, host.sessionId);
    revision = storedRevision();
  }

  // The live page loads its frame once the Sidebar has placed it (a frame the
  // Sidebar moves would reload) and links back to the catalog page that opened
  // it, which mirrors values until the reader configures here.
  let liveLink = null;
  if (liveOwner && host) {
    const liveHost = host;
    void Promise.resolve(liveOwner.ready).then(() => {
      if (!disposed && host === liveHost) liveHost.openOrFocus();
    });
    liveLink = connectLivePreviewOwner(liveOwner, { request: liveRequest });
  } else if (liveOwner) {
    // No host, so no frame will ever load: the page appears without a stage.
    liveOwner.reportStageStatus({ status: "error" });
  }

  const openOrFocus = () => {
    refreshComponentSnapshot();
    return host?.openOrFocus?.() || null;
  };
  const onLaunch = () => openOrFocus();
  launchButton?.addEventListener?.("click", onLaunch);
  if (listenForRendered) {
    root?.addEventListener?.("catalog:playground-rendered", onRendered);
  }
  if (!RAW_STATE_ADAPTERS.has(adapterId)) {
    const MutationObserverClass = ownerDocument?.defaultView?.MutationObserver
      || globalThis.MutationObserver;
    const themeRoot = ownerDocument?.documentElement;
    if (typeof MutationObserverClass === "function" && themeRoot) {
      themeObserver = new MutationObserverClass(syncLinkedTheme);
      themeObserver.observe(themeRoot, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    }
  }
  if (adapterId === "component") {
    const MutationObserverClass = ownerDocument?.defaultView?.MutationObserver || globalThis.MutationObserver;
    if (typeof MutationObserverClass === "function" && root) {
      componentObserver = new MutationObserverClass((records) => {
        const selectedIconStage = root.querySelector?.("[data-component-live-preview-stage]");
        if (records.some((record) => record.attributeName === "hidden"
          || (selectedIconStage && (record.target === selectedIconStage || selectedIconStage.contains(record.target))))) {
          refreshComponentSnapshot();
        }
      });
      componentObserver.observe(root, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["hidden"],
      });
    }
  }

  const autoDispose = options.autoDispose !== false;
  const disposeWhenDetached = () => {
    if (root && !root.isConnected) dispose();
  };
  if (autoDispose) {
    ownerDocument?.addEventListener?.("catalog:page-ready", disposeWhenDetached);
    globalThis.addEventListener?.("pagehide", dispose, { once: true });
  }

  updateButton();
  if (currentStatus === "unsupported" && launchButton) {
    launchButton.disabled = true;
    launchButton.setAttribute?.("disabled", "");
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    launchButton?.removeEventListener?.("click", onLaunch);
    if (listenForRendered) {
      root?.removeEventListener?.("catalog:playground-rendered", onRendered);
    }
    themeObserver?.disconnect?.();
    themeObserver = null;
    componentObserver?.disconnect?.();
    componentObserver = null;
    liveLink?.dispose?.();
    liveLink = null;
    if (autoDispose) {
      ownerDocument?.removeEventListener?.("catalog:page-ready", disposeWhenDetached);
      globalThis.removeEventListener?.("pagehide", dispose);
    }
    host?.dispose?.();
    host = null;
    latestState = null;
  }

  return {
    openOrFocus,
    publish,
    prepareState,
    nextRevision: (requested) => {
      const next = isRevision(requested) ? Math.max(revision + 1, requested) : revision + 1;
      revision = next;
      persistRevision();
      return revision;
    },
    dispose,
    get host() { return host; },
    get connected() { return Boolean(host?.connected); },
    get sessionId() { return resolvedSessionId; },
    get channelName() { return resolvedChannelName; },
    get revision() { return revision; },
    get latestState() { return latestState; },
    get status() { return currentStatus; },
    get previewSize() { return previewSize; },
  };
}

const livePreviewControllers = new WeakMap();

/** Initialize every opt-in Pattern Playground within the current page root. */
export function initPatternLivePreviews(root = globalThis.document) {
  const candidates = [
    ...(root?.matches?.("[data-pattern-live-preview]") ? [root] : []),
    ...(root?.querySelectorAll?.("[data-pattern-live-preview]") || []),
  ];

  return candidates.map((playground) => {
    const existing = livePreviewControllers.get(playground);
    if (existing) return existing;
    const controller = createPatternLivePreviewController({ root: playground });
    livePreviewControllers.set(playground, controller);
    playground.dispatchEvent?.(new CustomEvent("catalog:pattern-live-preview-ready", {
      detail: { controller },
    }));
    return controller;
  });
}
