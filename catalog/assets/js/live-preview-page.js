/**
 * Live Preview page.
 *
 * A catalog page opened with `?live=` becomes its own Live Preview: the page
 * renders only the Playground owner, laid out like the Transitions Configure
 * lightbox. The page is an n-sidebar in its configuration composition
 *: the panel holds the Playground's Configuration, Prompt for AI,
 * and Code under the Sidebar's own header row, whose one trigger collapses the
 * panel to a toggle strip and stays in it; the inset hosts the linked preview
 * document in a frame. The page owns its configuration.
 * The catalog page that opened it mirrors its shared values into the live
 * Playground until the reader changes a control here, keeps the theme in
 * step, and keeps reporting connection status.
 *
 * Ownership: Catalog application shell. No `src/` import.
 */
import {
  connectPatternPreviewWindow,
  createPatternPreviewWindowHost,
} from './pattern-preview-window.js';

export const LIVE_PREVIEW_PARAM = 'live';
export const LIVE_PREVIEW_OWNER_ATTRIBUTE = 'data-catalog-live-preview-owner';
export const LIVE_PREVIEW_BODY_ATTRIBUTE = 'data-catalog-live-preview';
const PANEL_ID = 'catalog-live-preview-panel';
const PANEL_TRIGGER_LABEL = 'Toggle configuration';
const CONNECTION_PARAMS = ['live', 'channel', 'sessionId', 'patternId', 'adapter'];
const ANCESTOR_CLASS = 'catalog-live-preview-ancestor';
const HIDDEN_CLASS = 'catalog-live-preview-hidden';
const VISUALLY_HIDDEN_CLASS = 'sr-only';
// Only trusted (reader-originated) events on configuration count as local
// configuration. Page scripts and the mirror dispatch synthetic events, and
// the Sidebar's header regions, outputs, and navigation keys configure nothing.
const LOCAL_EVENTS = ['pointerdown', 'keydown', 'input', 'change'];
const NON_CONFIGURATION_SELECTOR = [
  '.pane__header-row',
  '.pane__description',
  '[role="group"][aria-label="Outputs"]',
  '[data-playground-prompt]',
  '[data-playground-code]',
].join(', ');
const NAVIGATION_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape', 'CapsLock']);

// The live page writes no text for connection chatter; failures keep the
// controller's default copy so the live region announces them.
export const LIVE_PREVIEW_STATUS_COPY = Object.freeze({
  connecting: '',
  connected: '',
  applied: '',
  'viewport-size': '',
  'preview-status': '',
  disconnected: '',
});
const HYDRATED_CONTROL_SELECTOR = [
  'n-radio',
  'n-radio-group',
  'n-checkbox',
  'n-select',
  'n-switch',
  'n-input',
  'n-textarea',
  'n-combobox',
  'n-binary-selector',
  'n-toggle-group',
].join(', ');
const CONTROL_READY_TIMEOUT = 4000;
// The stage reports its first applied snapshot, or a connection that cannot
// be made; either way the page may appear. A stage that never reports is
// given this long from the moment its frame starts loading.
const STAGE_DRAWN_STATUSES = new Set(['applied', 'blocked', 'disconnected', 'unsupported', 'error']);
const STAGE_DRAWN_TIMEOUT = 1000;

const mountedOwners = new WeakMap();
const pageHooks = {
  applyValues: null,
  readValues: null,
  setTheme: null,
  toggleTheme: null,
};

// The catalog's theme shortcut (Alt+Shift+T or Alt+Ctrl+T). The live page
// registers it through the shell; the frame forwards the same chord so the
// shortcut works while the stage has focus.
const isThemeShortcut = (event) => Boolean(event)
  && !event.defaultPrevented
  && !event.repeat
  && !event.metaKey
  && event.altKey
  && (event.shiftKey || event.ctrlKey)
  && event.code === 'KeyT';

// Events forwarded from the frame carry nodes from the frame's realm, where
// `instanceof Element` against this page's Element is always false.
const isElementNode = (node) => node?.nodeType === 1 && typeof node.matches === 'function';

