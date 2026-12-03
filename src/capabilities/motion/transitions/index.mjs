import { observeMotionTiming, resolveMotionTiming } from "../timing.mjs";
import { MOTION_INTENT_CATEGORIES } from "../policy-values.mjs";
import { transitionPresets, transitionCompositions } from "./presets.mjs";
export { transitionPresets, transitionCompositions };
export { reactiveMotion, createIncrementalTextMotion, createRollingTextMotion } from './reactive.mjs';
export { scrollMotion, createScrollStepMotion } from './scroll-step.mjs';
export { pointerMotion, createPointerLightMotion } from './pointer-light.mjs';
import { sharedTransformTiming, sharedTransformTravel } from './shared-transform.mjs';
export { createSharedTransform, resolveSharedTransformTempo, sharedTransformTiming, sharedTransformTravel } from './shared-transform.mjs';

const activeElements = new WeakMap();
const activeDocuments = new WeakMap();
const layoutMorphs = new WeakMap();
const result = (status, mode = "instant") => ({ status, mode });

function validateElement(element) {
  if (!element?.ownerDocument?.defaultView || typeof element.getBoundingClientRect !== "function") {
    throw new TypeError("A transition needs an element in a browser document.");
  }
}

function settings(options = {}) {
  const { preset = "fade", phase = "enter", direction = "forward", signal, intents = {} } = options;
  if (!Object.hasOwn(transitionPresets, preset)) throw new RangeError(`Unknown transition preset: ${preset}`);
  if (!transitionPresets[preset].phases.includes(phase)) throw new RangeError(`Unsupported ${preset} phase: ${phase}`);
  if (!["forward", "back"].includes(direction)) throw new RangeError(`Unknown transition direction: ${direction}`);
  // A consumer may bind a phase to another public composite intent (for
  // example `rise` with `--enter-300`). Names stay public semantic intents;
  // the policy still resolves them, and no duration or curve is accepted here.
  const overrides = {};
  for (const [key, value] of Object.entries(intents ?? {})) {
    if (!["enter", "exit"].includes(key)) throw new RangeError(`Unknown transition phase override: ${key}`);
    if (typeof value !== "string" || !/^[a-z][a-z0-9-]*$/.test(value)) throw new RangeError(`Invalid motion intent: ${value}`);
    // Overshoot belongs to entrances and loops never time a finite phase: a
    // feedback intent on an exit (a bouncing close) is refused up front.
    const category = MOTION_INTENT_CATEGORIES[value];
    if (category === "loop") throw new RangeError(`A loop intent cannot time a finite phase: --${value}`);
    if (key === "exit" && category === "feedback") throw new RangeError(`A feedback intent cannot time an exit: --${value}`);
    overrides[key] = value;
  }
  return { preset, phase, direction, signal, intents: overrides };
}

const intentFor = (config, phase) => `--${config.intents[phase] ?? transitionPresets[config.preset].intents[phase]}`;

// The stylesheet is the intent registry: an unknown override has no composite
// to resolve, so it is rejected before any state changes instead of playing
// instantly and silently.
function assertIntents(element, config) {
  const style = element.ownerDocument.defaultView.getComputedStyle(element);
  for (const name of Object.values(config.intents)) {
    if (!style.getPropertyValue(`--${name}`).trim()) throw new RangeError(`Unknown motion intent: --${name}`);
  }
}

// A cancelled operation settles promptly, even if an application callback is
// still awaiting data. The callback receives the signal and owns its effects.
function operation(signal, cleanup = () => {}) {
  const abort = new AbortController();
  let settled = false;
  let resolve, reject;
  const finished = new Promise((yes, no) => { resolve = yes; reject = no; });
  const resources = new Set();
  const settle = (value, error) => {
    if (settled) return;
    settled = true;
    signal?.removeEventListener("abort", cancel);
    for (const release of resources) release();
    resources.clear();
    cleanup();
    if (error) reject(error);
    else resolve(value);
  };
  const cancel = () => {
    if (settled) return;
    abort.abort();
    settle(result("cancelled", state.mode));
  };
  const state = {
    mode: "instant", signal: abort.signal, finished, cancel,
    get active() { return !settled; },
    add(release) { if (settled) release(); else resources.add(release); },
    complete(status = "completed") { settle(result(status, state.mode)); },
    fail(error) { settle(null, error); },
  };
  signal?.addEventListener("abort", cancel, { once: true });
  if (signal?.aborted) cancel();
  return state;
}

