import { resolveMotionTiming } from "../timing.mjs";
import { viewTransition } from "./index.mjs";

// =============================================================================
// Shared transform: the Motion capability behind a card becoming its page.
//
// Same-document card-to-detail transitions with destination readiness,
// reversible shared media and text, and an optional detail background that
// grows with the media in one tempo. The Feature Card pattern is the card
// that carries this transition's slot markers; any card or row that marks the
// same slots (hero, surface, title, label, year, meta, description, tags) can
// use the runtime.
//
// Bundled copies of this module (the Feature Card element, a product bundle)
// and the source module may coexist. The Document carries its running
// operation under a global symbol, so a run from any copy cancels the one
// already in progress.
// =============================================================================
const ACTIVE_OPERATION = Symbol.for("nanaos.page-transition.operation.v1");
const SLOT_ATTRIBUTE = "data-transition-slot";
const ROOT_ATTRIBUTE = "data-page-transition-root";
const PHASE_ATTRIBUTE = "data-nanaos-page-transition";
const SLOTS = new Set(["hero", "surface", "title", "label", "year", "meta", "description", "tags"]);
// This bounds product readiness, not animation timing. Motion always resolves
// existing semantic intents through the shared browser-backed capability.
const DEFAULT_TIMEOUT = 10000;

function abortError(message) {
  const error = new Error(message);
  error.name = "AbortError";
  return error;
}

function assertActive(operation) {
  if (operation.abort.signal.aborted) throw operation.abort.signal.reason;
}

function waitFor(value, operation) {
  const signal = operation.abort.signal;
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    const abort = () => { signal.removeEventListener("abort", abort); reject(signal.reason); };
    signal.addEventListener("abort", abort, { once: true });
    Promise.resolve(value).then(
      result => { signal.removeEventListener("abort", abort); resolve(result); },
      error => { signal.removeEventListener("abort", abort); reject(error); },
    );
  });
}

function visible(element, root, document, hitTest) {
  if (!element?.isConnected || element.ownerDocument !== document) return false;
  const box = element.getBoundingClientRect();
  const window = document.defaultView;
  if (!window || !box.width || !box.height || box.bottom <= 0 || box.right <= 0
    || box.top >= window.innerHeight || box.left >= window.innerWidth) return false;
  const style = window.getComputedStyle(element);
  if (style.display === "none" || ["hidden", "collapse"].includes(style.visibility)
    || style.opacity === "0" || element.getClientRects?.().length === 0) return false;
  // Rendering is suppressed inside the native update callback. Hit testing can
  // still expose the old snapshot, so incoming parts use final layout geometry.
  if (!hitTest) return true;
  const hit = document.elementFromPoint(
    Math.min(Math.max(box.left + box.width / 2, 0), window.innerWidth - 1),
    Math.min(Math.max(box.top + box.height / 2, 0), window.innerHeight - 1),
  );
  // A product may use a sibling link as the selected card's whole hit area.
  return !!hit && root.contains(hit);
}

function owns(element, root) {
  for (let node = element; node && node !== root; node = node.parentElement) {
    if (node.hasAttribute(ROOT_ATTRIBUTE)) return false;
  }
  return root.contains(element);
}

function parts(root, document, { allowed, backdrop = false, hitTest = true } = {}) {
  if (!root || root.ownerDocument !== document || !root.isConnected) return [];
  const candidates = [root, ...root.querySelectorAll(`[${SLOT_ATTRIBUTE}]`)];
  const used = new Set();
  const elements = new Set();
  const selected = [];
  for (const candidate of candidates) {
    const slot = candidate.getAttribute(SLOT_ATTRIBUTE);
    if (!SLOTS.has(slot) || used.has(slot) || !owns(candidate, root)) continue;
    if (slot === "surface" && (!backdrop || !candidate.hasAttribute("data-transition-backdrop"))) continue;
    if (allowed && !allowed.has(slot) && !(slot === "surface" && allowed.has("hero"))) continue;
    let element = candidate;
    // Older product markup may mark the image itself. Include the public
    // scrim host in that snapshot so its pseudo-element cannot fall behind it.
    if (slot === "hero") {
      const scrim = candidate.closest('[data-media-treatment="scrim"]');
      if (scrim && root.contains(scrim) && owns(scrim, root)
        && !scrim.hasAttribute("data-transition-backdrop")) element = scrim;
    }
    if (elements.has(element) || !visible(element, root, document, hitTest)) continue;
    used.add(slot);
    elements.add(element);
    selected.push({ element, slot });
  }
  return used.has("hero") ? selected : selected.filter(part => part.slot !== "surface");
}

