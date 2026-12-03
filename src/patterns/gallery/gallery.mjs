import { renderMedia, escapeMediaHtml, captureMediaFit, setCollectionMediaFit, mediaRatio } from "../../components/media/media.mjs";

export const GALLERY_VALUES = Object.freeze({
  layout: ["equal-width", "equal-height", "shared-row"], columns: ["1", "2", "3", "4", "5"], itemHeight: ["240", "320", "480"],
  gap: ["8", "12", "16", "24", "32"], alignItems: ["start", "center", "end", "stretch"], justifyContent: ["start", "center", "end"],
  rowSizing: ["fixed", "fill"], mediaTone: ["color", "grayscale"], mediaPlayback: ["none", "hover"],
});
export const GALLERY_DEFAULTS = Object.freeze({ layout: "equal-width", columns: "2", itemHeight: "320", gap: "16", alignItems: "stretch", justifyContent: "center", rowSizing: "fixed", mediaTone: "color", mediaPlayback: "none" });
// Opt-in values the section renderer writes only when they differ from the default.
const GALLERY_OPT_INS = new Set(["rowSizing", "mediaTone", "mediaPlayback"]);
export const GALLERY_LABEL_DEFAULT = "Media gallery";

// Images laid out by their number (nana, 2026-11-18): one image is
// full width, two share a row, three share a row, four make a 2 x 2 grid, and
// five or more become a slide (a Carousel). The author may switch a group
// between the grid and the slide: arrangement grid or slide; by-count, the
// default, follows the number. One image is never a slide, and a grid of
// five or more keeps three to a row. The writing screen (Image Block) and the
// published page call this one rule, so the same images stand the same way in
// both: a grid is n-gallery with these columns, a slide is n-carousel with
// this navigation and slide view.
export const GALLERY_ARRANGEMENTS = Object.freeze(["by-count", "grid", "slide"]);
export function galleryArrangement(count, arrangement = "by-count") {
  const total = Math.max(0, Math.floor(Number(count) || 0));
  const chosen = GALLERY_ARRANGEMENTS.includes(arrangement) ? arrangement : "by-count";
  if (total > 1 && (chosen === "slide" || (chosen === "by-count" && total >= 5))) {
    return { arrangement: "slide", columns: "1", navigation: "pagination", slideView: "single" };
  }
  const columns = total <= 1 ? "1" : total === 2 || total === 4 ? "2" : "3";
  return { arrangement: "grid", columns };
}

/**
 * Shares of one row, in item order: positive numbers separated by spaces or
 * commas, or an array of them ("2 1 1", [50, 25, 25]). Only their proportions
 * matter. The result is the canonical space-separated list; an item past its
 * end takes one share.
 */
export function normalizeGalleryShares(input, { strict = false } = {}) {
  const parts = Array.isArray(input) ? input : String(input ?? "").split(/[\s,]+/).filter(Boolean);
  const shares = parts.map(Number);
  const valid = shares.every(share => Number.isFinite(share) && share > 0);
  if (strict && !valid) throw new RangeError("Gallery shares must be positive numbers, one per item.");
  return valid ? shares.map(String).join(" ") : "";
}

/** Shared configuration for the data renderer and the pattern's element interface. */
export function normalizeGalleryOptions(config = {}, { strict = false } = {}) {
  const options = Object.fromEntries(Object.entries(GALLERY_VALUES).map(([name, values]) => {
    const value = String(config[name] ?? GALLERY_DEFAULTS[name]);
    if (strict && !values.includes(value)) throw new RangeError(`Gallery ${name} must be one of: ${values.join(", ")}`);
    return [name, values.includes(value) ? value : GALLERY_DEFAULTS[name]];
  }));
  const label = String(config.label ?? GALLERY_LABEL_DEFAULT);
  if (strict && !label.trim()) throw new TypeError("Gallery requires a non-empty accessible label.");
  return { ...options, shares: normalizeGalleryShares(config.shares, { strict }), label: label.trim() ? label : GALLERY_LABEL_DEFAULT, description: String(config.description ?? "") };
}