function own(element, signal) {
  activeElements.get(element)?.cancel();
  let state;
  state = operation(signal, () => {
    if (activeElements.get(element) === state) activeElements.delete(element);
  });
  if (state.active) activeElements.set(element, state);
  if (!element.isConnected) state.cancel();
  const Observer = element.ownerDocument.defaultView.MutationObserver;
  if (state.active && Observer) {
    const observed = new WeakSet();
    const trackRoots = () => {
      for (let root = element.getRootNode?.(); root?.host; root = root.host.getRootNode()) {
        if (observed.has(root)) continue;
        observed.add(root);
        observer.observe(root, { childList: true, subtree: true });
      }
    };
    const observer = new Observer(() => {
      if (!element.isConnected) state.cancel();
      else trackRoots();
    });
    observer.observe(element.ownerDocument.documentElement, { childList: true, subtree: true });
    trackRoots();
    state.add(() => observer.disconnect());
  }
  return state;
}

const handle = state => ({ finished: state.finished, cancel: state.cancel });

function transformedCoordinateSpace(element) {
  const win = element.ownerDocument.defaultView;
  for (let node = element; node; node = node.parentElement ?? node.getRootNode?.().host) {
    const style = win.getComputedStyle(node);
    if (["transform", "translate", "rotate", "scale", "perspective"].some(key => style[key] && style[key] !== "none")
      || (style.zoom && Number.parseFloat(style.zoom) !== 1)) return true;
  }
  return false;
}

function framesFor(element, { preset, phase, direction }) {
  const style = element.ownerDocument.defaultView.getComputedStyle(element);
  const box = element.getBoundingClientRect();
  const token = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
  const zero = token("--spacing-0", "0px");
  const small = token("--spacing-8", zero);
  const inset = token("--spacing-16", zero);
  const negativeInset = `${-(Number.parseFloat(inset) || 0)}px`;
  const backwards = direction === "back";
  const horizontal = style.writingMode === "horizontal-tb" || !style.writingMode;
  const reverseInline = (style.direction === "rtl") !== backwards;
  const positive = horizontal ? `translateX(${inset})` : `translateY(${inset})`;
  const negative = horizontal
    ? `translateX(${negativeInset})`
    : `translateY(${negativeInset})`;
  // Preserve the caller's transform, opacity, filters and clip at both ends.
  // Independent wrapper targets avoid transforming an already moving component.
  const transform = style.transform === "none" ? "" : style.transform || "";
  const base = { opacity: style.opacity || "1", transform: transform || "none" };
  let hidden = { ...base, opacity: 0 };
  if (preset === "rise") {
    // In-place text travels at most half a line, the same live ratio rolling
    // text uses: a status label or a numeral barely moves, while a
    // tile or card still rises the full spacing inset. Both are animation
    // endpoints measured from the element, not distance tokens.
    const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.2 || 0;
    const textLike = lineHeight > 0 && box.height <= lineHeight * 2 + 1;
    const travel = textLike ? Math.min(Number.parseFloat(inset) || 0, lineHeight / 2) : Number.parseFloat(inset) || 0;
    const move = horizontal ? `translateY(${travel}px)`
      : `translateX(${style.writingMode === "vertical-rl" ? -travel : travel}px)`;
    hidden.transform = `${transform} ${move}`.trim();
  }
  if (preset === "slide") hidden.transform = `${transform} ${reverseInline ? negative : positive}`.trim();
  if (preset === "zoom" || preset === "pop") {
    // Dimension ratios come from live geometry and existing spacing; they are
    // animation endpoints, not a new public scale or distance token. Pop starts
    // from the larger inset so its spring overshoot has room to read.
    const distance = Number.parseFloat(preset === "pop" ? inset : small) || 0;
    const scale = Math.max(0, 1 - distance / Math.max(box.width, box.height, distance || 1));
    hidden.transform = `${transform} scale(${scale})`.trim();
  }
  if (preset === "blur") {
    base.filter = style.filter || "none";
    hidden.filter = `${base.filter === "none" ? "" : base.filter} blur(${token("--blur-4", zero)})`.trim();
  }
  if (preset === "reveal") {
    base.clipPath = style.clipPath || "none";
    // Keep any authored complex clip intact; a fade is the safe composition.
    if (base.clipPath === "none") hidden.clipPath = horizontal
      ? reverseInline ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)"
      : reverseInline ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)";
  }
  if (preset === "flip") hidden.transform = `${transform} rotateX(${backwards ? "-" : ""}90deg)`.trim();
  if (preset === "shake") {
    const negativeSmall = token("--spacing-negative-8", zero);
    return [base, { ...base, transform: `${transform} translateX(${negativeSmall})`.trim() },
      { ...base, transform: `${transform} translateX(${small})`.trim() }, base];
  }
  return phase === "exit" ? [base, hidden] : [hidden, base];
}