const isEditableTarget = (event) => {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target];
  return path.some((node) => isElementNode(node) && (
    node.matches('input, textarea, select, [contenteditable="true"], [contenteditable="plaintext-only"]')
    || node.isContentEditable
  ));
};

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const slugify = (value) => String(value || '')
  .trim()
  .replace(/[^a-zA-Z0-9_-]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 80)
  .toLowerCase();

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const safeSearch = (ownerDocument) => {
  try {
    return new URLSearchParams(ownerDocument?.defaultView?.location?.search || '');
  } catch {
    return new URLSearchParams('');
  }
};

/**
 * Shell hooks the live page needs but must not import: the shared Playground
 * value applier and reader and the catalog theme setter live in shell.js.
 */
export function configureLivePreviewPage(hooks = {}) {
  if (typeof hooks.applyValues === 'function') pageHooks.applyValues = hooks.applyValues;
  if (typeof hooks.readValues === 'function') pageHooks.readValues = hooks.readValues;
  if (typeof hooks.setTheme === 'function') pageHooks.setTheme = hooks.setTheme;
  if (typeof hooks.toggleTheme === 'function') pageHooks.toggleTheme = hooks.toggleTheme;
}

export function isLivePreviewPage(ownerDocument = globalThis.document) {
  if (ownerDocument?.body?.hasAttribute?.(LIVE_PREVIEW_BODY_ATTRIBUTE)) return true;
  return safeSearch(ownerDocument).has(LIVE_PREVIEW_PARAM);
}

/** The session the catalog page handed over through the page URL. */
export function readLivePreviewRequest(ownerDocument = globalThis.document) {
  const query = safeSearch(ownerDocument);
  const patternId = (query.get('patternId') || '').trim();
  return {
    patternId,
    adapterId: (query.get('adapter') || patternId).trim(),
    channelName: query.get('channel') || '',
    sessionId: query.get('sessionId') || '',
  };
}

/** The linked preview document that renders the adapter fixture. */
export function linkedPreviewDocumentUrl() {
  try {
    return new URL('../../preview/pattern-live-preview.html', import.meta.url).href;
  } catch {
    return '../../preview/pattern-live-preview.html';
  }
}

/**
 * The URL a catalog page opens for its own Live Preview: the same page, with
 * any earlier session parameters removed. The transport appends the session.
 */
export function livePreviewPageUrl(location = globalThis.location) {
  const href = location?.href;
  if (!href || !/^https?:/.test(href)) return linkedPreviewDocumentUrl();
  try {
    const url = new URL(href);
    url.hash = '';
    CONNECTION_PARAMS.forEach((name) => url.searchParams.delete(name));
    return url.href;
  } catch {
    return linkedPreviewDocumentUrl();
  }
}

/** A catalog page URL for the "Open in catalog" action of a live page. */
function catalogPageUrl(ownerDocument) {
  try {
    const url = new URL(ownerDocument.defaultView.location.href);
    url.hash = 'playground';
    CONNECTION_PARAMS.forEach((name) => url.searchParams.delete(name));
    return url.href;
  } catch {
    return '#playground';
  }
}

function readSubtitle(ownerDocument) {
  const lede = ownerDocument.querySelector('.catalog-hero__lede')?.textContent?.trim();
  if (lede) return lede;
  return ownerDocument.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
}

function exposeOwner(root) {
  const ownerDocument = root.ownerDocument;
  let pathChild = root;
  let node = root.parentElement;
  while (node && node !== ownerDocument.body) {
    node.classList.add(ANCESTOR_CLASS);
    for (const child of node.children) {
      if (child === pathChild) continue;
      child.classList.add(HIDDEN_CLASS);
    }
    pathChild = node;
    node = node.parentElement;
  }
}

