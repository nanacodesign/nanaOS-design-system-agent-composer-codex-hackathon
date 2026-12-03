/**
 * Detached preview for recipe-backed Components without a specialized fixture.
 * The Catalog owns configuration and markup; public elements own interactions.
 */
import { sanitizePatternMarkup } from "./pattern-adapter-base.js";
import { answerComboboxQuery, comboboxDemoRecords } from "../../assets/js/combobox-demo-search.js";

export const COMPONENT_LIVE_PREVIEW_STATE_VERSION = 1;

const FIXTURE_STYLE = `
  .component-live-preview {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    inline-size: var(--container-full);
    min-inline-size: var(--dimension-0);
    min-block-size: 100dvh;
    padding: var(--spacing-24);
    color: var(--foreground-default);
  }
  .component-live-preview__stage {
    display: grid;
    place-items: center;
    inline-size: var(--container-full);
    min-inline-size: var(--dimension-0);
  }
  .component-live-preview__content {
    display: grid;
    place-items: center;
    gap: var(--spacing-24);
    inline-size: max-content;
    max-inline-size: var(--container-full);
    min-inline-size: var(--dimension-0);
  }
`;

const safeIdentifier = (value) => /^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(String(value ?? ""))
  ? String(value)
  : "";

export function normalizeComponentPreviewSnapshot(snapshot = {}) {
  const source = snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
    ? snapshot
    : {};
  const values = source.values && typeof source.values === "object" && !Array.isArray(source.values)
    ? { ...source.values }
    : {};
  return {
    version: COMPONENT_LIVE_PREVIEW_STATE_VERSION,
    revision: Number.isSafeInteger(source.revision) && source.revision >= 0 ? source.revision : 0,
    values,
    markup: typeof source.markup === "string" ? source.markup : "",
    previewCss: typeof source.previewCss === "string" ? source.previewCss : "",
    componentId: safeIdentifier(source.componentId),
    playgroundId: safeIdentifier(source.playgroundId),
    theme: String(source.theme ?? values.theme).toLowerCase() === "dark" ? "dark" : "light",
  };
}

const restoreAttribute = (element, name, value) => {
  if (!element) return;
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
};

const readViewport = (ownerWindow) => ({
  width: Number.isFinite(ownerWindow?.innerWidth) ? ownerWindow.innerWidth : 0,
  height: Number.isFinite(ownerWindow?.innerHeight) ? ownerWindow.innerHeight : 0,
});

