import { getDisplayedImageRect, isRectInViewport } from "./lightbox-geometry.mjs";
import { resolveSharedTransformTempo, sharedTransformTiming, sharedTransformTravel } from "../../capabilities/motion/transitions/shared-transform.mjs";
// Lightbox creates its Pagination host itself, so it owns that registration.
// The package build rewrites this source-relative path to the
// published packages/ tree.

// The element bundle inlines its own copy of this module, so ownership lives
// on shared Symbol.for slots: the latest mount from any copy owns its root and
// Dialog, and one image transition runs per document.
const ACTIVE_MOUNT = Symbol.for("nanaos.lightbox.mount.v1");
const ACTIVE_TRANSITION = Symbol.for("nanaos.lightbox.transition.v1");
const TRANSITION_SEQUENCE = Symbol.for("nanaos.lightbox.transition-sequence.v1");
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const VIEW_TRANSITION_ATTRIBUTE = "data-lightbox-view-transition";
const VIEW_TRANSITION_CLASS = "lightbox-media";
// Private runtime values read by _index.scss.
const TRIGGER_RADIUS_PROPERTY = "--_lightbox-trigger-radius";
const TRANSITION_DURATION_PROPERTY = "--_lightbox-transition-duration";
const META_BLOCK_SIZE_PROPERTY = "--_lightbox-meta-block-size";
// The element renders a prop change on its next update. Bound the wait so
// a Dialog that never renders cannot hold the opening transition.
const DIALOG_RENDER_FRAME_LIMIT = 4;
const INTERACTIVE_SELECTOR = ".lightbox__image, .lightbox__video, .lightbox__content, .lightbox__caption, .lightbox__navigation, button, a[href], input, select, textarea";
const ARROW_KEY_OWNER_SELECTOR = "video, input, select, textarea, [contenteditable]:not([contenteditable='false'])";

function noopController() {
  return { open() {}, close() {}, next() {}, previous() {}, destroy() {} };
}

// The corner radius a trigger paints, for the clip that travels between the
// trigger and the viewer. A declared radius larger than the box (a 999px
// circular token on a 36px disc) paints as half the smaller side; a square
// disc keeps that roundness as a percentage, so the clip opens from a circle
// into the viewer's corners instead of staying a pill until the last frames,
// and any other oversized shape clamps to the pixels it paints.
function paintedCornerRadius(element) {
  const declared = element.ownerDocument.defaultView.getComputedStyle(element).borderTopLeftRadius;
  const [horizontal = "0px", vertical = horizontal] = declared.trim().split(/\s+/u);
  if (horizontal.endsWith("%") || vertical.endsWith("%")) return declared;
  const box = element.getBoundingClientRect();
  const half = Math.min(box.width, box.height) / 2;
  const radius = Math.max(Number.parseFloat(horizontal) || 0, Number.parseFloat(vertical) || 0);
  if (!(half > 0) || radius < half) return declared;
  return Math.abs(box.width - box.height) < 1 ? "50%" : `${Math.round(half * 100) / 100}px`;
}

const PAGINATION_MISSING = "[nanaos/lightbox] n-pagination is not defined in the Lightbox document; media navigation cannot render. Register nanaos/web-components/n-pagination in that window.";

// Register the internally created Pagination host before creating it, and
// resolve once the registry holds it. The definition is idempotent and
// selective; it lands in the global registry, so a root in another window's
// document must register Pagination there itself.
function ensurePagination(window) {
  const registry = window.customElements;
  if (!registry) return Promise.resolve(false);
  if (registry.get("n-pagination")) return Promise.resolve(true);
  if (registry !== globalThis.customElements) {
    console.error(PAGINATION_MISSING);
    return registry.whenDefined("n-pagination").then(() => true);
  }
  // The element module is browser-only; load it when a browser registry is in play.
  return import("../../../packages/web-components/n-pagination.js").then((module) => {
    module.defineCustomElement();
    return true;
  }, (error) => {
    console.error(PAGINATION_MISSING, error);
    return false;
  });
}

function isOpen(dialog) {
  return typeof dialog.open === "boolean" ? dialog.open : dialog.hasAttribute("open");
}

const isLength = value => typeof value === "number" && Number.isFinite(value) && value > 0;