// The header is the configuration Pane's head: the subject name fills the
// heading region, "Open in catalog" and "Reset configuration" the
// heading-actions region right beside it, and the hero lede the description
// region; the Sidebar places its one trigger in the Pane's pane-trigger region
// and renders the mobile Drawer's inset trigger itself. A collapse dissolves
// everything but that trigger, which stays in the toggle strip.
const headerSlots = ({ subtitle }) => ['heading', 'heading-actions', subtitle ? 'description' : '', 'pane-trigger']
  .filter(Boolean)
  .join(' ');

function headerMarkup({ title, subtitle, catalogHref }) {
  const safeTitle = escapeHtml(title);
  return `<h1 slot="heading" tabindex="-1" data-live-preview-title data-catalog-focus-ring-hidden>${safeTitle}</h1>
<n-button slot="heading-actions" as="a" href="${escapeHtml(catalogHref)}" slots="icon-only" icon="open_in_new" surface="transparent" size="14" aria-label="Open ${safeTitle} in catalog (opens in new tab)" data-live-preview-catalog-link></n-button>
<n-button slot="heading-actions" slots="icon-only" icon="refresh" surface="transparent" size="14" aria-label="Reset configuration" data-live-preview-reset></n-button>${subtitle ? `
<p slot="description">${escapeHtml(subtitle)}</p>` : ''}`;
}

function viewportMarkup({ title }) {
  const safeTitle = escapeHtml(title);
  return `<iframe class="catalog-live-preview__frame" title="${safeTitle} live preview" data-pattern-live-preview-frame></iframe>
<p class="typography-body-14 catalog-live-preview__status" role="status" aria-live="polite" data-pattern-live-preview-status></p>`;
}

/**
 * Lay the Playground owner out as the live page: the panel takes everything
 * the owner section held after its heading and launcher (the Playground, a
 * family frame, or the Icon browser); the stage column takes the frame.
 */
