import { resolveMotionTiming, observeMotionTiming } from "../../../src/capabilities/motion/timing.mjs";

const square = { x: 28.032653546227777, y: 38.24921824481467, width: 22, height: 22 };
const circle = { cx: 28.466875134716087, cy: 37.87537427899407, r: 13 };
const orbitDocuments = new WeakMap();

/** Translate each upright silhouette around the same centre as PortfolioBrandMark. */
function orbitMotion(cx, cy) {
  const dx = (32 - cx) * 2;
  const dy = (36 - cy) * 2;
  const radius = Math.hypot(dx, dy) / 2;
  return `<animateMotion begin="indefinite" calcMode="paced" fill="remove" restart="always" rotate="0" path="M 0 0 a ${radius} ${radius} 0 1 1 ${dx} ${dy} a ${radius} ${radius} 0 1 1 ${-dx} ${-dy}" />`;
}

// Footer playgrounds replace their lockups. Release motion observers when those
// nodes leave the document, while keeping the shell's single mount idempotent.
function trackOrbit(brand, dispose) {
  const doc = brand.ownerDocument;
  let context = orbitDocuments.get(doc);
  if (!context) {
    const orbits = new Map();
    const observer = new doc.defaultView.MutationObserver(() => {
      for (const [element, cleanup] of orbits) {
        if (element.isConnected) continue;
        cleanup();
        orbits.delete(element);
      }
      if (orbits.size === 0) {
        observer.disconnect();
        orbitDocuments.delete(doc);
      }
    });
    observer.observe(doc.documentElement, { subtree: true, childList: true });
    context = { orbits, observer };
    orbitDocuments.set(doc, context);
  }
  context.orbits.set(brand, dispose);
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
})[character]);

/**
 * Initialize the shared-centre orbit used by every catalog brand lockup.
 *
 * The renderer is intentionally string-based because brands are hydrated in
 * both static previews and live playground rerenders. Keeping the interaction
 * here makes those insertion paths share the same behavior as the catalog
 * shell brand instead of relying on one mount order.
 */
export function initCatalogBrandOrbit(root = document) {
  root.querySelectorAll?.(".catalog-brand, [data-brand-orbit]").forEach((brand) => {
    if (brand.dataset.brandOrbitReady === "true") return;
    const motions = [...brand.querySelectorAll(".catalog-brand__mark animateMotion")];
    if (motions.length === 0 || !motions.every((motion) =>
      typeof motion.beginElement === "function" && typeof motion.endElement === "function",
    )) return;

    const stop = () => motions.forEach((motion) => motion.endElement());
    const play = (event) => {
      if (
        (event.type === "pointerenter" && event.pointerType === "touch") ||
        (event.type === "focusin" && !brand.matches(":focus-visible"))
      ) return;

      // Resolve the full composite on each activation: policy timing can contain
      // calc(), and live speed or preference changes must apply immediately.
      const duration = resolveMotionTiming(brand, "--emphasis-500").duration * 6;
      if (duration <= 0) {
        stop();
        return;
      }
      motions.forEach((motion) => {
        motion.setAttribute("dur", `${duration}ms`);
        motion.beginElement();
      });
    };
    const motionObserver = observeMotionTiming(brand, "--emphasis-500", ({ duration }) => {
      if (duration <= 0) stop();
    });
    brand.addEventListener("pointerenter", play);
    brand.addEventListener("focusin", play);
    brand.dataset.brandOrbitReady = "true";
    trackOrbit(brand, () => {
      brand.removeEventListener("pointerenter", play);
      brand.removeEventListener("focusin", play);
      motionObserver.release();
      stop();
      delete brand.dataset.brandOrbitReady;
    });
  });
}

/** Render the shared nanaOS symbol, optionally without motion for static identity. */
export function renderCatalogBrandMark({ idPrefix = "catalog-brand", animated = true } = {}) {
  const squareId = `${idPrefix}-square`;
  const squareMotion = animated ? orbitMotion(square.x + square.width / 2, square.y + square.height / 2) : "";
  const circleMotion = animated ? orbitMotion(circle.cx, circle.cy) : "";
  const clipId = `${idPrefix}-clip`;
  return `
          <svg class="catalog-brand__mark" viewBox="14.06 23.88 37.37 37.37" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" shape-rendering="geometricPrecision">
            <defs>
              <clipPath id="${escapeHtml(clipId)}"><rect width="${square.width}" height="${square.height}" x="${square.x}" y="${square.y}">${squareMotion}</rect></clipPath>
            </defs>
            <rect class="catalog-brand__shape catalog-brand__shape--square" id="${escapeHtml(squareId)}" data-brand-shape="square" width="${square.width}" height="${square.height}" x="${square.x}" y="${square.y}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">${squareMotion}</rect>
            <g clip-path="url(#${escapeHtml(clipId)})"><circle class="catalog-brand__shape catalog-brand__shape--circle" data-brand-shape="circle" cx="${circle.cx}" cy="${circle.cy}" r="${circle.r}" fill="currentColor">${circleMotion}</circle></g>
            <circle class="catalog-brand__shape catalog-brand__shape--circle" data-brand-shape="circle" cx="${circle.cx}" cy="${circle.cy}" r="${circle.r}" fill="none" stroke="currentColor" stroke-width="2">${circleMotion}</circle>
          </svg>`;
}

// The catalog's own root, wherever a host serves it ("/" in dev, a folder or a
// path in a built site).
const CATALOG_HOME_HREF = new URL("../../", import.meta.url).pathname;

/** Render the reusable nanaOS catalog brand lockup. */
export function renderCatalogBrand({
  className = "catalog-brand",
  href = CATALOG_HOME_HREF,
  ariaLabel = "nanaOS home",
  idPrefix = "catalog-brand",
  name = "nanaOS",
  version = "Design system",
  showVersion = true,
  slot = "",
} = {}) {
  const versionMarkup = showVersion
    ? `<span class="catalog-brand__ver typography-mono-12">${escapeHtml(version)}</span>`
    : "";
  const slotAttribute = slot ? ` slot="${escapeHtml(slot)}"` : "";

  return `
        <a${slotAttribute} class="${escapeHtml(className)}" href="${escapeHtml(href)}" aria-label="${escapeHtml(ariaLabel)}">
          ${renderCatalogBrandMark({ idPrefix })}
          <span class="catalog-brand__lockup">
            <span class="catalog-brand__name typography-label-18">${escapeHtml(name)}</span>
            ${versionMarkup}
          </span>
        </a>`;
}
