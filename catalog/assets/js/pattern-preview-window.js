/**
 * Transport for a catalog-owned pattern state and a same-origin live preview.
 * The transport deliberately never reaches into the preview window's DOM.
 */

export const PATTERN_PREVIEW_PROTOCOL_VERSION = 1;

const DEFAULT_POLL_INTERVAL = 500;
const MESSAGE_TYPES = new Set([
  'READY',
  'STATE_SNAPSHOT',
  'STATE_UPDATE',
  'APPLIED',
  'VIEWPORT_SIZE',
  'CONNECTION_STATUS',
]);

const randomId = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto?.getRandomValues?.(new Uint8Array(16));
  if (bytes) return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

const isRevision = (value) => Number.isSafeInteger(value) && value >= 0;

const makeChannelName = (patternId, sessionId) =>
  `nanaos-pattern-preview:${encodeURIComponent(patternId)}:${sessionId}`;

const makeStatus = (status, detail = {}) => ({
  status,
  ...detail,
});

const validEnvelope = (message, { patternId, sessionId, requireRevision = false } = {}) => {
  if (!message || typeof message !== 'object') return false;
  if (message.protocolVersion !== PATTERN_PREVIEW_PROTOCOL_VERSION) return false;
  if (message.patternId !== patternId || message.sessionId !== sessionId) return false;
  if (!MESSAGE_TYPES.has(message.type)) return false;
  if (requireRevision && !isRevision(message.revision)) return false;
  return true;
};

const messageTargetOrigin = () => {
  const origin = globalThis.location?.origin;
  return origin && origin !== 'null' ? origin : '*';
};

const isSameOriginMessage = (event) => {
  const origin = globalThis.location?.origin;
  return Boolean(origin && origin !== 'null' && event?.origin === origin);
};

const canUseWindowMessageHost = () =>
  typeof globalThis.addEventListener === 'function'
  && typeof globalThis.window?.open === 'function';

const canUseWindowMessageClient = () =>
  typeof globalThis.addEventListener === 'function'
  && typeof globalThis.window?.opener?.postMessage === 'function';

const appendConnectionParams = (previewUrl, params) => {
  try {
    const url = new URL(previewUrl, globalThis.location?.href);
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    return url.href;
  } catch {
    const separator = previewUrl.includes('?') ? '&' : '?';
    return `${previewUrl}${separator}${new URLSearchParams(params).toString()}`;
  }
};

const emit = (onStatus, status) => {
  if (typeof onStatus !== 'function') return;
  try {
    onStatus(status);
  } catch {
    // Status reporting must not break the transport.
  }
};