function slotElement(selected, slot) {
  return selected.find(entry => entry.slot === slot)?.element ?? null;
}

// The browser snaps each captured group to device pixels, so a measured media
// box can differ from the hero's group by a fraction of a pixel. The detail
// background meets the card's media box tucked this far inside it, so it never
// shows a hairline beside the hero or doubles the hero's antialiased corner.
const SURFACE_TUCK = 1;

// The detail background grows from a measured rectangle, so the part and its
// ancestors may only translate or scale. A rotated, skewed, or 3D-transformed
// source has a bounding box larger than its painted shape; such a part still
// morphs on its own, and the background arrives with the page instead.
function planar(element) {
  const document = element.ownerDocument;
  for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
    const style = document.defaultView.getComputedStyle(node);
    // The individual rotate property is not part of the computed transform.
    if (style.rotate && style.rotate !== "none") return false;
    if (!style.transform || style.transform === "none") continue;
    const values = style.transform.match(/^matrix\(([^)]+)\)$/)?.[1].split(",").map(Number);
    if (!values || values[1] !== 0 || values[2] !== 0) return false;
  }
  return true;
}

function boxOf(element, tuck = 0) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left: left + tuck, top: top + tuck, width: Math.max(0, width - tuck * 2), height: Math.max(0, height - tuck * 2) };
}

// How far the eye follows a shared picture between its two surfaces: its
// centre's displacement plus half its growth, in CSS pixels.
export function sharedTransformTravel(from, to) {
  const centre = box => [box.left + box.width / 2, box.top + box.height / 2];
  const diagonal = box => Math.hypot(box.width, box.height);
  const [fromX, fromY] = centre(from);
  const [toX, toY] = centre(to);
  return Math.hypot(toX - fromX, toY - fromY) + Math.abs(diagonal(to) - diagonal(from)) / 2;
}

// The policy's shared-transform tempo: the --shared-transform-300 floor and
// --shared-transform-750 ceiling, the --shared-transform-ramp and its
// --shared-transform-ramp-rate, every part already scaled by the app speed
// factor and zeroed under reduced motion. Each read resolves a token through
// the browser's style engine, so a run reads them once, on the settled page
// it leaves, never inside its update: there the destination has just been
// inserted, and every read would recalculate the style of the whole new page.
export function resolveSharedTransformTempo(root) {
  const floor = resolveMotionTiming(root, "--shared-transform-300");
  if (!(floor.duration > 0)) return { floor, ceiling: 0, ramp: 0, rate: 0 };
  const ceiling = resolveMotionTiming(root, "--shared-transform-750").duration;
  const style = root.ownerDocument.defaultView.getComputedStyle(root);
  const factor = Number.parseFloat(style.getPropertyValue("--_motion-speed-factor")) || 1;
  const rate = (Number.parseFloat(style.getPropertyValue("--shared-transform-ramp-rate")) || 0) * factor;
  const ramp = resolveMotionTiming(root, "--shared-transform-ramp").duration;
  return { floor, ceiling, ramp, rate };
}

// The shared transform's tempo for one run: the floor ramped by the picture's
// travel up to the ceiling. A run without a measurable travel keeps the floor.
// The same tempo serves both directions, so a return reads as the opening
// played backwards. Pass the tempo resolved before the update; without one it
// is read here.
export function sharedTransformTiming(root, travel = null, tempo = resolveSharedTransformTempo(root)) {
  const { floor, ceiling, ramp, rate } = tempo;
  if (!(floor.duration > 0)) return { duration: 0, easing: "linear" };
  if (!(travel > 0)) return floor;
  const duration = Math.min(Math.max(floor.duration, ramp + rate * travel), Math.max(floor.duration, ceiling));
  return { duration: Math.round(duration), easing: floor.easing };
}