/** Collection sizing crosses the boundary only through public Media options. */
export function galleryMediaOptions(config = {}) {
  const options = normalizeGalleryOptions(config);
  // A shared row sizes Media as equal-width tracks do: the item box owns the width.
  const stretch = options.layout !== "equal-height" && options.alignItems === "stretch";
  const fill = options.layout === "equal-height" && options.rowSizing === "fill";
  return { ...(stretch ? { fit: "cover" } : fill ? { fit: "contain" } : {}), sizing: options.layout === "equal-height" && !fill ? "height" : stretch ? "stretch" : "width", width: "full", height: options.itemHeight };
}

const SHARE_PROPERTY = "--gallery-item-share";
const attributeName = name => name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
function renderGalleryItems(items, media, options) {
  const { fit, ...sizing } = galleryMediaOptions(options);
  return items.map(item => renderMedia({ ...(fit ? { fit } : {}), ...media, ...item, ...sizing }));
}
/** Pure renderer. Native payload HTML is trusted; article storage belongs to the consumer. */
export function renderGallery({ items, label = "Media gallery", description = "", media = {}, ...config } = {}) {
  if (!Array.isArray(items) || !items.length) throw new TypeError("Gallery requires at least one Media item.");
  const options = normalizeGalleryOptions({ ...config, label, description }, { strict: true });
  // Filled rows require responsive geometry and hover playback a listener.
  // These opt-ins use the official element controller; fixed collections
  // retain their published section API.
  if ((options.layout === "equal-height" && options.rowSizing === "fill") || options.mediaPlayback === "hover") return renderGalleryElement({ items, media, ...options });
  const attrs = Object.keys(GALLERY_VALUES).filter(name => !GALLERY_OPT_INS.has(name) || options[name] !== GALLERY_DEFAULTS[name])
    .map(name => ` data-${attributeName(name)}="${options[name]}"`).join("");
  const shares = options.layout === "shared-row" ? options.shares.split(" ").filter(Boolean) : [];
  const children = renderGalleryItems(items, media, options).map((markup, index) => `<div class="gallery__item" role="listitem"${shares[index] ? ` style="${SHARE_PROPERTY}:${shares[index]}"` : ""}>${markup}</div>`).join("\n");
  return `<section class="gallery"${attrs} aria-label="${escapeMediaHtml(label)}"><div class="gallery__items" role="list">${children}</div>${description ? `<p class="gallery__description">${escapeMediaHtml(description)}</p>` : ""}</section>`;
}

/** Data convenience for the same n-gallery interface used by authored composition. */
export function renderGalleryElement({ items, media = {}, ...config } = {}) {
  if (!Array.isArray(items) || !items.length) throw new TypeError("Gallery requires at least one Media item.");
  const options = normalizeGalleryOptions(config, { strict: true });
  const attrs = Object.entries(options).filter(([name, value]) => name === "label" || value !== (GALLERY_DEFAULTS[name] ?? ""))
    .map(([name, value]) => ` ${attributeName(name)}="${escapeMediaHtml(value)}"`).join("");
  const children = renderGalleryItems(items, media, options).map((markup, index) => {
    // Media omits its contain default in data markup. In authored composition,
    // retain explicit contain so Gallery can distinguish it from an unset fit.
    const fit = items[index].fit ?? media.fit;
    return fit === "contain" ? markup.replace("<n-media", '<n-media fit="contain"') : markup;
  });
  return `<n-gallery${attrs}>${children.join("\n")}</n-gallery>`;
}