export function mountLivePreviewOwner(root, options = {}) {
  if (!root?.ownerDocument) return null;
  const existing = mountedOwners.get(root);
  if (existing) return existing;
  const ownerDocument = root.ownerDocument;
  const title = String(options.title || root.dataset?.patternLivePreviewLabel || 'Live Preview').trim();
  const subtitle = options.subtitle ?? readSubtitle(ownerDocument);

  root.setAttribute(LIVE_PREVIEW_OWNER_ATTRIBUTE, '');
  exposeOwner(root);
  root.querySelectorAll('[data-pattern-live-preview-launcher]').forEach((launcher) => launcher.remove());
  // Launch-only catalog sections retain their initialized owner for handoff,
  // but expose its controls only in the full Live Preview page.
  root.querySelectorAll('[data-pattern-live-preview-workbench]').forEach((workbench) => {
    workbench.replaceWith(...workbench.childNodes);
  });

  // The public Sidebar owns the panel: its open state, the collapse to a
  // toggle strip, the 480px width, resizing, and the mobile Drawer with its
  // inset trigger. The configuration Pane inside owns the head and the body.
  const sidebar = ownerDocument.createElement('n-sidebar');
  sidebar.className = 'catalog-live-preview__sidebar';
  sidebar.setAttribute('data-live-preview-sidebar', '');
  sidebar.setAttribute('label', 'Configuration');
  sidebar.setAttribute('collapsible', 'offcanvas');
  sidebar.setAttribute('trigger-label', PANEL_TRIGGER_LABEL);
  sidebar.setAttribute('resize-label', 'Resize configuration');
  sidebar.setAttribute('open', '');
  const pane = ownerDocument.createElement('n-pane');
  pane.setAttribute('kind', 'configuration');
  pane.setAttribute('slots', headerSlots({ subtitle }));
  pane.innerHTML = headerMarkup({ title, subtitle, catalogHref: catalogPageUrl(ownerDocument) });
  sidebar.append(pane);

  const panel = ownerDocument.createElement('div');
  panel.className = 'catalog-live-preview__panel';
  panel.id = PANEL_ID;
  // The section heading stays in the outline (h1 → h2 → h3 for the
  // Playground's groups and outputs) but is not drawn: the title row names it.
  for (const child of [...root.children]) {
    if (child.matches('h2')) child.classList.add(VISUALLY_HIDDEN_CLASS);
    panel.append(child);
  }

  const viewport = ownerDocument.createElement('section');
  viewport.className = 'catalog-live-preview__viewport';
  viewport.setAttribute('slot', 'inset');
  viewport.setAttribute('aria-label', 'Preview');
  viewport.innerHTML = viewportMarkup({ title });
  pane.append(panel);
  sidebar.append(viewport);
  root.append(sidebar);

  const frame = viewport.querySelector('[data-pattern-live-preview-frame]');
  const statusElement = viewport.querySelector('[data-pattern-live-preview-status]');

  // The theme shortcut keeps working while the stage has focus: the frame's
  // chord toggles the live page, whose theme the stage then follows.
  const forwardThemeShortcut = (event) => {
    if (!isThemeShortcut(event) || isEditableTarget(event)) return;
    event.preventDefault();
    pageHooks.toggleTheme?.();
  };
  // A collapse leaves a toggle strip that shows the inset's surface, as in any
  // Sidebar. Here the stage beside it is another document whose canvas the
  // adapter chooses (Sidebar paints dim2), so the inset takes that canvas and
  // lane and stage read as one surface. Theme and adapter changes re-sync it.
  let stageObserver = null;
  const isTransparent = (color) => !color || color === 'transparent' || /^rgba\(.*,\s*0\)$/.test(color);
  const syncStageSurface = () => {
    let color = '';
    try {
      const stageDocument = frame.contentDocument;
      const view = stageDocument?.defaultView;
      if (stageDocument?.body && view) {
        const bodyColor = view.getComputedStyle(stageDocument.body).backgroundColor;
        color = isTransparent(bodyColor) ? view.getComputedStyle(stageDocument.documentElement).backgroundColor : bodyColor;
      }
    } catch {
      // A cross-origin frame keeps the default stage surface.
    }
    if (color && !isTransparent(color)) sidebar.style.setProperty('--catalog-live-preview-stage-surface', color);
    else sidebar.style.removeProperty('--catalog-live-preview-stage-surface');
  };
  // Theme changes cross-fade the canvas; read it once the fade has settled.
  const syncStageSurfaceSettled = () => {
    syncStageSurface();
    try {
      const stageDocument = frame.contentDocument;
      const animations = [stageDocument?.documentElement, stageDocument?.body]
        .flatMap((node) => node?.getAnimations?.() ?? []);
      if (animations.length) void Promise.allSettled(animations.map((animation) => animation.finished)).then(syncStageSurface);
    } catch {
      // Nothing to wait for.
    }
  };
  frame.addEventListener('load', () => {
    try {
      frame.contentWindow?.addEventListener('keydown', forwardThemeShortcut);
    } catch {
      // A cross-origin or detached frame simply keeps its own keyboard.
    }
    stageObserver?.disconnect();
    stageObserver = null;
    try {
      const stageDocument = frame.contentDocument;
      const StageObserver = stageDocument?.defaultView?.MutationObserver;
      if (stageDocument?.body && StageObserver) {
        stageObserver = new StageObserver(syncStageSurfaceSettled);
        const watched = { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] };
        stageObserver.observe(stageDocument.documentElement, watched);
        stageObserver.observe(stageDocument.body, watched);
      }
    } catch {
      // A cross-origin frame keeps the default stage surface.
    }
    syncStageSurfaceSettled();
  });
  const titleElement = () => sidebar.querySelector('[data-live-preview-title]');
  const MutationObserverClass = ownerDocument.defaultView?.MutationObserver;
  // The rendered shell is a real child of the host, but the slot polyfill
  // reports only slotted nodes through `children`, so query it directly.
  const findShell = () => sidebar.querySelector(':scope > .sidebar-shell');
  const whenShellRendered = (callback) => {
    const shell = findShell();
    if (shell) {
      callback(shell);
      return;
    }
    if (!MutationObserverClass) return;
    const observer = new MutationObserverClass(() => {
      const rendered = findShell();
      if (!rendered) return;
      observer.disconnect();
      callback(rendered);
    });
    observer.observe(sidebar, { childList: true });
  };
  // The Sidebar moves its slotted children into place on first render, and a
  // frame moved after it starts loading reloads (and drops the state it was
  // sent). `ready` settles once the frame sits in the inset for good. The
  // Sidebar may be defined after this mount, so wait for its render, bounded
  // for a host that never renders it.
  let resolveReady = () => {};
  const ready = new Promise((resolve) => { resolveReady = resolve; });
  if (!MutationObserverClass) resolveReady();
  ownerDocument.defaultView?.setTimeout?.(resolveReady, CONTROL_READY_TIMEOUT);

  whenShellRendered(() => {
    resolveReady();
    // Rendering moves the slotted header; keep the reader on the title.
    if (!sidebar.contains(ownerDocument.activeElement)) titleElement()?.focus?.({ preventScroll: true });
  });

  // `drawn` settles once the stage has drawn its first snapshot, so the shell
  // shows the page whole: the panel and its subject in one paint.
  let resolveDrawn = () => {};
  const drawn = new Promise((resolve) => { resolveDrawn = resolve; });
  void ready.then(() => {
    const view = ownerDocument.defaultView;
    if (view?.setTimeout) view.setTimeout(resolveDrawn, STAGE_DRAWN_TIMEOUT);
    else resolveDrawn();
  });
  const reportStageStatus = (status) => {
    if (STAGE_DRAWN_STATUSES.has(status?.status)) resolveDrawn();
  };

  // The catalog link leaves this window alone: the live page is the reader's
  // workspace, so the reference page opens beside it.
  root.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('[data-live-preview-catalog-link]') : null;
    if (!link || !root.contains(link)) return;
    const anchor = link.querySelector('a');
    if (anchor) {
      anchor.target = '_blank';
      anchor.rel = 'noopener';
    }
  }, true);

  // The launcher re-targets this named window to its own linked URL to bring
  // it forward and pick up fresh CSS (pattern-preview-window.js). That reload
  // stays in the same workspace rather than changing reading destination, so
  // it skips the catalog's cross-document fade-through. Left alone, Chromium
  // skips the incoming transition itself and rejects a promise the new
  // document cannot reach ("Transition was skipped").
  ownerDocument.defaultView?.addEventListener?.('pageswap', (event) => {
    event.viewTransition?.skipTransition();
  });

  ownerDocument.title = `${title} — Live Preview | nanaOS`;
  titleElement()?.focus?.({ preventScroll: true });

  const live = {
    root,
    sidebar,
    ready,
    drawn,
    reportStageStatus,
    panel,
    viewport,
    frame,
    statusElement,
    title,
    resolvePlayground: () => [...root.querySelectorAll('[data-playground]')]
      .find((playground) => !playground.closest('[hidden]'))
      || root.querySelector('[data-playground]')
      || root,
  };
  mountedOwners.set(root, live);
  return live;
}