// Corner radii of a shared part's painted shape, as physical pixel endpoints.
function radiusOf(shape) {
  if (!shape) return "0px";
  const document = shape.ownerDocument;
  const bounds = shape.getBoundingClientRect();
  const corners = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"];
  const radii = corners.map(() => [0, 0]);
  const length = (value, size) => {
    const amount = Number.parseFloat(value);
    return Number.isFinite(amount) ? Math.max(0, value.endsWith("%") ? amount * size / 100 : amount) : 0;
  };
  // A zero-radius picture can sit inside a rounded overflow clip. Only an
  // ancestor describing the same painted box contributes to this part's shape;
  // a larger card or page container must not lend it unrelated corner radii.
  for (let node = shape; node && node !== document.documentElement; node = node.parentElement) {
    const box = node.getBoundingClientRect();
    if (!["left", "top", "right", "bottom"].every(edge => Math.abs(box[edge] - bounds[edge]) <= 1)) continue;
    const style = document.defaultView.getComputedStyle(node);
    const clips = [style.overflow, style.overflowX, style.overflowY].some(value => ["hidden", "clip", "scroll", "auto"].includes(value));
    if (node !== shape && !clips) continue;
    corners.forEach((corner, index) => {
      const [horizontal = "0px", vertical = horizontal] = (style[`border${corner}Radius`] || "0px").trim().split(/\s+/);
      radii[index][0] = Math.max(radii[index][0], length(horizontal, box.width));
      radii[index][1] = Math.max(radii[index][1], length(vertical, box.height));
    });
  }
  const pixels = axis => radii.map(radius => `${Math.round(radius[axis] * 100) / 100}px`).join(" ");
  return `${pixels(0)} / ${pixels(1)}`;
}

function selector(element, document) {
  const path = [];
  for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
    let index = 1;
    for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) index++;
    path.unshift(`:nth-child(${index})`);
  }
  return path.length ? `:root>${path.join(">")}` : ":root";
}

// `card` is the list-side media box and `hero`/`surface` are [from, to] radius
// endpoints. The detail background has a snapshot on one side only, so the
// browser cannot morph its geometry; its card-side endpoint is supplied here.
// `duration` is the run's travel-ramped tempo in milliseconds, read by the
// pattern's stylesheet ahead of the intent's own duration.
function snapshotStyles(operation, selected, { card, hero, surface, duration }) {
  const document = operation.document;
  if (!operation.style) {
    operation.style = document.createElement("style");
    document.head.append(operation.style);
  }
  const pixels = value => `${Math.round(value * 100) / 100}px`;
  // A temporary stylesheet suppresses every unrelated light-DOM name without
  // mutating authored inline styles, including names used by gallery filters.
  operation.style.textContent = ":root *{view-transition-name:none!important}"
    + selected.map(({ element, slot }) => `${selector(element, document)}{view-transition-name:nanaos-page-${slot}!important}`).join("")
    + `:root{--_page-transition-hero-radius-from:${hero[0]};--_page-transition-hero-radius-to:${hero[1]};`
    + `--_page-transition-surface-radius-from:${surface[0]};--_page-transition-surface-radius-to:${surface[1]}`
    + (card
      ? `;--_page-transition-card-x:${pixels(card.left)};--_page-transition-card-y:${pixels(card.top)}`
        + `;--_page-transition-card-width:${pixels(card.width)};--_page-transition-card-height:${pixels(card.height)}`
      : "")
    + (Number.isFinite(duration) ? `;--_page-transition-duration:${Math.round(duration)}ms` : "")
    + "}";
}