// Select complete rows together rather than greedily leaving a very tall final
// singleton. Widths and heights are source geometry; gaps remain semantic tokens.
function filledRows(ratios, width, gap, targetHeight) {
  const costs = Array(ratios.length + 1).fill(Infinity);
  const ends = [];
  costs[ratios.length] = 0;
  for (let start = ratios.length - 1; start >= 0; start -= 1) {
    let sum = 0;
    for (let end = start; end < ratios.length; end += 1) {
      sum += ratios[end];
      const available = width - gap * (end - start);
      if (available <= 0) break;
      const height = available / sum;
      const cost = Math.log(height / targetHeight) ** 2 + costs[end + 1];
      if (cost < costs[start]) { costs[start] = cost; ends[start] = end + 1; }
    }
  }
  const widths = [];
  for (let start = 0; start < ratios.length;) {
    const end = ends[start];
    const row = ratios.slice(start, end);
    const sum = row.reduce((total, ratio) => total + ratio, 0);
    // Browser layout uses 1/64px units. Allocate whole units and keep their sum
    // within the lane so fractional rounding cannot wrap the final row item.
    const available = Math.max(1, Math.floor(width * 64) - Math.ceil(gap * 64) * (row.length - 1));
    const ideal = row.map(ratio => available * ratio / sum);
    const units = ideal.map(Math.floor);
    const remainder = available - units.reduce((total, value) => total + value, 0);
    const order = ideal.map((value, index) => ({ index, fraction: value - units[index] }))
      .sort((a, b) => b.fraction - a.fraction);
    for (let index = 0; index < remainder; index += 1) units[order[index].index] += 1;
    widths.push(...units.map(value => value / 64));
    start = end;
  }
  return widths;
}

// mediaPlayback="hover": an item's video preview plays muted while a
// hover-capable pointer is over the item or focus is inside it, then pauses and
// rewinds, so every hover starts from the top. Where nothing can hover, the
// previews stay still and the item's own action (a Lightbox trigger, say) plays
// the video. A video with native controls is the reader's player and is left
// alone. Reduced motion is read at play time, so it applies at once.
function mountMediaPlayback(host, playback) {
  const window = host.ownerDocument.defaultView;
  const hover = window?.matchMedia?.("(hover: hover)");
  const reducedMotion = window?.matchMedia?.("(prefers-reduced-motion: reduce)");
  const playing = new Set();
  const itemOf = node => {
    const item = node instanceof window.Element ? node.closest(".gallery__item") : null;
    return item?.parentElement?.closest("n-gallery, .gallery") === host ? item : null;
  };
  const previews = item => Array.from(item.querySelectorAll("video:not([controls])"));
  const play = item => {
    if (!item || playing.has(item) || playback() !== "hover" || reducedMotion?.matches) return;
    const videos = previews(item);
    if (!videos.length) return;
    playing.add(item);
    item.setAttribute("data-media-playing", "");
    for (const video of videos) {
      video.muted = true;
      video.playsInline = true;
      void video.play().catch(() => {});
    }
  };
  const stop = item => {
    if (!playing.delete(item)) return;
    item.removeAttribute("data-media-playing");
    for (const video of previews(item)) {
      video.pause();
      if (video.currentTime) video.currentTime = 0;
    }
  };
  const enter = event => { if (hover?.matches) play(itemOf(event.target)); };
  const leave = event => {
    const item = itemOf(event.target);
    if (item && !item.contains(event.relatedTarget)) stop(item);
  };
  const events = [["pointerover", enter], ["pointerout", leave], ["focusin", enter], ["focusout", leave]];
  for (const [type, listener] of events) host.addEventListener(type, listener);
  const stopAll = () => { for (const item of [...playing]) stop(item); };
  return {
    stop,
    stopAll,
    destroy() {
      for (const [type, listener] of events) host.removeEventListener(type, listener);
      stopAll();
    },
  };
}