export function createPatternPreviewWindowHost(options = {}) {
  const {
    patternId,
    adapterId = patternId,
    previewUrl,
    windowName: requestedWindowName,
    onStatus,
    pollInterval = DEFAULT_POLL_INTERVAL,
    sessionId: requestedSessionId,
    // A host normally opens a named top-level window. The live page passes an
    // opener that navigates its own embedded frame instead; the channel,
    // revision, and status contract stay identical.
    openWindow: requestedOpenWindow,
    // A frame host keeps focus where the page put it; a window host focuses
    // the preview it opens or re-targets.
    autoFocus = true,
  } = options;
  const openWindow = typeof requestedOpenWindow === 'function'
    ? requestedOpenWindow
    : (url, name) => globalThis.window?.open(url, name);

  const sessionId = typeof requestedSessionId === 'string' && requestedSessionId
    ? requestedSessionId.slice(0, 128)
    : randomId();
  const windowName = requestedWindowName
    || `nanaOS-${patternId || 'pattern'}-live-preview-${sessionId}`;
  const channelName = makeChannelName(String(patternId || ''), sessionId);
  let channel = null;
  let windowMessageEnabled = false;
  let previewWindow = null;
  let latestState = null;
  let connected = false;
  let pollTimer = null;
  let disposed = false;

  const report = (status, detail) => emit(onStatus, makeStatus(status, {
    patternId,
    sessionId,
    ...detail,
  }));

  const envelope = (type, state) => ({
    protocolVersion: PATTERN_PREVIEW_PROTOCOL_VERSION,
    patternId,
    sessionId,
    type,
    ...(state && isRevision(state.revision) ? { revision: state.revision } : {}),
    ...(state ? { state } : {}),
  });

  const send = (message) => {
    if (disposed) return false;
    try {
      if (channel) {
        channel.postMessage(message);
        return true;
      }
      if (windowMessageEnabled && previewWindow?.postMessage) {
        previewWindow.postMessage(message, messageTargetOrigin());
        return true;
      }
      return false;
    } catch (error) {
      report('error', { reason: 'send-failed', error });
      return false;
    }
  };

  const handleMessage = (event) => {
    const message = event.data;
    if (!validEnvelope(message, { patternId, sessionId })) return;
    if (message.type === 'READY') {
      if (!isRevision(message.revision)) return;
      connected = true;
      report('connected', { revision: latestState?.revision ?? 0 });
      if (latestState) send(envelope('STATE_SNAPSHOT', latestState));
      else send({ ...envelope('STATE_SNAPSHOT'), revision: 0, state: null });
      return;
    }
    if (message.type === 'APPLIED' || message.type === 'VIEWPORT_SIZE' || message.type === 'CONNECTION_STATUS') {
      if (!isRevision(message.revision)) return;
      if (message.type === 'APPLIED') {
        connected = true;
        report('applied', { revision: message.revision });
      } else if (message.type === 'VIEWPORT_SIZE') {
        if (!Number.isFinite(message.width) || !Number.isFinite(message.height)) return;
        report('viewport-size', { width: message.width, height: message.height });
      } else {
        if (message.status === 'disconnected') {
          connected = false;
          report('disconnected', {
            revision: message.revision,
            reason: 'preview-disconnected',
          });
        } else if (message.status === 'error') {
          report('error', {
            revision: message.revision,
            reason: 'preview-apply-failed',
          });
        } else if (typeof message.status === 'string') {
          report('preview-status', {
            revision: message.revision,
            state: message.status,
          });
        }
      }
    }
  };

  const handleWindowMessage = (event) => {
    if (!windowMessageEnabled || !previewWindow) return;
    if (!isSameOriginMessage(event) || event.source !== previewWindow) return;
    handleMessage(event);
  };

  if (!patternId || !previewUrl) {
    report('unsupported', {
      reason: 'transport-options-missing',
    });
  } else {
    if (typeof globalThis.BroadcastChannel === 'function') {
      try {
        channel = new BroadcastChannel(channelName);
        channel.addEventListener('message', handleMessage);
      } catch (error) {
        report('error', { reason: 'channel-create-failed', error });
      }
    }
    if (!channel && canUseWindowMessageHost()) {
      windowMessageEnabled = true;
      globalThis.addEventListener('message', handleWindowMessage);
    }
    if (!channel && !windowMessageEnabled) {
      report('unsupported', { reason: 'transport-unavailable' });
    }
  }

  const stopPolling = () => {
    if (pollTimer !== null) clearInterval(pollTimer);
    pollTimer = null;
  };

  const startPolling = () => {
    stopPolling();
    const interval = Number.isFinite(Number(pollInterval)) && Number(pollInterval) > 0
      ? Number(pollInterval)
      : DEFAULT_POLL_INTERVAL;
    pollTimer = setInterval(() => {
      if (!previewWindow) return;
      try {
        if (previewWindow.closed) {
          previewWindow = null;
          connected = false;
          report('disconnected', { reason: 'window-closed' });
          stopPolling();
        }
      } catch {
        report('disconnected', { reason: 'window-unavailable' });
        previewWindow = null;
        connected = false;
        stopPolling();
      }
    }, interval);
  };

  // `live` names the linked session; `mode` stays free for the catalog page's
  // own Playground mode parameter when the preview URL is a catalog page.
  const currentPreviewUrl = () => appendConnectionParams(previewUrl, {
    live: 'linked',
    channel: channelName,
    sessionId,
    patternId,
    adapter: adapterId || patternId,
  });

  // A browser may ignore WindowProxy.focus() when the opener is not the
  // active top-level window. Re-target the stable named window first. This
  // intentionally navigates the existing context to the current linked
  // document: state messages replay the latest snapshot, while the document
  // reload picks up fresh generated CSS after a source change.
  const focusWindow = (target) => {
    if (!autoFocus) return target;
    try {
      target?.focus?.();
    } catch {
      // Focusing is best effort and should not break the live-preview
      // transport when the browser declines to activate another window.
    }
    return target;
  };

  const focusExistingWindow = (targetUrl) => {
    let reacquiredWindow = null;
    try {
      reacquiredWindow = openWindow(targetUrl, windowName);
    } catch {
      // Keep the original WindowProxy as a fallback when re-targeting is not
      // available in the current host or browser.
    }
    if (reacquiredWindow && !reacquiredWindow.closed) {
      previewWindow = reacquiredWindow;
    }
    return focusWindow(previewWindow);
  };

  const openOrFocus = () => {
    if (disposed) return null;
    if (!channel && !windowMessageEnabled) {
      report('unsupported', { reason: 'transport-unavailable' });
      return null;
    }
    try {
      if (previewWindow && !previewWindow.closed) {
        const targetUrl = currentPreviewUrl();
        connected = false;
        focusExistingWindow(targetUrl);
        report('connecting');
        return previewWindow;
      }
      const targetUrl = currentPreviewUrl();
      previewWindow = openWindow(targetUrl, windowName);
      if (!previewWindow) {
        report('blocked', { reason: 'popup-blocked' });
        return null;
      }
      focusWindow(previewWindow);
      connected = false;
      startPolling();
      report('connecting');
      return previewWindow;
    } catch (error) {
      report('error', { reason: 'window-open-failed', error });
      return null;
    }
  };

  const publish = (state) => {
    if (disposed || !state || !isRevision(state.revision)) return false;
    latestState = state;
    return send(envelope(connected ? 'STATE_UPDATE' : 'STATE_SNAPSHOT', state));
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stopPolling();
    connected = false;
    if (channel) {
      channel.removeEventListener('message', handleMessage);
      channel.close();
      channel = null;
    }
    if (windowMessageEnabled) {
      globalThis.removeEventListener?.('message', handleWindowMessage);
      windowMessageEnabled = false;
    }
    previewWindow = null;
    latestState = null;
  };

  return {
    openOrFocus,
    publish,
    dispose,
    get connected() { return connected; },
    get previewWindow() { return previewWindow; },
    get latestState() { return latestState; },
    get revision() { return latestState?.revision ?? 0; },
    sessionId,
    channelName,
    windowName,
    adapterId,
  };
}