// Play a finite effect without persisting animation styles or changing any
// semantic state. Completion, interruption, and live preference changes all
// release the animation, observers and abort listeners.
async function play(element, frames, intent, state, hold = false, started) {
  const instant = { animated: false, release() {} };
  if (!state.active) return instant;
  const timing = resolveMotionTiming(element, intent);
  if (!element.isConnected || timing.duration <= 0 || typeof element.animate !== "function") return instant;
  let animation;
  try { animation = element.animate(frames, { ...timing, fill: "both" }); }
  catch { return instant; } // Unsupported geometry/easing keeps the usable baseline.
  state.mode = "animated";
  started?.(animation);
  let done;
  const ended = new Promise(resolve => { done = resolve; });
  let observer;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    observer?.release();
    animation.cancel();
    done();
  };
  state.add(release);
  observer = observeMotionTiming(element, intent, next => {
    if (next.duration > 0) return;
    state.mode = "instant";
    release();
  });
  await Promise.race([Promise.resolve(animation.finished).catch(() => {}), ended]);
  if (!hold) release();
  return { animated: true, release };
}

/** One finite visual effect. Caller owns visibility, focus, ARIA and removal. */
export function animateTransition(element, options = {}) {
  validateElement(element);
  const config = settings(options);
  assertIntents(element, config);
  const state = own(element, config.signal);
  if (state.active) {
    const intent = intentFor(config, config.phase);
    play(element, framesFor(element, config), intent, state).then(
      played => { if (state.active) state.complete(played.animated ? "completed" : "skipped"); },
      error => state.fail(error),
    );
  }
  return handle(state);
}

/**
 * Move a control between a measured anchor (such as a trigger slot) and its
 * own position. enter arrives from the anchor's center with --enter-200; exit folds
 * back into it with --exit-150 and keeps its final frame until the caller
 * removes the control. Reduced motion, detached geometry, or a zero-duration
 * policy settles instantly. Caller owns visibility, inertness, ARIA and removal.
 */
export function fanTransition(element, anchor, options = {}) {
  validateElement(element);
  if (!anchor || typeof anchor.getBoundingClientRect !== "function") throw new TypeError("A fan transition needs an anchor element.");
  const phase = options.phase === "exit" ? "exit" : "enter";
  const intent = phase === "enter" ? "--enter-200" : "--exit-150";
  const state = own(element, options.signal);
  if (!state.active) return handle(state);
  const timing = resolveMotionTiming(element, intent);
  const from = anchor.getBoundingClientRect();
  const to = element.getBoundingClientRect();
  if (!from.width || !to.width || timing.duration <= 0 || typeof element.animate !== "function") {
    state.complete("skipped");
    return handle(state);
  }
  // Measured geometry: the control starts (or ends) centered on the anchor.
  const offset = `translate(${(from.left + from.width / 2 - to.left - to.width / 2).toFixed(2)}px, ${(from.top + from.height / 2 - to.top - to.height / 2).toFixed(2)}px)`;
  const away = { transform: offset, opacity: 0 };
  const home = { transform: "none", opacity: 1 };
  let animation;
  try { animation = element.animate(phase === "enter" ? [away, home] : [home, away], { ...timing, fill: "both" }); }
  catch { state.complete("skipped"); return handle(state); }
  state.mode = "animated";
  const observer = observeMotionTiming(element, intent, next => { if (next.duration <= 0) animation.finish(); });
  state.add(() => observer.release());
  let completed = false;
  // Cancellation drops the frame. Completion settles an enter on natural
  // styles and keeps an exit's final frame until the caller removes the control.
  state.add(() => { if (!completed) animation.cancel(); });
  Promise.resolve(animation.finished).then(() => {
    if (!state.active) return;
    completed = true;
    if (phase === "enter") animation.cancel();
    state.complete();
  }, () => { if (state.active) state.cancel(); });
  return handle(state);
}

const CARRY_SAMPLES = 12;
const CARRY_BOX = ["left", "top", "width", "height"];
const ratio = value => Math.round(value * 1e6) / 1e6;

/**
 * Carry an element from one measured box to another along a soft arc: a chip
 * budding off a value into its row, a file into a folder, an avatar into its
 * assignee slot. The element is the caller's flyer, laid out at `from` inside
 * a positioned ancestor the two boxes share; the helper writes transform only
 * and never touches layout. It lifts one spacing inset on the way, is back to
 * its landing size before it arrives, and decelerates into place with no
 * bounce, timed like the shared transform: `--shared-transform-300` is the
 * floor, `--shared-transform-750` the ceiling, ramped by how far the eye
 * follows it. The landing frame holds until the caller swaps in the real
 * element and removes the flyer, so a handoff never shows a gap: cancel()
 * drops the trip while it runs, and release() lets go of the held landing
 * frame at any time, before or after `finished` settles. Reduced motion, a
 * zero duration or an empty box settles at once.
 */