export function findLivePreviewOwner(ownerDocument = globalThis.document) {
  const root = ownerDocument?.querySelector?.(`[${LIVE_PREVIEW_OWNER_ATTRIBUTE}]`);
  return root ? mountedOwners.get(root) || null : null;
}

/**
 * The live page's own transport host: identical channel, revision, and status
 * behavior, except that "opening the window" navigates the embedded frame.
 */
export function createLivePreviewFrameHostFactory(live) {
  return (options = {}) => createPatternPreviewWindowHost({
    ...options,
    // Focusing a frame's window moves focus to the frame element; the live
    // page keeps focus on its title instead.
    autoFocus: false,
    onStatus: (status) => {
      live.reportStageStatus(status);
      options.onStatus?.(status);
    },
    openWindow: (url) => {
      live.frame.src = url;
      return live.frame.contentWindow;
    },
  });
}

// Values apply through each control's native input, which exists only after
// the public component's first render. Wait for definition, then for every
// host to carry the `hydrated` marker, within a bounded time.
async function whenControlsReady(playground, timeout = CONTROL_READY_TIMEOUT) {
  const ownerWindow = playground?.ownerDocument?.defaultView || globalThis;
  const registry = ownerWindow.customElements;
  if (!playground || !registry) return;
  const hosts = [...playground.querySelectorAll(HYDRATED_CONTROL_SELECTOR)];
  const tags = [...new Set(hosts.map((host) => host.localName))];
  await Promise.race([
    Promise.all(tags.map((tag) => registry.whenDefined(tag))),
    delay(timeout),
  ]);
  const deadline = Date.now() + timeout;
  const hydrated = () => hosts.every((host) => host.classList.contains('hydrated'));
  while (!hydrated() && Date.now() < deadline) {
    await new Promise((resolve) => (ownerWindow.requestAnimationFrame || setTimeout)(resolve, 16));
  }
}