export function createLivePreviewAdapter(root, options = {}) {
  const ownerDocument = options.document || root?.ownerDocument || globalThis.document;
  const mountRoot = root?.nodeType === 9 ? root.body : root || ownerDocument?.body;
  if (!ownerDocument || !mountRoot) {
    throw new TypeError("Component live-preview adapter requires a document root");
  }
  const ownerWindow = options.window || ownerDocument.defaultView || globalThis;
  const html = ownerDocument.documentElement;
  const body = ownerDocument.body;
  const previousTheme = html?.getAttribute("data-theme") ?? null;
  const previousPage = body?.getAttribute("data-page") ?? null;
  const listeners = [];
  const timers = new Set();
  let hosts = [];
  let latestSnapshot = null;
  let latestRevision = -1;
  let latestViewport = readViewport(ownerWindow);
  let disposed = false;

  const fixtureStyle = ownerDocument.createElement("style");
  fixtureStyle.dataset.componentLivePreviewStyle = "fixture";
  fixtureStyle.textContent = FIXTURE_STYLE;
  const previewStyle = ownerDocument.createElement("style");
  previewStyle.dataset.componentLivePreviewStyle = "recipe";
  const fixture = ownerDocument.createElement("main");
  fixture.className = "component-live-preview";
  fixture.dataset.componentLivePreview = options.patternId || "component";
  // The canvas is one automatic Surface rung, like the Playground viewport,
  // so a Card or Accordion levels against it as on the inline stage.
  fixture.setAttribute("data-surface", "");
  const stage = ownerDocument.createElement("div");
  stage.className = "component-live-preview__stage playground__stage";
  const content = ownerDocument.createElement("div");
  content.className = "component-live-preview__content playground__preview recipe-playground-preview";
  content.setAttribute("data-playground-stage", "");
  stage.append(content);
  fixture.append(stage);
  mountRoot.append(fixtureStyle, previewStyle, fixture);

  const on = (target, eventName, listener) => {
    target?.addEventListener?.(eventName, listener);
    listeners.push(() => target?.removeEventListener?.(eventName, listener));
  };
  const reportViewport = () => {
    latestViewport = readViewport(ownerWindow);
    fixture.dataset.componentLivePreviewViewportWidth = String(latestViewport.width);
    fixture.dataset.componentLivePreviewViewportHeight = String(latestViewport.height);
    try {
      options.onViewportChange?.({ ...latestViewport, revision: Math.max(0, latestRevision) });
    } catch {
      // Reporting must not interrupt the public component runtime.
    }
  };
  const owns = (element) => content.contains(element) || hosts.some((host) => host.contains(element));
  const releaseHosts = () => {
    timers.forEach((timer) => ownerWindow.clearTimeout(timer));
    timers.clear();
    // Dialog, Drawer, Toast and anchored overlays may leave the fixture when
    // their public runtime portals them. Keep references to their hosts so
    // removal still runs the component's disconnect/focus/scroll cleanup.
    hosts.slice().reverse().forEach((host) => {
      if (host.localName === "n-toast") {
        try {
          host.dismissToasts?.();
        } catch {
          // An interrupted first render must still disconnect its host.
        }
      }
      host.remove();
    });
    hosts = [];
  };
  const resolveTarget = (trigger) => {
    const id = trigger.getAttribute("data-live-preview-target");
    return hosts.find((host) => host.id === id) || null;
  };
  const readActionOptions = (trigger) => {
    try {
      const parsed = JSON.parse(trigger.getAttribute("data-live-preview-options") || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  };
  on(ownerDocument, "click", (event) => {
    const trigger = event.target?.closest?.("[data-live-preview-action]");
    if (!trigger || !owns(trigger)) return;
    const target = resolveTarget(trigger);
    if (!target) return;
    const action = trigger.getAttribute("data-live-preview-action");
    if ((action === "open" || action === "close") && ["n-dialog", "n-drawer"].includes(target.localName)) {
      target.open = action === "open";
    } else if (action === "toast" && target.localName === "n-toast") {
      target.show?.(readActionOptions(trigger));
    } else if (action === "toast-promise" && target.localName === "n-toast") {
      const delayAttribute = trigger.getAttribute("data-live-preview-delay");
      const requestedDelay = Number(delayAttribute);
      const delay = delayAttribute !== null && Number.isFinite(requestedDelay) && requestedDelay >= 0 ? requestedDelay : 1600;
      const promise = new Promise((resolve) => {
        const timer = ownerWindow.setTimeout(() => {
          timers.delete(timer);
          resolve();
        }, delay);
        timers.add(timer);
      });
      target.promiseToast?.(promise, readActionOptions(trigger));
    }
  });
  // Detached previews remove inline handlers. This fixture data restores the
  // consumer-owned labels through Slider's public event and valueText property.
  on(ownerDocument, "slider-change", (event) => {
    const slider = event.target?.closest?.("n-slider[data-live-preview-value-texts]");
    if (!slider || !owns(slider) || slider.range) return;
    let texts;
    try {
      texts = JSON.parse(slider.getAttribute("data-live-preview-value-texts"));
    } catch {
      return;
    }
    if (!Array.isArray(texts) || !texts.every((text) => typeof text === "string")) return;
    const rawValue = event.detail?.value ?? slider.value;
    if (typeof rawValue !== "number" && (typeof rawValue !== "string" || !rawValue.trim())) return;
    const value = Number(rawValue);
    if (!Number.isInteger(value) || value < 0 || value >= texts.length) return;
    slider.valueText = texts[value];
  });
  // A Combobox that names catalog records in data-live-preview-search plays
  // a server here, as the catalog page does: the consumer's search, which
  // detached markup cannot carry.
  on(ownerDocument, "combobox-query-change", (event) => {
    const combobox = event.target?.closest?.("n-combobox[data-live-preview-search]");
    const records = comboboxDemoRecords(combobox);
    if (combobox && records && owns(combobox)) answerComboboxQuery(combobox, event.detail?.query ?? "", records);
  });
  on(ownerWindow, "resize", reportViewport);
  reportViewport();

  const result = (snapshot, applied, reason = "") => ({
    applied,
    ...(reason ? { reason } : {}),
    revision: snapshot?.revision ?? 0,
    values: snapshot?.values ?? {},
    theme: snapshot?.theme ?? "light",
    viewport: { ...latestViewport },
  });
  const applySnapshot = (incoming) => {
    const snapshot = normalizeComponentPreviewSnapshot(incoming);
    if (disposed) return result(snapshot, false, "disposed");
    if (!snapshot.markup.trim()) return result(snapshot, false, "empty-markup");
    if (snapshot.revision <= latestRevision) return result(snapshot, false, "stale");
    const sameContent = latestSnapshot
      && snapshot.markup === latestSnapshot.markup
      && snapshot.previewCss === latestSnapshot.previewCss
      && snapshot.componentId === latestSnapshot.componentId
      && snapshot.playgroundId === latestSnapshot.playgroundId;
    if (!sameContent) {
      const fragment = sanitizePatternMarkup(ownerDocument, snapshot.markup);
      fragment.querySelectorAll?.("[data-catalog-chrome], [data-preview-chrome], [data-catalog-family]")
        .forEach((element) => element.remove());
      releaseHosts();
      hosts = [...fragment.querySelectorAll("*")].filter((element) => element.localName?.startsWith("n-"));
      content.replaceChildren(fragment);
      content.querySelectorAll("n-combobox[data-live-preview-search]").forEach((combobox) => {
        const records = comboboxDemoRecords(combobox);
        if (records) answerComboboxQuery(combobox, "", records);
      });
      previewStyle.textContent = snapshot.previewCss;
      fixture.setAttribute("data-playground-id", snapshot.playgroundId || `${options.patternId || "component"}-playground`);
      if (snapshot.componentId) body?.setAttribute("data-page", `components-${snapshot.componentId}`);
    }
    html?.setAttribute("data-theme", snapshot.theme);
    fixture.dataset.componentLivePreviewRevision = String(snapshot.revision);
    fixture.dataset.componentLivePreviewTheme = snapshot.theme;
    latestSnapshot = snapshot;
    latestRevision = snapshot.revision;
    reportViewport();
    try {
      options.onApplied?.({ ...snapshot, viewport: { ...latestViewport } });
    } catch {
      // Reporting must not interrupt rendering.
    }
    return result(snapshot, true);
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    listeners.splice(0).forEach((remove) => remove());
    releaseHosts();
    fixture.remove();
    fixtureStyle.remove();
    previewStyle.remove();
    restoreAttribute(html, "data-theme", previousTheme);
    restoreAttribute(body, "data-page", previousPage);
    latestSnapshot = null;
  };
  return {
    applySnapshot,
    dispose,
    get revision() { return latestRevision; },
    get snapshot() { return latestSnapshot; },
    get content() { return content; },
    get mountRoot() { return fixture; },
    get viewport() { return { ...latestViewport }; },
  };
}

export default { createLivePreviewAdapter };