export function carryTransition(element, from, to, options = {}) {
  validateElement(element);
  for (const [name, box] of [["from", from], ["to", to]]) {
    if (!box || !CARRY_BOX.every(key => Number.isFinite(box[key]))) throw new TypeError(`A carry needs a ${name} box with left, top, width and height.`);
  }
  const state = own(element, options.signal);
  let animation;
  // The held landing frame outlives the operation: the caller removes the
  // flyer or releases it, so release() reaches the animation after completion too.
  const carried = () => ({ ...handle(state), release() { animation?.cancel(); } });
  if (!state.active) return carried();
  const timing = sharedTransformTiming(element, sharedTransformTravel(from, to));
  if (!from.width || !from.height || !to.width || !to.height || timing.duration <= 0 || typeof element.animate !== "function") {
    state.complete("skipped");
    return carried();
  }
  const win = element.ownerDocument.defaultView;
  const lift = options.lift === false ? 0 : Number.parseFloat(win.getComputedStyle(element).getPropertyValue("--spacing-16")) || 0;
  const dx = to.left - from.left, dy = to.top - from.top;
  const sx = to.width / from.width, sy = to.height / from.height;
  // The arc is sampled, so the policy curve times the whole trip while the
  // path stays smooth: the lift peaks midway, the size lands by two thirds.
  const frames = Array.from({ length: CARRY_SAMPLES + 1 }, (_, index) => {
    const t = index / CARRY_SAMPLES;
    const grown = Math.min(1, t / (2 / 3));
    return {
      offset: t, transformOrigin: "0 0",
      transform: `translate(${px(dx * t)}, ${px(dy * t - Math.sin(Math.PI * t) * lift)}) scale(${ratio(1 + (sx - 1) * grown)}, ${ratio(1 + (sy - 1) * grown)})`,
    };
  });
  try { animation = element.animate(frames, { ...timing, fill: "both" }); }
  catch { state.complete("skipped"); return carried(); }
  state.mode = "animated";
  const observer = observeMotionTiming(element, "--shared-transform-300", next => { if (next.duration <= 0) animation.finish(); });
  state.add(() => observer.release());
  let completed = false;
  state.add(() => { if (!completed) animation.cancel(); });
  Promise.resolve(animation.finished).then(() => {
    if (!state.active) return;
    completed = true;
    state.complete();
  }, () => { if (state.active) state.cancel(); });
  return carried();
}

const activeBursts = new WeakMap();
// Spectrum order. Gray stays out of a celebration.
const CONFETTI_HUES = ["rose", "butter", "mint", "sky", "lilac", "peach"];

/**
 * A spectrum confetti burst from an element, for a rare success such as a
 * completed copy. Marks fly up on an even double arc with --emphasis-500, then
 * fall and fade with --exit-200, in a layer the burst owns and removes. They are
 * decoration: hidden from assistive technology and never hit-tested; the
 * caller keeps its own success text and announcement. Reduced motion, a zero
 * duration or a detached element settles at once with nothing drawn.
 */