const readStorage = (storage, key) => {
  try {
    return storage?.getItem(key) || '';
  } catch {
    return '';
  }
};

const writeStorage = (storage, key, value) => {
  try {
    storage?.setItem(key, value);
  } catch {
    // Persistence is a convenience; the live page still works without it.
  }
};

/**
 * Link the live page to the catalog page that opened it. The catalog's
 * snapshots mirror into the live Playground's controls until the reader
 * configures here; theme always follows. Local values persist per session so
 * a re-targeted (reloaded) live page keeps the reader's configuration.
 */
export function connectLivePreviewOwner(live, options = {}) {
  const ownerDocument = live?.root?.ownerDocument || globalThis.document;
  const request = options.request || readLivePreviewRequest(ownerDocument);
  const storage = options.storage ?? (() => {
    try {
      return ownerDocument.defaultView?.sessionStorage || null;
    } catch {
      return null;
    }
  })();
  const slug = slugify(request.patternId) || 'pattern';
  const storageKey = request.sessionId ? `nanaos-${slug}-live-values:${request.sessionId}` : '';
  let interacted = false;
  // Programmatic applies click real controls, and the browser fires trusted
  // input/change events for those clicks. A depth counter (not a boolean) so
  // overlapping applies never clear each other's guard.
  let applying = 0;
  let restoring = false;
  let disposed = false;

  const markInteracted = (event) => {
    if (applying > 0 || disposed || !event.isTrusted) return;
    const target = event.target;
    if (!isElementNode(target) || !live.panel.contains(target)) return;
    if (target.closest(NON_CONFIGURATION_SELECTOR)) return;
    if (event.type === 'keydown'
      && (NAVIGATION_KEYS.has(event.key) || event.altKey || event.ctrlKey || event.metaKey)) return;
    interacted = true;
  };
  LOCAL_EVENTS.forEach((type) => live.panel.addEventListener(type, markInteracted, true));

  // Only the reader's own configuration persists: never a mirrored state, and
  // never the Playground's initial default render while a restore is pending.
  const persist = (event) => {
    if (!interacted || restoring || applying > 0 || disposed || !storageKey) return;
    const detail = event?.detail && typeof event.detail === 'object' ? event.detail : {};
    if (detail.livePreviewSnapshot) return;
    const state = detail.state ?? detail.renderState;
    if (!state || typeof state !== 'object') return;
    try {
      writeStorage(storage, storageKey, JSON.stringify(state));
    } catch {
      // Unserializable state is simply not persisted.
    }
  };
  live.root.addEventListener('catalog:playground-rendered', persist);

  const applyNow = (apply) => {
    applying += 1;
    try {
      return apply();
    } finally {
      applying -= 1;
    }
  };

  // The Sidebar's first render moves the configuration into its panel, and a
  // moved control can return to its authored value; values apply after that.
  const placed = Promise.resolve(live.ready);

  // The Playground's opening values, read once its controls hydrate and before
  // any restore, mirror, or mode sync applies: Reset returns to them.
  const initialValues = placed
    .then(() => whenControlsReady(live.resolvePlayground()))
    .then(() => {
      const playground = live.resolvePlayground();
      return playground && typeof pageHooks.readValues === 'function'
        ? pageHooks.readValues(playground)
        : null;
    })
    .catch(() => null);

  // `mirror` applies yield to the reader: a catalog snapshot that waited for
  // hydration is dropped if the reader configured here in the meantime.
  const applyValues = async (values, { mirror = true } = {}) => {
    await initialValues;
    const playground = live.resolvePlayground();
    if (!playground || typeof pageHooks.applyValues !== 'function') return false;
    await whenControlsReady(playground);
    if (disposed || (mirror && interacted)) return false;
    return Boolean(applyNow(() => pageHooks.applyValues(live.resolvePlayground(), values)));
  };

  // A page opened with its own `?mode=` shows the mode tab before its
  // controls hydrate, so the mode radio the template reads can still hold the
  // authored default. Re-sync through the page's own tab once hydrated.
  void initialValues.then(() => {
    if (disposed) return;
    const playground = live.resolvePlayground();
    const mode = playground?.dataset?.mode;
    if (!mode) return;
    const checked = playground.querySelector('input[name="mode"]:checked')?.value;
    const tab = playground.querySelector(`[data-mode-target="${CSS.escape(mode)}"]`);
    if (tab && checked !== mode) applyNow(() => tab.click());
  });

  const stored = readStorage(storage, storageKey);
  if (stored) {
    try {
      const values = JSON.parse(stored);
      if (values && typeof values === 'object') {
        // The restore is the reader's own configuration, not a mirror.
        interacted = true;
        restoring = true;
        void applyValues(values, { mirror: false }).finally(() => {
          restoring = false;
        });
      }
    } catch {
      // A damaged entry is ignored; the catalog snapshot still mirrors.
    }
  }

  // Reset returns every control to the Playground's opening values and keeps
  // them as the reader's own configuration: the catalog page stops mirroring,
  // and a re-targeted (reloaded) live page restores the reset values.
  const reset = async () => {
    const values = await initialValues;
    if (!values || disposed) return;
    interacted = true;
    writeStorage(storage, storageKey, JSON.stringify(values));
    await applyValues(values, { mirror: false });
  };
  const onResetClick = (event) => {
    const trigger = isElementNode(event.target) ? event.target.closest('[data-live-preview-reset]') : null;
    if (!trigger || !live.root.contains(trigger)) return;
    void reset();
  };
  live.root.addEventListener('click', onResetClick);

  let transport = { dispose() {} };
  if (request.channelName && request.sessionId && request.patternId) {
    transport = connectPatternPreviewWindow({
      channelName: request.channelName,
      sessionId: request.sessionId,
      patternId: request.patternId,
      onStatus: options.onStatus,
      applyState: async (state) => {
        if (!state || typeof state !== 'object') return { applied: false, reason: 'empty' };
        const theme = String(state.theme ?? '').toLowerCase();
        if (theme === 'light' || theme === 'dark') pageHooks.setTheme?.(theme);
        if (interacted) return { applied: true, reason: 'local-configuration' };
        const values = state.values && typeof state.values === 'object' && !Array.isArray(state.values)
          ? state.values
          : null;
        if (!values) return { applied: true, reason: 'no-shared-values' };
        await applyValues(values);
        return { applied: true };
      },
    });
  }

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    LOCAL_EVENTS.forEach((type) => live.panel.removeEventListener(type, markInteracted, true));
    live.root.removeEventListener('catalog:playground-rendered', persist);
    live.root.removeEventListener('click', onResetClick);
    transport.dispose?.();
  };
  ownerDocument.defaultView?.addEventListener?.('pagehide', dispose, { once: true });

  return {
    dispose,
    reset,
    get interacted() { return interacted; },
  };
}