/** Own only collection semantics and public Media sizing; never rebuild item content. */
export function mountGallery(host, config = {}) {
  let options = normalizeGalleryOptions(config);
  const records = new Map();
  const window = host.ownerDocument.defaultView;
  const playback = mountMediaPlayback(host, () => options.mediaPlayback);
  const widthProperty = "--gallery-item-inline-size";
  let disposed = false;
  let frame = 0;
  let observedCollection;
  let observedWidth = -1;
  let geometryKey = "";
  const clearWidth = (item, record) => {
    if (record.managedWidth !== null && item.style.getPropertyValue(widthProperty) === record.managedWidth) {
      if (record.originalWidth) item.style.setProperty(widthProperty, record.originalWidth, record.originalWidthPriority);
      else item.style.removeProperty(widthProperty);
    }
    record.managedWidth = null;
  };
  // layout="shared-row": each item's share of the row, from `shares` in item
  // order. An item past the end of the list, or a Gallery without `shares`,
  // keeps the value its author wrote (the CSS falls back to one share).
  const clearShare = (item, record) => {
    if (record.managedShare !== null && item.style.getPropertyValue(SHARE_PROPERTY) === record.managedShare) {
      if (record.originalShare) item.style.setProperty(SHARE_PROPERTY, record.originalShare, record.originalSharePriority);
      else item.style.removeProperty(SHARE_PROPERTY);
    }
    record.managedShare = null;
  };
  const measure = () => {
    frame = 0;
    if (disposed || options.layout !== "equal-height" || options.rowSizing !== "fill") return;
    const collection = host.querySelector(":scope > .gallery__items") ?? host;
    const style = window.getComputedStyle(collection);
    // CSS layout widths exclude transforms; a scaled preview must not shrink
    // its rows a second time using the visual bounding rectangle.
    const width = Number.parseFloat(style.width) || collection.clientWidth || collection.getBoundingClientRect().width;
    if (!(width > 0) || !Number.isFinite(width) || !records.size) return;
    const gapValue = Number.parseFloat(style.columnGap) || Number.parseFloat(style.getPropertyValue(`--spacing-${options.gap}`)) || 0;
    const targetValue = Number.parseFloat(style.getPropertyValue(`--container-${options.itemHeight}`)) || Number(options.itemHeight);
    const gap = Number.isFinite(gapValue) && gapValue >= 0 ? gapValue : 0;
    const target = Number.isFinite(targetValue) && targetValue > 0 ? targetValue : Number(options.itemHeight);
    const entries = [...records];
    const ratios = entries.map(([item]) => {
      const source = item.querySelector("img, video");
      const width = Number(source?.getAttribute("width")) || source?.naturalWidth || source?.videoWidth;
      const height = Number(source?.getAttribute("height")) || source?.naturalHeight || source?.videoHeight;
      // Match Media's independent source-dimension fallback while a native
      // payload is still loading, including partially authored dimensions.
      return mediaRatio(item.getAttribute("ratio") ?? "auto", width > 0 ? width : 16, height > 0 ? height : 9);
    });
    const key = JSON.stringify([width, gap, target, ratios]);
    if (key === geometryKey) return;
    geometryKey = key;
    filledRows(ratios, width, gap, target).forEach((width, index) => {
      const [item, record] = entries[index];
      const value = `${width}px`;
      if (item.style.getPropertyValue(widthProperty) !== value) item.style.setProperty(widthProperty, value);
      record.managedWidth = value;
    });
  };
  const schedule = () => {
    if (!disposed && !frame && options.layout === "equal-height" && options.rowSizing === "fill") {
      frame = window.requestAnimationFrame(measure);
    }
  };
  const resizeObserver = typeof window?.ResizeObserver === "function" ? new window.ResizeObserver(entries => {
    const width = entries.find(entry => entry.target === observedCollection)?.contentRect.width;
    // Geometry changes block size too; those notifications must not schedule a
    // second write cycle when the observed inline size is unchanged.
    if (width !== undefined && width !== observedWidth) { observedWidth = width; schedule(); }
  }) : null;
  const setAttribute = (element, name, value) => {
    if (name === "fit") { setCollectionMediaFit(element, value); return; }
    if (value === null) {
      if (element.hasAttribute(name)) element.removeAttribute(name);
    } else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  };
  const restore = (item, record) => {
    playback.stop(item);
    clearWidth(item, record);
    clearShare(item, record);
    for (const [name, value] of Object.entries(record.original)) {
      if (name === "fit" && (record.managedFit === null || item.getAttribute("fit") !== record.managedFit)) continue;
      setAttribute(item, name, value);
    }
    if (!record.classPresent) item.classList.remove("gallery__item");
  };
  const sync = () => {
    if (disposed) return;
    // Before the element projects slots, items are direct children of the host.
    // Afterwards, only the collection's direct children are eligible.
    const collection = host.querySelector(":scope > .gallery__items");
    const items = Array.from(host.querySelectorAll("n-media")).filter(item => item.parentElement === host || item.parentElement === collection);
    const current = new Set(items);
    for (const [item, record] of records) {
      if (!current.has(item)) { restore(item, record); records.delete(item); geometryKey = ""; }
    }
    const { fit, sizing, width, height } = galleryMediaOptions(options);
    const shares = options.layout === "shared-row" ? options.shares.split(" ").filter(Boolean) : [];
    for (const [index, item] of items.entries()) {
      let record = records.get(item);
      if (!record) {
        record = { original: Object.fromEntries(["sizing", "width", "height", "fit", "role"].map(name => [name, name === "fit" ? captureMediaFit(item) : item.getAttribute(name)])), classPresent: item.classList.contains("gallery__item"), managedFit: null,
          originalWidth: item.style.getPropertyValue(widthProperty), originalWidthPriority: item.style.getPropertyPriority(widthProperty), managedWidth: null,
          originalShare: item.style.getPropertyValue(SHARE_PROPERTY), originalSharePriority: item.style.getPropertyPriority(SHARE_PROPERTY), managedShare: null };
        records.set(item, record);
        geometryKey = "";
      }
      // An explicit item fit always wins over Gallery's stretch default.
      if (record.managedFit !== null && item.getAttribute("fit") !== record.managedFit) {
        record.original.fit = item.getAttribute("fit");
        record.managedFit = null;
      }
      item.classList.add("gallery__item");
      setAttribute(item, "role", "listitem");
      for (const [name, value] of Object.entries({ sizing, width, height })) setAttribute(item, name, value);
      if (record.original.fit === null) {
        // Removing a previous default returns Media to its own contain default.
        const value = fit ?? "contain";
        setAttribute(item, "fit", value);
        record.managedFit = value;
      }
      if (options.layout !== "equal-height" || options.rowSizing !== "fill") clearWidth(item, record);
      if (shares[index]) {
        if (item.style.getPropertyValue(SHARE_PROPERTY) !== shares[index]) item.style.setProperty(SHARE_PROPERTY, shares[index]);
        record.managedShare = shares[index];
      } else clearShare(item, record);
    }
    // Map insertion order survives removal, but authored reordering must also
    // drive geometry without replacing or moving the actual Media nodes.
    const previous = [...records.keys()];
    const ordered = items.map(item => [item, records.get(item)]);
    if (items.some((item, index) => item !== previous[index])) geometryKey = "";
    records.clear();
    ordered.forEach(([item, record]) => records.set(item, record));
    const target = collection ?? host;
    if (observedCollection !== target) {
      resizeObserver?.disconnect();
      observedCollection = target;
      observedWidth = -1;
      geometryKey = "";
      resizeObserver?.observe(target);
    }
    if (options.layout !== "equal-height" || options.rowSizing !== "fill") geometryKey = "";
    schedule();
  };
  const Observer = host.ownerDocument.defaultView?.MutationObserver;
  const observer = Observer ? new Observer(sync) : null;
  sync();
  observer?.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ["fit", "ratio", "width", "height", "src", "poster"] });
  host.addEventListener("load", schedule, true);
  host.addEventListener("loadedmetadata", schedule, true);
  window.addEventListener("resize", schedule);
  return {
    update(config = {}) {
      options = normalizeGalleryOptions(config);
      if (options.mediaPlayback !== "hover") playback.stopAll();
      sync();
    },
    destroy() {
      disposed = true;
      playback.destroy();
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.cancelAnimationFrame(frame);
      host.removeEventListener("load", schedule, true);
      host.removeEventListener("loadedmetadata", schedule, true);
      window.removeEventListener("resize", schedule);
      for (const [item, record] of records) restore(item, record);
      records.clear();
    },
  };
}