export function confettiTransition(element, options = {}) {
  validateElement(element);
  const { count = 12, signal } = options;
  if (!Number.isInteger(count) || count < 6 || count > 24) throw new RangeError(`Confetti count must be a whole number from 6 to 24: ${count}`);
  // A new success replaces the burst still falling from the same element.
  activeBursts.get(element)?.cancel();
  let state;
  state = operation(signal, () => {
    if (activeBursts.get(element) === state) activeBursts.delete(element);
  });
  if (!state.active) return handle(state);
  activeBursts.set(element, state);
  const doc = element.ownerDocument;
  const burst = resolveMotionTiming(element, "--emphasis-500");
  const fall = resolveMotionTiming(element, "--exit-200");
  const box = element.getBoundingClientRect();
  if (!element.isConnected || burst.duration <= 0 || !box.width || typeof element.animate !== "function") {
    state.complete("skipped");
    return handle(state);
  }
  // Geometry comes from the element and existing spacing: the marks clear the
  // element by --spacing-32 and fall --spacing-24, endpoints, not new tokens.
  const style = doc.defaultView.getComputedStyle(element);
  const length = name => Number.parseFloat(style.getPropertyValue(name)) || 0;
  const size = length("--spacing-8");
  const reach = Math.max(box.width, box.height) / 2 + length("--spacing-32");
  const drop = length("--spacing-24");
  const centerX = box.left + box.width / 2;
  const centerY = box.top + box.height / 2;

  // A manual popover joins the top layer, so the burst reads above an open
  // Dialog; the inline reset removes the browser's popover box.
  const layer = doc.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.dataset.nanaosConfetti = "";
  const topLayer = typeof layer.showPopover === "function";
  if (topLayer) layer.setAttribute("popover", "manual");
  Object.assign(layer.style, {
    position: "fixed", inset: "0", margin: "0", padding: "0", border: "0",
    inlineSize: "100%", blockSize: "100%", maxInlineSize: "none", maxBlockSize: "none",
    background: "transparent", overflow: "visible", pointerEvents: "none",
    ...(topLayer ? {} : { zIndex: "var(--z-toast)" }),
  });
  const marks = Array.from({ length: count }, (_, index) => {
    const mark = doc.createElement("span");
    const square = Math.floor(index / CONFETTI_HUES.length) % 2 === 0;
    Object.assign(mark.style, {
      position: "absolute",
      insetInlineStart: `${(centerX - size / 2).toFixed(2)}px`,
      insetBlockStart: `${(centerY - size / 2).toFixed(2)}px`,
      inlineSize: `${size}px`,
      blockSize: `${size}px`,
      background: `var(--spectrum-${CONFETTI_HUES[index % CONFETTI_HUES.length]})`,
      borderRadius: square ? "var(--border-radius-2)" : "var(--border-radius-circular)",
      opacity: "0",
    });
    layer.append(mark);
    // An even arc over the element, clear of the text beside it, alternating
    // an outer and an inner radius.
    const angle = (-165 + (index * 150) / (count - 1)) * (Math.PI / 180);
    const distance = index % 2 === 0 ? reach : reach * 0.7;
    const turn = square ? (index % 2 === 0 ? 90 : -90) : 0;
    return {
      mark,
      x: (Math.cos(angle) * distance).toFixed(2),
      y: (Math.sin(angle) * distance).toFixed(2),
      turn,
    };
  });
  (doc.body ?? doc.documentElement).append(layer);
  if (topLayer) {
    try { layer.showPopover(); } catch { /* A detached layer still paints in place. */ }
  }
  state.mode = "animated";
  const animations = new Set();
  state.add(() => {
    for (const animation of animations) animation.cancel();
    if (topLayer) {
      try { layer.hidePopover(); } catch { /* Already hidden. */ }
    }
    layer.remove();
  });
  const observer = observeMotionTiming(element, "--emphasis-500", next => { if (next.duration <= 0) state.cancel(); });
  state.add(() => observer.release());

  const run = (mark, frames, timing) => {
    const animation = mark.animate(frames, { ...timing, fill: "forwards" });
    animations.add(animation);
    return Promise.resolve(animation.finished);
  };
  (async () => {
    // Out on the feedback spring, starting at 0.8 scale: overshoot belongs to the burst.
    await Promise.all(marks.map(({ mark, x, y, turn }) => run(mark, [
      { transform: "translate(0px, 0px) rotate(0deg) scale(0.8)", opacity: 0 },
      { transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(1)`, opacity: 1 },
    ], burst)));
    if (!state.active) return;
    // Then down and away on the exit intent, so the marks never bounce out.
    if (fall.duration > 0) {
      await Promise.all(marks.map(({ mark, x, y, turn }) => run(mark, [
        { transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(1)`, opacity: 1 },
        { transform: `translate(${x}px, ${(Number(y) + drop).toFixed(2)}px) rotate(${turn * 2}deg) scale(1)`, opacity: 0 },
      ], fall)));
    }
    if (state.active) state.complete();
  })().catch(() => { if (state.active) state.cancel(); });
  return handle(state);
}

/** Exit and enter the same host around one abort-aware application update. */
export function swapTransition(element, update, options = {}) {
  validateElement(element);
  if (typeof update !== "function") throw new TypeError("Swap needs an update callback.");
  const config = settings(options);
  if (!transitionPresets[config.preset].phases.includes("exit")) throw new RangeError("Swap needs a preset with enter and exit phases.");
  assertIntents(element, config);
  const state = own(element, config.signal);
  (async () => {
    if (!state.active) return;
    const departure = await play(element, framesFor(element, { ...config, phase: "exit" }), intentFor(config, "exit"), state, true);
    if (!state.active) return;
    if (!element.isConnected) { state.cancel(); return; }
    await update(state.signal);
    if (!state.active) return;
    departure.release();
    await play(element, framesFor(element, { ...config, phase: "enter" }), intentFor(config, "enter"), state);
    if (state.active) state.complete();
  })().catch(error => state.fail(error));
  return handle(state);
}