export function connectPatternPreviewWindow(options = {}) {
  const {
    channelName,
    sessionId,
    patternId,
    applyState,
    onStatus,
  } = options;
  let channel = null;
  let windowMessageEnabled = false;
  let latestRevision = -1;
  let applyQueue = Promise.resolve();
  let disposed = false;

  const report = (status, detail) => emit(onStatus, makeStatus(status, {
    patternId,
    sessionId,
    ...detail,
  }));

  const post = (type, detail = {}) => {
    if (disposed) return false;
    const message = {
      protocolVersion: PATTERN_PREVIEW_PROTOCOL_VERSION,
      patternId,
      sessionId,
      type,
      ...detail,
    };
    try {
      if (channel) {
        channel.postMessage(message);
        return true;
      }
      if (windowMessageEnabled && globalThis.window?.opener?.postMessage) {
        globalThis.window.opener.postMessage(message, messageTargetOrigin());
        return true;
      }
      return false;
    } catch (error) {
      report('error', { reason: 'send-failed', error });
      return false;
    }
  };

  const reportViewport = () => {
    const width = Number(globalThis.innerWidth);
    const height = Number(globalThis.innerHeight);
    if (!Number.isFinite(width) || !Number.isFinite(height)) return false;
    return post('VIEWPORT_SIZE', {
      revision: latestRevision < 0 ? 0 : latestRevision,
      width,
      height,
    });
  };

  const applyMessage = async (message) => {
    if (disposed) return;
    if (!validEnvelope(message, { patternId, sessionId, requireRevision: true })) return;
    if (message.type !== 'STATE_SNAPSHOT' && message.type !== 'STATE_UPDATE') return;
    if (message.revision <= latestRevision) return;
    latestRevision = message.revision;
    try {
      if (typeof applyState !== 'function') throw new TypeError('applyState must be a function');
      await applyState(message.state, message);
      if (disposed) return;
      post('APPLIED', { revision: message.revision });
      report('applied', { revision: message.revision });
    } catch (error) {
      report('error', { reason: 'apply-failed', revision: message.revision, error });
      post('CONNECTION_STATUS', { revision: message.revision, status: 'error' });
    }
  };

  const handleMessage = (event) => {
    if (!validEnvelope(event.data, { patternId, sessionId })) return;
    applyQueue = applyQueue.then(() => applyMessage(event.data));
  };

  const handleWindowMessage = (event) => {
    if (!windowMessageEnabled) return;
    if (!isSameOriginMessage(event) || event.source !== globalThis.window?.opener) return;
    handleMessage(event);
  };

  if (!channelName || !sessionId || !patternId) {
    report('unsupported', { reason: 'transport-options-missing' });
    return { dispose() {} };
  }

  if (typeof globalThis.BroadcastChannel === 'function') {
    try {
      channel = new BroadcastChannel(channelName);
      channel.addEventListener('message', handleMessage);
    } catch (error) {
      report('error', { reason: 'channel-create-failed', error });
    }
  }
  if (!channel && canUseWindowMessageClient()) {
    windowMessageEnabled = true;
    globalThis.addEventListener('message', handleWindowMessage);
  }
  if (!channel && !windowMessageEnabled) {
    report('unsupported', { reason: 'transport-unavailable' });
    return { dispose() {} };
  }

  try {
    globalThis.addEventListener?.('resize', reportViewport);
    post('READY', { revision: latestRevision < 0 ? 0 : latestRevision });
    reportViewport();
    report('connecting');
  } catch (error) {
    report('error', { reason: 'channel-create-failed', error });
  }

  const dispose = () => {
    if (disposed) return;
    post('CONNECTION_STATUS', {
      revision: latestRevision < 0 ? 0 : latestRevision,
      status: 'disconnected',
    });
    disposed = true;
    globalThis.removeEventListener?.('resize', reportViewport);
    if (channel) {
      channel.removeEventListener('message', handleMessage);
      channel.close();
      channel = null;
    }
    if (windowMessageEnabled) {
      globalThis.removeEventListener?.('message', handleWindowMessage);
      windowMessageEnabled = false;
    }
  };

  return { dispose };
}