function cloneItems(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const cloned = items.map(item => {
    // Element items present live HTML (a diagram, a board) at a fixed logical
    // size. `render` builds a fresh element each time the item is shown.
    if (item?.type === "element") {
      if (typeof item.render !== "function" || typeof item.alt !== "string"
        || !isLength(item.width) || !isLength(item.height)) return null;
      return {
        type: "element",
        render: item.render,
        width: item.width,
        height: item.height,
        alt: item.alt,
        ...(typeof item.caption === "string" ? { caption: item.caption } : {}),
      };
    }
    if (!item || typeof item.src !== "string" || !item.src.trim()
      || typeof item.alt !== "string"
      || (item.type !== undefined && item.type !== "image" && item.type !== "video")) return null;
    const tracks = item.type === "video" && Array.isArray(item.tracks) ? item.tracks : [];
    if (tracks.some(track => !track || typeof track.src !== "string" || !track.src.trim()
      || !["captions", "subtitles"].includes(track.kind)
      || typeof track.srclang !== "string" || !track.srclang.trim()
      || typeof track.label !== "string" || !track.label.trim())) return null;
    return {
      type: item.type ?? "image",
      src: item.src,
      alt: item.alt,
      ...(typeof item.caption === "string" ? { caption: item.caption } : {}),
      ...(item.type === "video" ? {
        poster: typeof item.poster === "string" ? item.poster : "",
        // The player's intrinsic size, when the product knows it, so the stage
        // can fit it before any metadata arrives.
        ...(isLength(item.width) && isLength(item.height) ? { width: item.width, height: item.height } : {}),
        tracks: tracks.map(({ src, kind, srclang, label, default: isDefault }) => ({
          src, kind, srclang, label, default: isDefault === true,
        })),
      } : {}),
    };
  });
  return cloned.every(Boolean) ? cloned : null;
}

/**
 * Mount an image, video and live-element viewer into an empty element inside a public n-dialog.
 * Dialog retains its shell, focus, scroll lock, and presence motion. Lightbox
 * presents the Dialog as a transparent fullscreen surface in the dark scheme
 * and routes its dismissals through the shared image transition.
 */