const lerp = (from, to, progress) => from + (to - from) * progress;
const px = value => `${Math.round(value * 1000) / 1000}px`;
const EDGES = ["left", "top", "width", "height"];
const CORNERS = ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"];
// Enough keyframes for the clipped window to follow its straight path between
// samples; the policy curve still times the whole morph.
const LAYOUT_SAMPLES = 16;

// The rounded surface is the element or the descendant that exactly fills it,
// such as Media's frame. Radii resolve to pixels, clamped as CSS clamps them.
function surfaceRadii(element, box) {
  const win = element.ownerDocument.defaultView;
  const limit = Math.min(box.width, box.height) / 2;
  for (let node = element, depth = 0; node && depth < 4; node = node.firstElementChild, depth++) {
    const rect = node.getBoundingClientRect();
    if (EDGES.some(key => Math.abs(rect[key] - box[key]) > 0.5)) break;
    const style = win.getComputedStyle(node);
    const radii = CORNERS.map(key => {
      const value = style[key].split(" ")[0];
      const length = value.endsWith("%") ? Number.parseFloat(value) / 100 * limit * 2 : Number.parseFloat(value);
      return Math.min(Number.isFinite(length) ? length : 0, limit);
    });
    if (radii.some(Boolean)) return radii;
  }
  return [0, 0, 0, 0];
}

// Visible bounds, including the clipped window of an interrupted morph, so a
// reversal continues from what is on screen.
function layoutBounds(element) {
  const morph = layoutMorphs.get(element);
  const progress = morph?.animation.effect?.getComputedTiming().progress;
  if (Number.isFinite(progress)) return morph.at(progress);
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left, top, width, height, radii: surfaceRadii(element, { left, top, width, height }) };
}