function reduced(document) {
  const root = document?.documentElement;
  return !root || ["reduced", "none"].includes(root.getAttribute("data-motion-preference"))
    || !!document.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Coordinate same-document rendering with a shared-element transition. The
 * product supplies route/history/data readiness; this controller never
 * intercepts links, fetches routes, persists list state, or changes a URL.
 */
export function createSharedTransform(options = {}) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new RangeError("Page Transition timeoutMs must be a positive finite number.");
  let active = null;
  let destroyed = false;

  function cleanup(operation) {
    if (operation.cleaned) return;
    operation.cleaned = true;
    clearTimeout(operation.timeout);
    operation.style?.remove();
    if (operation.phaseApplied) {
      const root = operation.document.documentElement;
      if (operation.previousPhase === null) root.removeAttribute(PHASE_ATTRIBUTE);
      else root.setAttribute(PHASE_ATTRIBUTE, operation.previousPhase);
    }
    if (operation.document?.[ACTIVE_OPERATION] === operation) delete operation.document[ACTIVE_OPERATION];
    if (active === operation) active = null;
  }

  function cancelOperation(operation, reason = "cancelled") {
    if (!operation || operation.abort.signal.aborted) return;
    operation.reason = reason;
    operation.abort.abort(abortError(reason === "timeout" ? "Page Transition readiness timed out." : "Page Transition was cancelled."));
    try { operation.transition?.skipTransition(); } catch { /* Already settled. */ }
    cleanup(operation);
  }

  async function run(request) {
    if (destroyed) return { status: "cancelled", mode: "instant" };
    if (!request || !["forward", "back"].includes(request.direction)
      || typeof request.commit !== "function" || typeof request.destination !== "function") {
      throw new TypeError("Page Transition needs direction, commit, and destination.");
    }
    const document = options.document ?? request.source?.ownerDocument ?? globalThis.document ?? null;
    if (request.source && request.source.ownerDocument !== document) throw new TypeError("Page Transition source must belong to its document.");
    cancelOperation(active);
    document?.[ACTIVE_OPERATION]?.cancel();
    const operation = {
      document, abort: new AbortController(), cleaned: false, reason: "cancelled", mode: "instant",
      cancel: () => cancelOperation(operation),
    };
    active = operation;
    if (document) document[ACTIVE_OPERATION] = operation;
    operation.timeout = setTimeout(() => cancelOperation(operation, "timeout"), timeoutMs);
    try {
      const prepared = await waitFor(request.prepare?.(operation.abort.signal), operation);
      assertActive(operation);
      const root = document?.documentElement;
      // Read on the page being left, while its style is settled.
      const tempo = root ? resolveSharedTransformTempo(root) : null;
      const animate = !!document?.startViewTransition && !reduced(document) && (tempo?.floor.duration ?? 0) > 0;
      const forward = request.direction === "forward";
      let source = [];
      let sourceCard = null;
      let sourceBox = null;
      let sourceRadius = "0px";
      let sourceSurfaceRadius = "0px";
      if (animate) {
        source = parts(request.source, document, { backdrop: !forward });
        const sourceHero = slotElement(source, "hero");
        sourceBox = sourceHero ? boxOf(sourceHero) : null;
        sourceRadius = radiusOf(sourceHero);
        sourceSurfaceRadius = radiusOf(slotElement(source, "surface"));
        // Opening starts from the card's media box; returning measures it on arrival.
        sourceCard = forward && sourceHero && planar(sourceHero) ? boxOf(sourceHero, SURFACE_TUCK) : null;
        operation.previousPhase = root.getAttribute(PHASE_ATTRIBUTE);
        operation.phaseApplied = true;
        root.setAttribute(PHASE_ATTRIBUTE, request.direction);
        snapshotStyles(operation, source, { card: sourceCard, hero: [sourceRadius, sourceRadius], surface: [sourceRadius, sourceSurfaceRadius] });
      }
      const allowed = new Set(source.map(part => part.slot));
      const update = async () => {
        assertActive(operation);
        await waitFor(request.commit(prepared, operation.abort.signal), operation);
        assertActive(operation);
        await waitFor(request.ready?.(operation.abort.signal), operation);
        assertActive(operation);
        if (animate) {
          const destination = request.destination();
          const selected = parts(destination, document, { allowed, backdrop: forward && !!sourceCard, hitTest: false });
          const destinationHero = slotElement(selected, "hero");
          const destinationRadius = radiusOf(destinationHero);
          // The shared media and the detail background move as one container on
          // the same intent: no stage waits for another, so there is one tempo,
          // ramped by how far the picture travels between its two surfaces.
          const timing = sharedTransformTiming(root, sourceBox && destinationHero ? sharedTransformTravel(sourceBox, boxOf(destinationHero)) : null, tempo);
          snapshotStyles(operation, selected, {
            card: forward ? sourceCard : destinationHero && planar(destinationHero) ? boxOf(destinationHero, SURFACE_TUCK) : null,
            hero: [sourceRadius, destinationRadius],
            surface: forward ? [sourceRadius, radiusOf(slotElement(selected, "surface"))] : [sourceSurfaceRadius, destinationRadius],
            duration: timing.duration,
          });
        }
      };
      if (animate) {
        const transition = viewTransition(update, { document, signal: operation.abort.signal, types: [request.direction] });
        operation.transition = { skipTransition: transition.skip };
        const settled = await waitFor(transition.finished, operation);
        operation.mode = settled.mode;
        if (settled.status === "cancelled") cancelOperation(operation);
      } else await update();
      assertActive(operation);
      const focus = request.focus?.();
      if (focus?.isConnected && focus.ownerDocument === document) focus.focus?.({ preventScroll: true });
      return { status: "finished", mode: operation.mode };
    } catch (error) {
      if (operation.abort.signal.aborted) return { status: operation.reason, mode: operation.mode };
      throw error;
    } finally { cleanup(operation); }
  }

  return {
    run,
    cancel() { cancelOperation(active); },
    destroy() { destroyed = true; cancelOperation(active); },
  };
}