export function mountLightbox(root, options = {}) {
  const items = cloneItems(options.items);
  const dialog = options.dialog;
  if (!root || root.nodeType !== 1 || !root.ownerDocument || !dialog
    || !dialog.ownerDocument || root.ownerDocument !== dialog.ownerDocument || !items) {
    return noopController();
  }

  const document = root.ownerDocument;
  const window = document.defaultView;
  if (!window || typeof root.replaceChildren !== "function"
    || typeof dialog.addEventListener !== "function") return noopController();
  const paginationKind = options.paginationKind === "numbered" ? "numbered" : "counter";

  root[ACTIVE_MOUNT]?.();
  dialog[ACTIVE_MOUNT]?.();

  const triggers = (Array.isArray(options.triggers) ? options.triggers : [])
    .filter(row => row?.element?.ownerDocument === document
      && Number.isInteger(row.itemIndex) && row.itemIndex >= 0 && row.itemIndex < items.length)
    .map(row => ({ element: row.element, itemIndex: row.itemIndex }));
  const triggersByIndex = new Map();
  for (const row of triggers) {
    if (!triggersByIndex.has(row.itemIndex)) triggersByIndex.set(row.itemIndex, []);
    triggersByIndex.get(row.itemIndex).push(row.element);
  }

  const view = document.createElement("section");
  view.className = "lightbox__viewer";
  const hasMedia = items.some(item => item.type !== "image");
  view.setAttribute("aria-label", hasMedia ? "Media viewer" : "Image viewer");
  view.setAttribute("data-lightbox-phase", "open");
  const figure = document.createElement("figure");
  figure.className = "lightbox__figure";
  const stage = document.createElement("div");
  stage.className = "lightbox__stage";
  const image = document.createElement("img");
  image.className = "lightbox__image";
  image.decoding = "async";
  image.draggable = false;
  const video = document.createElement("video");
  video.className = "lightbox__video";
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  // An element item renders into this frame at its logical size; the frame
  // fits the stage like an image and scales the element as one rectangle.
  const content = document.createElement("div");
  content.className = "lightbox__content";
  content.setAttribute("role", "group");
  // Lightbox owns the scaled canvas, so the element's own position and size
  // rules never move it out of the fitted frame.
  const canvas = document.createElement("div");
  canvas.className = "lightbox__canvas";
  content.append(canvas);
  const caption = document.createElement("figcaption");
  caption.className = "lightbox__caption typography-body-14";
  stage.append(image);
  figure.append(stage, caption);
  const navigation = document.createElement("div");
  navigation.className = "lightbox__navigation";
  // Created by createPagination once n-pagination is registered.
  let pagination = null;
  view.append(figure, navigation);
  root.replaceChildren(view);

  let destroyed = false;
  let selectedIndex = 0;
  let selectedTrigger = null;
  let lastDialogOpen = isOpen(dialog);
  let savedScroll = null;
  let openingRun = 0;
  let imageRun = 0;
  let activeViewTransition = null;
  let activeTransitionCleanup = null;
  let scrollFrame = 0;
  let frameIds = new Set();
  let frameResolvers = new Map();
  let imageWaiters = new Set();
  let imageCleanup = () => {};
  let observers = [];
  let dispose = () => {};
  let deliveringDialogChange = false;
  // A per-module counter would repeat names across copies in one document.
  document[TRANSITION_SEQUENCE] = (document[TRANSITION_SEQUENCE] ?? 0) + 1;
  const viewTransitionName = `nanaos-lightbox-media-${document[TRANSITION_SEQUENCE]}`;
  const listeners = [];
  const originalTriggerAttrs = new Map();
  const preloadedSources = new Set();
  const originalPresentation = {
    size: dialog.size ?? dialog.getAttribute?.("size") ?? null,
    surface: dialog.surface ?? dialog.getAttribute?.("surface") ?? null,
    theme: dialog.getAttribute?.("data-theme") ?? null,
  };

  const on = (target, type, handler, listenerOptions) => {
    target.addEventListener(type, handler, listenerOptions);
    listeners.push(() => target.removeEventListener(type, handler, listenerOptions));
  };
  const requestFrame = callback => {
    let frame = 0;
    frame = window.requestAnimationFrame(() => {
      frameIds.delete(frame);
      callback();
    });
    frameIds.add(frame);
    return frame;
  };
  const nextFrame = () => new Promise(resolve => {
    let frame = 0;
    const finish = () => {
      frameIds.delete(frame);
      frameResolvers.delete(frame);
      resolve();
    };
    frame = window.requestAnimationFrame(finish);
    frameIds.add(frame);
    frameResolvers.set(frame, finish);
  });
  const cancelFrames = () => {
    for (const frame of [...frameIds]) {
      window.cancelAnimationFrame(frame);
      frameResolvers.get(frame)?.();
    }
    frameIds.clear();
    frameResolvers.clear();
  };
  const readPageScroll = () => ({ left: window.scrollX || 0, top: window.scrollY || 0 });
  const capturePageScroll = () => { savedScroll = readPageScroll(); };
  const restorePageScroll = () => {
    if (!savedScroll || typeof window.scrollTo !== "function") return;
    window.scrollTo({ left: savedScroll.left, top: savedScroll.top, behavior: "instant" });
  };
  const scheduleScrollRestore = () => {
    if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      restorePageScroll();
    });
  };
  const reducedMotion = () => {
    const rootData = document.documentElement?.dataset;
    return Boolean(window.matchMedia?.(MOTION_QUERY).matches)
      || [rootData?.motionPreference, rootData?.motionInheritedPreference].some(value => value === "reduced" || value === "none");
  };
  const setPhase = phase => view.setAttribute("data-lightbox-phase", phase);
  const applyPresentation = () => {
    // Lightbox reads as media on a dark veil: a transparent fullscreen popup
    // keeps only Dialog's close affordance, and the dark scheme keeps that
    // chrome, the caption, and Pagination legible over the scrim.
    if (dialog.size !== "fullscreen") dialog.size = "fullscreen";
    if (dialog.surface !== "transparent") dialog.surface = "transparent";
    // The media's morph supplies the movement: a fullscreen Dialog fades
    // without the scale, so the morph lands on a still popup.
    if (dialog.getAttribute("data-theme") !== "dark") dialog.setAttribute("data-theme", "dark");
  };
  const restorePresentation = () => {
    dialog.size = originalPresentation.size ?? "480";
    if (originalPresentation.surface === null) {
      dialog.surface = undefined;
      dialog.removeAttribute("surface");
    } else {
      dialog.surface = originalPresentation.surface;
    }
    if (originalPresentation.theme === null) dialog.removeAttribute("data-theme");
    else dialog.setAttribute("data-theme", originalPresentation.theme);
  };
  const syncTriggers = (open = isOpen(dialog)) => {
    for (const row of triggers) row.element.setAttribute("aria-expanded", String(open));
  };

  for (const row of triggers) {
    const element = row.element;
    originalTriggerAttrs.set(element, {
      hasPopup: element.getAttribute("aria-haspopup"),
      controls: element.getAttribute("aria-controls"),
      expanded: element.getAttribute("aria-expanded"),
    });
    element.setAttribute("aria-haspopup", "dialog");
    if (dialog.id) element.setAttribute("aria-controls", dialog.id);
    element.setAttribute("aria-expanded", String(lastDialogOpen));
  }

  const itemAt = index => items[index];
  const resolveSource = src => {
    try { return new window.URL(src, document.baseURI).href; } catch { return src; }
  };
  const triggerImage = trigger => trigger?.matches?.("img")
    ? trigger
    : trigger?.querySelector?.("img") ?? null;
  const visibleTrigger = (trigger, index) => {
    const source = itemAt(index)?.type === "element" ? trigger : triggerImage(trigger);
    if (!trigger?.isConnected || !source?.isConnected) return null;
    const style = window.getComputedStyle(source);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return null;
    const rect = getDisplayedImageRect(source);
    if (!isRectInViewport(rect, window.innerWidth, window.innerHeight)) return null;
    return { source, rect };
  };
  const findVisibleTrigger = index => {
    const candidates = triggersByIndex.get(index) ?? [];
    const preferred = selectedTrigger && candidates.includes(selectedTrigger) ? [selectedTrigger] : [];
    return [...preferred, ...candidates.filter(candidate => !preferred.includes(candidate))]
      .map(candidate => visibleTrigger(candidate, index))
      .find(Boolean) ?? null;
  };

  const preload = index => {
    const item = itemAt(index);
    if (!item || item.type !== "image" || preloadedSources.has(item.src) || typeof window.Image !== "function") return;
    preloadedSources.add(item.src);
    const next = new window.Image();
    next.decoding = "async";
    next.src = item.src;
  };
  // Open from the thumbnail's already decoded pixels instead of waiting on the
  // network, then swap in the full image once it has loaded.
  const useProvisionalSource = (source, token) => {
    const item = itemAt(selectedIndex);
    if (typeof window.Image === "function") {
      const full = new window.Image();
      full.decoding = "async";
      full.addEventListener("load", () => {
        if (destroyed || token !== imageRun) return;
        image.addEventListener("load", syncImageRatio, { once: true });
        image.src = item.src;
        if (image.complete) syncImageRatio();
      }, { once: true });
      full.src = item.src;
      preloadedSources.add(item.src);
    }
    image.src = source.currentSrc || source.src;
  };
  const preloadNeighbors = () => {
    preload(selectedIndex - 1);
    preload(selectedIndex + 1);
  };

  // Private runtime value read by the stage fit rule in _index.scss.
  const syncImageRatio = () => {
    if (image.naturalWidth > 0 && image.naturalHeight > 0) {
      image.style.setProperty("--_lightbox-image-ratio", String(image.naturalWidth / image.naturalHeight));
    }
  };
  const syncVideoRatio = () => {
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      video.style.setProperty("--_lightbox-image-ratio", String(video.videoWidth / video.videoHeight));
    }
  };
  // The element keeps the page's scheme: Lightbox presents its chrome in the
  // dark scheme, but the content reads as it does where it was opened.
  const contentTheme = () => {
    const authored = selectedTrigger?.closest?.("[data-theme]")?.getAttribute("data-theme")
      ?? originalPresentation.theme
      ?? document.documentElement.getAttribute("data-theme");
    if (authored === "light" || authored === "dark") return authored;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };
  const syncContentScale = () => {
    const item = itemAt(selectedIndex);
    if (item?.type !== "element" || !content.clientWidth) return;
    content.style.setProperty("--_lightbox-content-scale", String(content.clientWidth / item.width));
  };
  const releaseContent = () => {
    canvas.replaceChildren();
    for (const name of ["--_lightbox-image-ratio", "--_lightbox-content-width", "--_lightbox-content-height", "--_lightbox-content-scale"]) {
      content.style.removeProperty(name);
    }
  };
  const releaseVideo = () => {
    video.pause();
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
    video.replaceChildren();
    video.removeAttribute("poster");
    video.style.removeProperty("--_lightbox-image-ratio");
  };
  // Opening a video is a request to watch it. Play inside the press that
  // opened the viewer, while the gesture still lets the browser start sound;
  // a refused play leaves the native Play control in charge.
  const playSelectedVideo = () => {
    video.play()?.catch?.(() => {});
  };

  const updateNavigation = () => {
    pagination?.setAttribute("page", String(selectedIndex + 1));
    pagination?.setAttribute("page-count", String(items.length));
    navigation.hidden = items.length < 2;
  };
  // Pagination constructs as the registered element, never as an unknown tag
  // waiting for an upgrade.
  const createPagination = () => {
    if (destroyed || pagination) return;
    pagination = document.createElement("n-pagination");
    pagination.className = "lightbox__pagination";
    pagination.setAttribute("kind", paginationKind);
    pagination.setAttribute("href", "#lightbox-page-{page}");
    pagination.setAttribute("label", hasMedia ? "Media navigation" : "Image navigation");
    pagination.setAttribute("previous-label", hasMedia ? "Previous media" : "Previous image");
    pagination.setAttribute("next-label", hasMedia ? "Next media" : "Next image");
    updateNavigation();
    navigation.append(pagination);
  };

  const setSelectedItem = (index, { changing = false } = {}) => {
    cancelImageWaiters();
    selectedIndex = index;
    const item = itemAt(index);
    imageRun += 1;
    const currentRun = imageRun;
    imageCleanup();
    releaseVideo();
    releaseContent();
    caption.textContent = item.caption || item.alt;
    updateNavigation();
    if (item.type === "element") {
      image.removeAttribute("src");
      const presented = item.render(document);
      if (presented?.nodeType === 1) canvas.append(presented);
      content.setAttribute("aria-label", item.alt);
      content.setAttribute("data-theme", contentTheme());
      content.style.setProperty("--_lightbox-image-ratio", String(item.width / item.height));
      content.style.setProperty("--_lightbox-content-width", `${item.width}px`);
      content.style.setProperty("--_lightbox-content-height", `${item.height}px`);
      stage.replaceChildren(content);
      syncContentScale();
      if (changing) {
        content.setAttribute("data-changing", "");
        requestFrame(() => {
          if (currentRun === imageRun) content.removeAttribute("data-changing");
        });
      } else {
        content.removeAttribute("data-changing");
      }
      return currentRun;
    }
    if (item.type === "video") {
      image.removeAttribute("src");
      stage.replaceChildren(video);
      video.setAttribute("aria-label", item.alt);
      if (item.poster) video.poster = item.poster;
      // Fit the stage to the player before its metadata arrives (a phone loads
      // none until a gesture): from the item's own size here, else from the
      // poster once it has decoded (waitForPoster), so a morph's destination
      // box is the player's shape, not the element's default 2:1 and a pop
      // into the real shape when metadata lands mid-transition.
      if (isLength(item.width) && isLength(item.height)) {
        video.style.setProperty("--_lightbox-image-ratio", String(item.width / item.height));
      }
      for (const value of item.tracks) {
        const track = document.createElement("track");
        Object.assign(track, value);
        video.append(track);
      }
      video.src = item.src;
      return currentRun;
    }
    stage.replaceChildren(image);
    image.alt = item.alt;
    if (changing) image.setAttribute("data-changing", "");
    else image.removeAttribute("data-changing");

    const settle = () => {
      if (destroyed || currentRun !== imageRun) return;
      imageCleanup();
      syncImageRatio();
      if (changing) requestFrame(() => {
        if (currentRun === imageRun) image.removeAttribute("data-changing");
      });
    };
    // Re-assigning an identical URL restarts the image request; compare the
    // resolved URL so an already loaded image stays complete.
    if (image.src !== resolveSource(item.src)) image.src = item.src;
    if (image.complete) {
      settle();
    } else {
      const onLoad = () => settle();
      const onError = () => settle();
      image.addEventListener("load", onLoad);
      image.addEventListener("error", onError);
      imageCleanup = () => {
        image.removeEventListener("load", onLoad);
        image.removeEventListener("error", onError);
      };
    }
    return currentRun;
  };

  function cancelImageWaiters() {
    for (const finish of [...imageWaiters]) finish(false);
  }

  const waitForSelectedImage = currentRun => new Promise(resolve => {
    if (destroyed || currentRun !== imageRun || itemAt(selectedIndex).type !== "image" || image.complete) {
      resolve(!destroyed && currentRun === imageRun);
      return;
    }
    const finish = (loaded = true) => {
      image.removeEventListener("load", finish);
      image.removeEventListener("error", finish);
      imageWaiters.delete(finish);
      resolve(loaded !== false && !destroyed && currentRun === imageRun);
    };
    imageWaiters.add(finish);
    image.addEventListener("load", finish, { once: true });
    image.addEventListener("error", finish, { once: true });
  });

  // The new-state snapshot must contain decoded pixels, not an empty box.
  const decodeSelectedImage = async () => {
    try { await image.decode?.(); } catch {}
  };
  // A video's new-state snapshot is its poster until frames arrive. Wait for
  // the poster to decode, but no longer than a Dialog render is waited for:
  // a late poster is not worth holding a player that is already sounding.
  const waitForPoster = async item => {
    if (!item.poster || typeof window.Image !== "function") return;
    const poster = new window.Image();
    poster.decoding = "async";
    poster.src = item.poster;
    let frames = 0;
    await Promise.race([
      poster.decode().catch(() => {}),
      (async () => { while (frames++ < DIALOG_RENDER_FRAME_LIMIT && !destroyed) await nextFrame(); })(),
    ]);
    // A decoded poster is the player's shape until metadata says otherwise.
    if (!destroyed && !video.style.getPropertyValue("--_lightbox-image-ratio")
      && poster.naturalWidth > 0 && poster.naturalHeight > 0) {
      video.style.setProperty("--_lightbox-image-ratio", String(poster.naturalWidth / poster.naturalHeight));
    }
  };

  const popupRendersOpen = () => Boolean(dialog.querySelector?.(".dialog-popup")?.hasAttribute("data-open"));
  const waitForDialogRender = async () => {
    try { await dialog.updateComplete; } catch {}
    for (let frame = 0; frame < DIALOG_RENDER_FRAME_LIMIT; frame += 1) {
      await nextFrame();
      if (destroyed || popupRendersOpen()) return;
    }
  };

  const canUseViewTransition = () => typeof document.startViewTransition === "function" && !reducedMotion();
  const stopActiveViewTransition = () => {
    const transition = activeViewTransition;
    const cleanup = activeTransitionCleanup;
    activeViewTransition = null;
    activeTransitionCleanup = null;
    try { transition?.skipTransition(); } catch {}
    cleanup?.();
  };
  // The update callback stays synchronous: it only swaps the shared name and
  // flips Lightbox-owned attributes. Awaiting a frame here would stall, because
  // the browser suppresses rendering until the callback settles.
  const runImageViewTransition = (source, target, update, direction) => {
    if (!source?.isConnected || !target?.isConnected || !canUseViewTransition()) {
      update();
      return false;
    }

    document[ACTIVE_TRANSITION]?.();
    const readStyle = element => ({
      name: element.style.getPropertyValue("view-transition-name"),
      namePriority: element.style.getPropertyPriority("view-transition-name"),
      className: element.style.getPropertyValue("view-transition-class"),
      classPriority: element.style.getPropertyPriority("view-transition-class"),
    });
    const sourceOriginal = readStyle(source);
    const targetOriginal = readStyle(target);
    const documentRoot = document.documentElement;
    const rootAttributeBefore = documentRoot.getAttribute(VIEW_TRANSITION_ATTRIBUTE);
    const rootRadiusBefore = documentRoot.style.getPropertyValue(TRIGGER_RADIUS_PROPERTY);
    const rootDurationBefore = documentRoot.style.getPropertyValue(TRANSITION_DURATION_PROPERTY);
    // The morph's clip travels to or from the corner radius the trigger paints.
    const trigger = direction === "opening" ? source : target;
    const triggerRadius = paintedCornerRadius(trigger);
    // The morph is a shared transform, the same gesture as a card becoming
    // its page: the --shared-transform-300 floor ramped by how far the picture
    // travels between the trigger and the viewer, up to the --shared-transform-750
    // ceiling. The tempo is read here, on the settled page, never inside the
    // update, where every token read would recalculate the new state's style.
    const tempo = resolveSharedTransformTempo(documentRoot);
    const timing = sharedTransformTiming(documentRoot,
      sharedTransformTravel(getDisplayedImageRect(source), getDisplayedImageRect(target)), tempo);
    let transition = null;
    let cleaned = false;
    let preferenceObserver = null;
    let motionQuery = null;
    let onMotionPreferenceChange = null;

    const nameElement = element => {
      element.style.setProperty("view-transition-name", viewTransitionName);
      element.style.setProperty("view-transition-class", VIEW_TRANSITION_CLASS);
    };
    const unnameElement = element => {
      element.style.setProperty("view-transition-name", "none");
      element.style.removeProperty("view-transition-class");
    };
    const restoreStyle = (element, original) => {
      const current = element.style.getPropertyValue("view-transition-name");
      if (current !== viewTransitionName && current !== "none") return;
      if (original.name) element.style.setProperty("view-transition-name", original.name, original.namePriority);
      else element.style.removeProperty("view-transition-name");
      if (original.className) element.style.setProperty("view-transition-class", original.className, original.classPriority);
      else element.style.removeProperty("view-transition-class");
    };
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      restoreStyle(source, sourceOriginal);
      restoreStyle(target, targetOriginal);
      if (documentRoot.getAttribute(VIEW_TRANSITION_ATTRIBUTE) === direction) {
        if (rootAttributeBefore === null) documentRoot.removeAttribute(VIEW_TRANSITION_ATTRIBUTE);
        else documentRoot.setAttribute(VIEW_TRANSITION_ATTRIBUTE, rootAttributeBefore);
        if (rootRadiusBefore) documentRoot.style.setProperty(TRIGGER_RADIUS_PROPERTY, rootRadiusBefore);
        else documentRoot.style.removeProperty(TRIGGER_RADIUS_PROPERTY);
        if (rootDurationBefore) documentRoot.style.setProperty(TRANSITION_DURATION_PROPERTY, rootDurationBefore);
        else documentRoot.style.removeProperty(TRANSITION_DURATION_PROPERTY);
      }
      preferenceObserver?.disconnect();
      if (motionQuery && onMotionPreferenceChange) {
        motionQuery.removeEventListener?.("change", onMotionPreferenceChange);
        if (!motionQuery.removeEventListener) motionQuery.removeListener?.(onMotionPreferenceChange);
      }
      if (activeViewTransition === transition) {
        activeViewTransition = null;
        activeTransitionCleanup = null;
      }
      if (document[ACTIVE_TRANSITION] === stopActiveViewTransition) delete document[ACTIVE_TRANSITION];
    };

    nameElement(source);
    unnameElement(target);
    documentRoot.setAttribute(VIEW_TRANSITION_ATTRIBUTE, direction);
    if (triggerRadius) documentRoot.style.setProperty(TRIGGER_RADIUS_PROPERTY, triggerRadius);
    documentRoot.style.setProperty(TRANSITION_DURATION_PROPERTY, `${timing.duration}ms`);

    try {
      transition = document.startViewTransition(() => {
        // A skipped transition still runs this callback later; never re-name
        // elements after cleanup, or a stale name would collide next time.
        if (!cleaned) {
          unnameElement(source);
          nameElement(target);
        }
        update();
      });
    } catch {
      cleanup();
      update();
      return false;
    }

    activeViewTransition = transition;
    activeTransitionCleanup = cleanup;
    document[ACTIVE_TRANSITION] = stopActiveViewTransition;
    onMotionPreferenceChange = () => {
      if (reducedMotion()) stopActiveViewTransition();
    };
    motionQuery = window.matchMedia?.(MOTION_QUERY) ?? null;
    motionQuery?.addEventListener?.("change", onMotionPreferenceChange);
    if (motionQuery && !motionQuery.addEventListener) motionQuery.addListener?.(onMotionPreferenceChange);
    if (typeof window.MutationObserver === "function") {
      preferenceObserver = new window.MutationObserver(onMotionPreferenceChange);
      preferenceObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-motion-preference", "data-motion-inherited-preference"],
      });
    }
    transition.finished.then(cleanup, cleanup);
    // Skipping rejects ready; handle it so consumers never see an unhandled rejection.
    transition.ready?.catch(() => {});
    return true;
  };

  const commitOpen = () => {
    applyPresentation();
    dialog.open = true;
    lastDialogOpen = true;
    syncTriggers(true);
  };
  const commitClose = (reason = "imperative") => {
    video.pause();
    dialog.open = false;
    lastDialogOpen = false;
    syncTriggers(false);
    scheduleScrollRestore();
    deliveringDialogChange = true;
    try {
      dialog.dispatchEvent(new window.CustomEvent("dialog-change", { bubbles: true, detail: { open: false, reason } }));
    } finally {
      deliveringDialogChange = false;
    }
  };

  const startOpening = (index, trigger = null) => {
    if (destroyed || !Number.isInteger(index) || index < 0 || index >= items.length) return;
    if (isOpen(dialog)) {
      openingRun += 1;
      selectedTrigger = trigger ?? selectedTrigger;
      changeIndex(index);
      return;
    }

    stopActiveViewTransition();
    const run = ++openingRun;
    if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    capturePageScroll();
    selectedTrigger = trigger ?? (triggersByIndex.get(index)?.[0] ?? null);
    const imageToken = setSelectedItem(index);
    const stale = () => destroyed || run !== openingRun || imageToken !== imageRun;

    const item = itemAt(index);
    if (!canUseViewTransition() || !findVisibleTrigger(index)) {
      setPhase("open");
      commitOpen();
      if (item.type === "video") playSelectedVideo();
      preloadNeighbors();
      return;
    }
    // A video morphs from its trigger like an image, and opening it is a
    // request to watch: play inside this press, before the transition's
    // frames, while the gesture still lets the browser start sound. The
    // player keeps running under the morph; only the thumbnail is a snapshot.
    if (item.type === "video") playSelectedVideo();

    const viewerTarget = item.type === "element" ? content : item.type === "video" ? video : image;
    const openWithTransition = async () => {
      if (viewerTarget === image && !image.complete) {
        const provisional = findVisibleTrigger(index)?.source;
        if (provisional?.complete && provisional.naturalWidth > 0
          && (provisional.currentSrc || provisional.src) !== image.src) useProvisionalSource(provisional, imageToken);
        if (!image.complete) await waitForSelectedImage(imageToken);
      }
      if (stale()) return;
      if (viewerTarget === image) await decodeSelectedImage();
      if (viewerTarget === video) await waitForPoster(item);
      if (stale()) return;

      // Render the Dialog first with the viewer image held back, then morph
      // the thumbnail into it with a synchronous update.
      setPhase("entering");
      commitOpen();
      await waitForDialogRender();
      if (stale() || !isOpen(dialog)) return;
      const source = findVisibleTrigger(index)?.source;
      if (!source) {
        setPhase("open");
        return;
      }
      syncContentScale();
      // Measure the caption and Pagination group now, so the stage the morph
      // lands on is the final one and nothing settles after it.
      syncMetaBlockSize();
      runImageViewTransition(source, viewerTarget, () => setPhase("open"), "opening");
      preloadNeighbors();
    };
    void openWithTransition();
  };

  const startClosing = (reason = "imperative") => {
    if (destroyed || !isOpen(dialog)) return false;
    openingRun += 1;
    // A Dialog close report during the morph is this close, not an external one.
    lastDialogOpen = false;
    cancelImageWaiters();
    stopActiveViewTransition();
    video.pause();
    const target = view.getAttribute("data-lightbox-phase") === "open" && canUseViewTransition()
      ? findVisibleTrigger(selectedIndex)?.source
      : null;
    if (!target) {
      commitClose(reason);
      return true;
    }
    // A paused player morphs back as the frame it stopped on.
    const type = itemAt(selectedIndex).type;
    const viewerSource = type === "element" ? content : type === "video" ? video : image;
    runImageViewTransition(viewerSource, target, () => {
      setPhase("leaving");
      commitClose(reason);
    }, "closing");
    return true;
  };

  const changeIndex = index => {
    if (!Number.isInteger(index) || index < 0 || index >= items.length || index === selectedIndex || destroyed) return;
    openingRun += 1;
    stopActiveViewTransition();
    setPhase("open");
    const token = setSelectedItem(index, { changing: true });
    if (!isOpen(dialog)) return;
    preloadNeighbors();
    void waitForSelectedImage(token).then(() => {
      if (!destroyed && isOpen(dialog) && token === imageRun) image.removeAttribute("data-changing");
    });
  };
  const goPrevious = () => changeIndex(selectedIndex - 1);
  const goNext = () => changeIndex(selectedIndex + 1);
  const onPaginationClick = event => {
    const anchor = event.target?.closest?.("a.pagination__link");
    if (!anchor || !pagination?.contains(anchor)) return;
    event.preventDefault();
    if (anchor.classList.contains("pagination__link--page")) {
      changeIndex(Number(anchor.textContent.trim()) - 1);
    } else if (anchor.classList.contains("pagination__link--previous")) {
      goPrevious();
    } else if (anchor.classList.contains("pagination__link--next")) {
      goNext();
    }
  };
  const close = () => {
    if (destroyed || !isOpen(dialog)) return;
    startClosing("imperative");
  };

  // Dialog dismissal honors defaultPrevented, and its close button is reached
  // through the host. Taking these inputs first lets the close morph start in
  // the same task instead of reopening a Dialog that already closed.
  const onDialogClick = event => {
    if (destroyed || !isOpen(dialog)) return;
    const target = event.target;
    if (typeof target?.closest !== "function" || !dialog.contains(target)) return;
    if (target.closest(".dialog-close")) {
      event.preventDefault();
      event.stopPropagation();
      startClosing("close-button");
      return;
    }
    if (dialog.dismissOnOutsidePress === false || target.closest(INTERACTIVE_SELECTOR)) return;
    startClosing("outside-press");
  };
  const onDocumentKeyDown = event => {
    if (destroyed || event.defaultPrevented || !isOpen(dialog)) return;
    if (event.key === "Escape") {
      // Native fullscreen consumes Escape to return to the inline player.
      if (document.fullscreenElement?.contains(video) || video.webkitDisplayingFullscreen) {
        // Keep Dialog's bubbling Escape listener from also dismissing the
        // viewer, while leaving the browser's fullscreen default intact.
        event.stopPropagation();
        return;
      }
      if (dialog.dismissOnEscape === false) return;
      event.preventDefault();
      startClosing("escape-key");
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!dialog.contains(event.target)) return;
    if ((event.composedPath?.() ?? [event.target]).some(target => target?.matches?.(ARROW_KEY_OWNER_SELECTOR))) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); goPrevious(); }
    if (event.key === "ArrowRight") { event.preventDefault(); goNext(); }
  };

  const originalHostOpen = lastDialogOpen;
  applyPresentation();
  on(navigation, "click", onPaginationClick);
  on(video, "loadedmetadata", syncVideoRatio);
  on(video, "resize", syncVideoRatio);
  on(dialog, "click", onDialogClick, true);
  on(document, "keydown", onDocumentKeyDown, true);
  for (const row of triggers) {
    on(row.element, "click", event => {
      if (row.element.tagName === "A") event.preventDefault();
      startOpening(row.itemIndex, row.element);
    });
  }
  const syncExternalState = open => {
    if (open === lastDialogOpen) return;
    lastDialogOpen = open;
    syncTriggers(open);
    if (open) {
      capturePageScroll();
      if (view.getAttribute("data-lightbox-phase") !== "entering") setPhase("open");
    } else {
      video.pause();
      openingRun += 1;
      stopActiveViewTransition();
      scheduleScrollRestore();
    }
  };
  on(dialog, "dialog-change", event => {
    if (deliveringDialogChange || typeof event.detail?.open !== "boolean") return;
    syncExternalState(event.detail.open);
  });

  // The stage mirrors the caption and Pagination group above the image so the
  // image centers on the viewport; keep that inset equal to the group's size.
  const syncMetaBlockSize = () => {
    const size = caption.offsetHeight + (navigation.hidden ? 0 : navigation.offsetHeight);
    if (size > 0) view.style.setProperty(META_BLOCK_SIZE_PROPERTY, `${size}px`);
  };
  if (typeof window.ResizeObserver === "function") {
    const metaObserver = new window.ResizeObserver(syncMetaBlockSize);
    metaObserver.observe(caption);
    metaObserver.observe(navigation);
    observers.push(metaObserver);
    const contentObserver = new window.ResizeObserver(syncContentScale);
    contentObserver.observe(content);
    observers.push(contentObserver);
  }

  if (typeof window.MutationObserver === "function") {
    const observer = new window.MutationObserver(() => syncExternalState(isOpen(dialog)));
    observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    observers.push(observer);
  }

  if (window.customElements?.get("n-pagination")) createPagination();
  else void ensurePagination(window).then(defined => { if (defined) createPagination(); });

  const initialImageToken = setSelectedItem(0);
  void waitForSelectedImage(initialImageToken);
  if (originalHostOpen) preloadNeighbors();
  const controller = {
    open: index => startOpening(index),
    close,
    next: goNext,
    previous: goPrevious,
    destroy: () => dispose(),
  };

  dispose = () => {
    if (destroyed) return;
    destroyed = true;
    openingRun += 1;
    stopActiveViewTransition();
    cancelImageWaiters();
    imageRun += 1;
    imageCleanup();
    releaseVideo();
    releaseContent();
    cancelFrames();
    if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    observers.splice(0).forEach(observer => observer.disconnect());
    listeners.splice(0).forEach(remove => remove());
    for (const [element, attrs] of originalTriggerAttrs) {
      for (const [name, value] of [["aria-haspopup", attrs.hasPopup], ["aria-controls", attrs.controls], ["aria-expanded", attrs.expanded]]) {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      }
    }
    if (isOpen(dialog)) dialog.open = false;
    restorePresentation();
    root.replaceChildren();
    if (root[ACTIVE_MOUNT] === dispose) delete root[ACTIVE_MOUNT];
    if (dialog[ACTIVE_MOUNT] === dispose) delete dialog[ACTIVE_MOUNT];
  };
  root[ACTIVE_MOUNT] = dispose;
  dialog[ACTIVE_MOUNT] = dispose;
  return controller;
}