// A same-shape change keeps the plain FLIP. A changed aspect ratio or corner
// scales the committed layout uniformly and crops it to the interpolated
// bounds and radii, like object-fit: cover, so content never stretches. The
// crop holds the edge or center the two boxes share.
function layoutMorph(from, to) {
  const at = progress => ({
    ...Object.fromEntries(EDGES.map(key => [key, lerp(from[key], to[key], progress)])),
    radii: from.radii.map((radius, index) => lerp(radius, to.radii[index], progress)),
  });
  const reshaped = Math.max(Math.abs(from.width - to.width * from.height / to.height), Math.abs(from.height - to.height * from.width / to.width)) > 0.5
    || from.radii.some((radius, index) => Math.abs(radius - to.radii[index]) > 0.5);
  if (!reshaped) return { at, frames: [
    { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`, transformOrigin: "0 0" },
    { transform: "none", transformOrigin: "0 0" },
  ] };
  const anchor = (start, size, end, target) => Math.abs(target - size) < 0.5 ? 0.5
    : Math.min(1, Math.max(0, (start - end) / (target - size)));
  const alignX = anchor(from.left, from.width, to.left, to.width);
  const alignY = anchor(from.top, from.height, to.top, to.height);
  const frame = progress => {
    const box = at(progress);
    const scale = Math.max(box.width / to.width, box.height / to.height);
    const width = box.width / scale, height = box.height / scale;
    const left = alignX * (to.width - width), top = alignY * (to.height - height);
    return {
      offset: progress, transformOrigin: "0 0",
      transform: `translate(${px(box.left - to.left - left * scale)}, ${px(box.top - to.top - top * scale)}) scale(${Math.round(scale * 1e6) / 1e6})`,
      clipPath: `inset(${px(top)} ${px(to.width - left - width)} ${px(to.height - top - height)} ${px(left)} round ${box.radii.map(radius => px(radius / scale)).join(" ")})`,
    };
  };
  return { at, frames: Array.from({ length: LAYOUT_SAMPLES + 1 }, (_, index) => frame(index / LAYOUT_SAMPLES)) };
}

/**
 * FLIP geometry after a caller-owned layout update; never writes inline CSS.
 * Content keeps its proportions: an aspect-ratio or radius change crops the
 * uniformly scaled layout to the interpolated bounds instead of stretching it.
 */
export function layoutTransition(element, update, options = {}) {
  validateElement(element);
  if (typeof update !== "function") throw new TypeError("Layout needs an update callback.");
  const before = layoutBounds(element);
  const state = own(element, options.signal);
  (async () => {
    if (!state.active) return;
    await update(state.signal);
    if (!state.active) return;
    const { left, top, width, height } = element.getBoundingClientRect();
    const after = { left, top, width, height };
    // A transformed/rotated box is not an axis-aligned layout rectangle. Leave
    // it to the owner's geometry rather than undoing its authored transform.
    if (!before.width || !before.height || !after.width || !after.height
      || transformedCoordinateSpace(element)) {
      state.complete("skipped"); return;
    }
    after.radii = surfaceRadii(element, after);
    if (EDGES.every(key => before[key] === after[key]) && before.radii.every((radius, index) => radius === after.radii[index])) {
      state.complete("skipped"); return;
    }
    const morph = layoutMorph(before, after);
    const played = await play(element, morph.frames, "--move-300", state, false, animation => {
      layoutMorphs.set(element, { animation, at: morph.at });
      state.add(() => { if (layoutMorphs.get(element)?.animation === animation) layoutMorphs.delete(element); });
    });
    if (state.active) state.complete(played.animated ? "completed" : "skipped");
  })().catch(error => state.fail(error));
  return handle(state);
}

/**
 * Ordered finite effects; content stays accessible throughout the sequence.
 * Each element starts when the previous one reaches the midpoint of its own
 * intent, so a group settles in about half the serial time while keeping the
 * authored order. The offset is a ratio of the item's resolved timing, not a
 * stagger token; `overlap: false` restores strictly serial playback.
 */
export function sequenceTransition(elements, options = {}) {
  const targets = [...elements];
  targets.forEach(validateElement);
  const config = settings(options);
  const overlap = options.overlap !== false;
  const state = operation(config.signal);
  (async () => {
    const waiting = new Map();
    if (config.phase === "enter") {
      for (const element of targets.slice(1)) {
        if (!state.active) return;
        if (waiting.has(element) || !element.isConnected || typeof element.animate !== "function") continue;
        assertIntents(element, config);
        const intent = intentFor(config, config.phase);
        if (resolveMotionTiming(element, intent).duration <= 0) continue;
        const held = own(element, state.signal);
        const release = () => held.complete();
        state.add(held.cancel);
        try {
          // Hold the entrance's first frame without introducing another clock.
          // Release it before playback reads the element's authored baseline.
          const first = framesFor(element, config)[0];
          const animation = element.animate([first, first], { duration: 0, fill: "both" });
          held.add(() => animation.cancel());
          const timing = observeMotionTiming(element, intent, next => { if (next.duration <= 0) release(); });
          held.add(() => timing.release());
          waiting.set(element, release);
          void held.finished.then(value => {
            waiting.delete(element);
            if (value.status === "cancelled" && state.active) state.cancel();
          });
        } catch {
          release(); // Unsupported WAAPI keeps the committed baseline visible.
        }
      }
    }
    const pending = [];
    for (const [index, element] of targets.entries()) {
      if (!state.active) return;
      waiting.get(element)?.();
      const child = animateTransition(element, { ...config, signal: state.signal });
      state.add(child.cancel);
      pending.push(child.finished);
      const last = index === targets.length - 1;
      let midpoint = null;
      if (overlap && !last) {
        const timing = resolveMotionTiming(element, intentFor(config, config.phase));
        if (timing.duration > 0) midpoint = new Promise(resolve => {
          const timer = setTimeout(resolve, timing.duration / 2);
          state.add(() => clearTimeout(timer));
        });
      }
      const value = await (midpoint ? Promise.race([midpoint, child.finished]) : child.finished);
      if (!state.active) return;
      if (value?.status === "cancelled") { state.cancel(); return; }
      if (value?.mode === "animated") state.mode = "animated";
    }
    const values = await Promise.all(pending);
    if (!state.active) return;
    if (values.some(value => value.status === "cancelled")) { state.cancel(); return; }
    if (values.some(value => value.mode === "animated")) state.mode = "animated";
    state.complete(targets.length ? "completed" : "skipped");
  })().catch(error => state.fail(error));
  return handle(state);
}

// How long a view transition's animations may wait for the page to draw
// frames in a row, how close two frames must be to count as in a row (three
// frames at 60Hz), and how long a page that draws no frame at all is waited
// for.
const VIEW_TRANSITION_HOLD_LIMIT = 300;
const VIEW_TRANSITION_STEADY_FRAME = 50;
const VIEW_TRANSITION_HOLD_WITHOUT_FRAMES = 1000;

// The browser starts a view transition's animations when it activates the
// transition, and the frames right after that are the slowest the page draws:
// everything the update deferred (frame callbacks, observers, scroll and
// resize handlers, the first paint of the new page) lands in them. A browser
// that runs these animations on the main thread (WebKit) takes that time out
// of the animation. On an iPhone the first frame drawn was 100 to 270ms into a
// 550ms morph, and on a decelerating curve that is 55% to 93% of the distance:
// the card stood still and then the page was there (iOS 27.2, 2026-11-10).
// So the animations wait at their first frame until the page draws
// two frames in a row, or the limit passes, and then run in full. The old view
// stays on screen while they wait, as it does while the update runs. They are
// let go inside a frame callback: WebKit starts a played animation on the
// time of the frame it drew last, so play() from a timer on a busy page took
// 240ms out of the animation again (the return to a home page, 5.8.3).
function holdUntilDrawn(document) {
  const view = document.defaultView;
  const root = document.documentElement;
  if (typeof document.getAnimations !== "function" || typeof view?.requestAnimationFrame !== "function") return () => {};
  const animations = document.getAnimations().filter(animation =>
    animation.effect?.target === root && animation.effect.pseudoElement?.startsWith("::view-transition"));
  if (!animations.length) return () => {};
  for (const animation of animations) {
    try { animation.pause(); animation.currentTime = 0; } catch { /* This one runs unheld. */ }
  }
  let held = true;
  let frames = 0;
  let first = null;
  let previous = null;
  let frame = 0;
  let withoutFrames = 0;
  const release = () => {
    if (!held) return;
    held = false;
    view.clearTimeout(withoutFrames);
    view.cancelAnimationFrame(frame);
    for (const animation of animations) {
      try { if (animation.playState === "paused") animation.play(); } catch { /* Its pseudo-element is gone. */ }
    }
  };
  const drawn = now => {
    if (!held) return;
    // The first frame carries the deferred work, so it never counts as steady.
    if (first === null) first = now;
    const steady = previous !== null && now - previous <= VIEW_TRANSITION_STEADY_FRAME;
    previous = now;
    if (++frames >= 2 && (steady || now - first >= VIEW_TRANSITION_HOLD_LIMIT)) release();
    else frame = view.requestAnimationFrame(drawn);
  };
  // A hidden page draws no frames; this lets its transition end.
  withoutFrames = view.setTimeout(release, VIEW_TRANSITION_HOLD_WITHOUT_FRAMES);
  frame = view.requestAnimationFrame(drawn);
  return release;
}

/** Browser snapshot lifecycle shared by arbitrary views and Page Transition. */
export function viewTransition(update, options = {}) {
  if (typeof update !== "function") throw new TypeError("View Transition needs an update callback.");
  const document = options.document ?? globalThis.document;
  if (!document?.documentElement) throw new TypeError("View Transition needs a document.");
  // Declared transition types let stylesheets select direction through
  // `:active-view-transition-type()`; browsers without typed transitions run
  // the same update with the untyped lifecycle.
  const types = Array.isArray(options.types) ? options.types.filter(type => typeof type === "string" && type) : [];
  activeDocuments.get(document)?.cancel();
  let state;
  state = operation(options.signal, () => {
    if (activeDocuments.get(document) === state) activeDocuments.delete(document);
  });
  if (state.active) activeDocuments.set(document, state);
  let transition;
  let skipRequested = false;
  const skip = () => {
    skipRequested = true;
    state.mode = "instant";
    try { transition?.skipTransition(); } catch { /* Already settled. */ }
  };
  state.add(skip);
  (async () => {
    if (!state.active) return;
    let updated = false;
    const commit = async () => {
      if (!state.active || updated) return;
      updated = true;
      await update(state.signal);
    };
    const root = document.documentElement;
    const timing = resolveMotionTiming(root, "--view-transition-300");
    if (typeof document.startViewTransition !== "function" || timing.duration <= 0 || skipRequested) {
      await commit();
    } else {
      const attribute = "data-nanaos-transition-view";
      const previous = root.getAttribute(attribute);
      root.setAttribute(attribute, "");
      state.add(() => {
        if (previous === null) root.removeAttribute(attribute);
        else root.setAttribute(attribute, previous);
      });
      const ViewTransitionClass = document.defaultView?.ViewTransition;
      const typed = types.length > 0 && typeof ViewTransitionClass === "function" && "types" in ViewTransitionClass.prototype;
      try { transition = typed ? document.startViewTransition({ update: commit, types }) : document.startViewTransition(commit); }
      catch (error) { if (updated) throw error; await commit(); }
      if (transition) {
        state.mode = skipRequested ? "instant" : "animated";
        const ready = Promise.resolve(transition.ready).then(() => true, () => false);
        const finished = Promise.resolve(transition.finished);
        finished.catch(() => {});
        if (skipRequested || !state.active) skip();
        const observer = observeMotionTiming(root, "--view-transition-300", next => { if (next.duration <= 0) skip(); });
        state.add(() => observer.release());
        await transition.updateCallbackDone;
        // Animated: its animations wait for the page to draw (holdUntilDrawn).
        if (await ready) state.add(holdUntilDrawn(document));
        else state.mode = "instant";
        await finished;
      }
    }
    if (state.active) state.complete();
  })().catch(error => state.fail(error));
  return { ...handle(state), skip };
}
