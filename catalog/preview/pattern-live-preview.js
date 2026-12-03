import {
  connectPatternPreviewWindow,
} from "../assets/js/pattern-preview-window.js";
import "../../packages/web-components/elements.js";
import { mountLivePreviewLayout } from "./live-preview-layout.js";

const query = new URLSearchParams(globalThis.location?.search || "");
const patternId = (query.get("patternId") || "").trim();
const adapterId = (query.get("adapter") || patternId).trim();
const channelName = query.get("channel") || "";
const sessionId = query.get("sessionId") || "";
const root = document.querySelector("[data-pattern-live-preview-root]");
const statusElement = document.querySelector("[data-live-preview-status]");
const shell = document.querySelector("[data-pattern-live-preview-shell]");

const allowedPatternId = (value) => /^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(value);
const titleize = (value) => String(value || "pattern")
  .replace(/[-_]+/g, " ")
  .replace(/\b\w/g, (character) => character.toUpperCase());

const statusMessage = (status) => {
  switch (status?.status) {
    case "blocked":
      return "Popup blocked. Allow popups for this catalog and try again.";
    case "unsupported":
      return "Live preview is not supported in this browser.";
    case "error":
      return "The live preview could not be connected.";
    default:
      return "";
  }
};

const reportStatus = (status = {}) => {
  const nextStatus = status.status || "unknown";
  if (shell) shell.dataset.livePreviewStatus = nextStatus;
  if (!statusElement) return;
  const text = statusMessage(status);
  statusElement.textContent = text;
  statusElement.hidden = !text;
};

const showError = (message, reason = "error") => {
  reportStatus({ status: reason });
  if (statusElement) {
    statusElement.textContent = message;
    statusElement.hidden = false;
  }
};

const FALLBACK_SNAPSHOT_DELAY = 750;

const init = async () => {
  if (!root) {
    showError("Live preview mount is unavailable.");
    return;
  }
  if (!allowedPatternId(patternId) || !allowedPatternId(adapterId)) {
    showError("Live preview pattern is unavailable.", "unsupported");
    return;
  }

  root.dataset.patternLivePreview = adapterId;
  root.dataset.patternLivePreviewPattern = patternId;
  document.title = `${titleize(patternId)} — Live Preview | nanaOS`;

  let adapterModule;
  try {
    adapterModule = await import(`./live-preview-adapters/${adapterId}.js`);
  } catch (error) {
    showError(`The ${titleize(patternId)} live preview is unavailable.`);
    globalThis.__NanaosPatternLivePreviewError = error;
    return;
  }

  const adapter = adapterModule.default || adapterModule;
  const createAdapter = adapterModule.createLivePreviewAdapter
    || adapter?.createLivePreviewAdapter
    || (typeof adapter === "function" ? adapter : null);
  if (typeof createAdapter !== "function") {
    showError(`The ${titleize(patternId)} live preview is unavailable.`);
    return;
  }

  let disposed = false;
  let disposeAdapter = () => {};
  const disposeLayout = mountLivePreviewLayout(root);
  let clearFallbackSnapshot = () => {};
  const connect = (options = {}) => {
    const onStatus = (status) => {
      reportStatus(status);
      options.onStatus?.(status);
    };
    return connectPatternPreviewWindow({
      ...options,
      channelName,
      sessionId,
      patternId,
      adapterId,
      onStatus,
    });
  };

  try {
    const adapterInstance = await createAdapter(root, {
      patternId,
      adapterId,
      channelName,
      sessionId,
      query,
      reportStatus,
      document,
      window: globalThis.window,
    });
    const applySnapshot = adapterInstance?.applySnapshot;
    if (typeof applySnapshot !== "function") {
      throw new TypeError("Live-preview adapter must expose applySnapshot(state)");
    }
    const fallbackSnapshot = adapterInstance?.fallbackSnapshot
      || adapter?.fallbackSnapshot;
    let fallbackApplied = false;
    let snapshotTimer = null;
    clearFallbackSnapshot = () => {
      if (snapshotTimer !== null) clearTimeout(snapshotTimer);
      snapshotTimer = null;
    };
    const applyIncomingSnapshot = async (incomingState, message) => {
      if (incomingState == null) {
        return { applied: false, reason: "empty" };
      }
      clearFallbackSnapshot();
      return applySnapshot(incomingState, message);
    };
    const transport = connect({
      applyState: applyIncomingSnapshot,
    });
    if (fallbackSnapshot) {
      snapshotTimer = setTimeout(() => {
        snapshotTimer = null;
        if (fallbackApplied || disposed) return;
        try {
          fallbackApplied = true;
          applySnapshot(fallbackSnapshot, { type: "FALLBACK_SNAPSHOT" });
          reportStatus({ status: "fallback", reason: "no-live-preview-connection" });
        } catch (error) {
          globalThis.__NanaosPatternLivePreviewError = error;
        }
      }, FALLBACK_SNAPSHOT_DELAY);
    }
    disposeAdapter = () => {
      clearFallbackSnapshot();
      transport?.dispose?.();
      adapterInstance?.dispose?.();
    };
  } catch (error) {
    showError(`The ${titleize(patternId)} live preview could not be mounted.`);
    globalThis.__NanaosPatternLivePreviewError = error;
  }

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    disposeLayout();
    clearFallbackSnapshot();
    disposeAdapter();
    globalThis.removeEventListener?.("pagehide", dispose);
  };
  globalThis.addEventListener?.("pagehide", dispose, { once: true });
  globalThis.__NanaosPatternLivePreview = {
    patternId,
    adapterId,
    channelName,
    sessionId,
    dispose,
  };
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
