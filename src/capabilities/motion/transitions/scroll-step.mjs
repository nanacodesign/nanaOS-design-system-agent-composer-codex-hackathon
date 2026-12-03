import { observeMotionTiming, resolveMotionTiming } from '../timing.mjs';
import { MOTION_INTENT_CATEGORIES } from '../policy-values.mjs';

// Scroll stepping moves a scroller exactly one authored stop per wheel push
// or key press. The consumer owns the scroller, its stops (measured from its
// own layout), its native scroll-snap CSS, and every navigation state; this
// controller owns only the gesture decision and the settling movement.
//
// Timing is the policy's and scales with distance, exactly as
// nanacodesign.com settles: a step lasts `--scroll-step-ramp` plus
// `--scroll-step-ramp-rate` milliseconds per pixel travelled, never shorter
// than `--scroll-step-420` nor longer than `--scroll-step-1000`. A hop within one
// scrollport eases out on `--scroll-step-420`'s curve; a journey across more than
// one eases in and out on `--scroll-step-1000`'s. Native snapping is switched
// off through `data-motion-scroll-step="animating"` while the controller
// drives the position, so the two never fight.
//
// The wheel model is the part that is easy to get wrong. A trackpad flick
// keeps sending momentum samples for a second or more. Swallowing input until
// it is quiet swallows the reader's next push; reacting to every large sample
// sends a strong flick three stops down. So one push is one step, nothing
// queues behind a running step, and a new push is recognised by what momentum
// cannot do: pause (touching the pad ends macOS momentum, so a new push
// starts after a gap), reverse, or speed up again after the tail has decayed.
// Speed is measured over a 100ms window rather than per sample, because
// browsers merge momentum samples whenever a frame runs long and a merged pair
// would otherwise look like a new push.

export const scrollMotion = Object.freeze({
  step: Object.freeze({
    label: 'Scroll step',
    export: 'createScrollStepMotion',
    source: 'src/capabilities/motion/transitions/scroll-step.mjs',
    intents: Object.freeze({ step: 'scroll-step-420', travel: 'scroll-step-1000' }),
    description: 'Move a scroller exactly one authored stop per wheel push or key press. Momentum never adds a second step; the step lasts the ramp origin plus the ramp rate per pixel, between the two intents, and a journey longer than the scrollport eases in and out.',
  }),
});

export const SCROLL_STEP_TOLERANCE_PX = 12;
/** No wheel sample for this long means the next one starts a new push. */
export const SCROLL_STEP_GAP_MS = 100;
/** Wheel speed is the distance covered over this window, immune to merged samples. */
export const SCROLL_STEP_WINDOW_MS = 100;
/** A push must cover at least this many pixels per window to count as one. */
export const SCROLL_STEP_PUSH_PX = 60;

const result = (status, mode = 'instant') => ({ status, mode });

/** The next stop past `position` in `direction`, ignoring the one already under the reader. */
export function nextScrollStop(position, direction, stops, tolerance = SCROLL_STEP_TOLERANCE_PX) {
  if (!direction || !stops.length || !Number.isFinite(position)) return null;
  if (direction > 0) return stops.find(stop => stop > position + tolerance) ?? null;
  for (let index = stops.length - 1; index >= 0; index--) {
    if (stops[index] < position - tolerance) return stops[index];
  }
  return null;
}

/** Sorted, de-duplicated and clamped to what the scroller can reach. */
export function normalizeScrollStops(stops, maxScroll) {
  const seen = [];
  for (const stop of stops.map(stop => Math.min(Math.max(0, stop), Math.max(0, maxScroll))).sort((a, b) => a - b)) {
    if (!seen.length || stop - seen[seen.length - 1] > 1) seen.push(stop);
  }
  return seen;
}

/**
 * Classify one wheel sample against the push it belongs to. `settled` is true
 * when no step is animating. Pure, so the decision can be tested without a DOM.
 */
export function scrollWheelIntent(gesture, delta, now, settled) {
  const direction = Math.sign(delta);
  const magnitude = Math.abs(delta);
  const start = reason => ({
    gesture: { direction, lastAt: now, samples: [{ t: now, d: magnitude }], peak: magnitude, floor: magnitude },
    fire: true,
    reason,
  });
  if (!gesture || now - gesture.lastAt > SCROLL_STEP_GAP_MS) return start('fresh');
  // Momentum never reverses; a reversal is the reader changing their mind.
  if (direction !== gesture.direction) {
    if (magnitude >= 4) return start('reverse');
    return { gesture: { ...gesture, lastAt: now }, fire: false, reason: null };
  }
  const samples = [...gesture.samples.filter(sample => sample.t > now - SCROLL_STEP_WINDOW_MS), { t: now, d: magnitude }];
  const speed = samples.reduce((sum, sample) => sum + sample.d, 0);
  const peak = Math.max(gesture.peak, speed);
  const floor = speed > gesture.peak ? speed : Math.min(gesture.floor, speed);
  // A tail that has lost half its speed and then triples it again is a new push.
  const reflick = settled && floor < peak * 0.5 && speed >= SCROLL_STEP_PUSH_PX && speed >= floor * 3;
  if (reflick) return start('reflick');
  return { gesture: { direction, lastAt: now, samples, peak, floor }, fire: false, reason: null };
}

/**
 * The axis and travel of one wheel sample, or null when the controller does
 * not step on it. A push mostly along the page is a block push. With `inline`
 * (content that travels sideways), a push mostly sideways (a trackpad swipe,
 * a tilt wheel) and Shift+wheel are inline pushes, rightward forward, because
 * a reader swipes the way the scenes move. Pure, so it is testable without a DOM.
 */
export function scrollWheelAxis(event, inline = false) {
  const x = Number(event.deltaX) || 0;
  const y = Number(event.deltaY) || 0;
  // Browsers turn Shift+wheel sideways, some only partly; either way it is sideways.
  if (event.shiftKey) return inline && (x || y) ? { axis: 'inline', delta: x || y } : null;
  if (Math.abs(y) > Math.abs(x)) return { axis: 'block', delta: y };
  return inline && x ? { axis: 'inline', delta: x } : null;
}

/** Line and page deltas in pixels, so every threshold reads in one unit. */
export function wheelDeltaPixels(delta, deltaMode, viewport) {
  if (deltaMode === 1) return delta * 16;
  if (deltaMode === 2) return delta * viewport;
  return delta;
}

// The policy hands back a CSS timing function; the scroll position is the one
// property no CSS transition or WAAPI keyframe can drive, so the curve is
// evaluated here per frame instead. Every authored primitive is a
// cubic-bezier; keywords and linear() are covered for completeness.
const KEYWORD_CURVES = {
  linear: null,
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

function cubicBezier(x1, y1, x2, y2) {
  const sample = (a, b, t) => (((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t + 3 * a) * t;
  const slope = (a, b, t) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a;
  return progress => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    let t = progress;
    for (let iteration = 0; iteration < 8; iteration++) {
      const x = sample(x1, x2, t) - progress;
      const derivative = slope(x1, x2, t);
      if (Math.abs(x) < 1e-5 || derivative === 0) break;
      t -= x / derivative;
    }
    return sample(y1, y2, Math.min(1, Math.max(0, t)));
  };
}

function piecewiseLinear(definition) {
  const stops = [];
  for (const part of definition.split(',')) {
    const [value, ...percents] = part.trim().split(/\s+/);
    const output = Number.parseFloat(value);
    if (!Number.isFinite(output)) continue;
    const inputs = percents.map(percent => Number.parseFloat(percent) / 100).filter(Number.isFinite);
    if (!inputs.length) stops.push({ input: null, output });
    for (const input of inputs) stops.push({ input, output });
  }
  if (stops.length < 2) return null;
  if (stops[0].input === null) stops[0].input = 0;
  if (stops[stops.length - 1].input === null) stops[stops.length - 1].input = 1;
  for (let index = 1; index < stops.length - 1; index++) {
    if (stops[index].input !== null) continue;
    let end = index + 1;
    while (stops[end].input === null) end++;
    const span = (stops[end].input - stops[index - 1].input) / (end - index + 1);
    stops[index].input = stops[index - 1].input + span;
  }
  return progress => {
    if (progress <= stops[0].input) return stops[0].output;
    for (let index = 1; index < stops.length; index++) {
      const previous = stops[index - 1];
      const current = stops[index];
      if (progress > current.input) continue;
      const span = current.input - previous.input;
      return span > 0 ? previous.output + (current.output - previous.output) * ((progress - previous.input) / span) : current.output;
    }
    return stops[stops.length - 1].output;
  };
}

export function parseTimingFunction(easing) {
  const text = String(easing ?? '').trim();
  const bezier = text.match(/^cubic-bezier\(\s*([^,]+),\s*([^,]+),\s*([^,]+),\s*([^)]+)\)$/);
  if (bezier) {
    const [x1, y1, x2, y2] = bezier.slice(1).map(Number.parseFloat);
    if ([x1, y1, x2, y2].every(Number.isFinite)) return cubicBezier(x1, y1, x2, y2);
  }
  const linear = text.match(/^linear\((.*)\)$/);
  if (linear) return piecewiseLinear(linear[1]) ?? (progress => progress);
  const keyword = KEYWORD_CURVES[text];
  return keyword ? cubicBezier(...keyword) : progress => progress;
}

const NATIVE_KEY_OWNERS = [
  'input', 'textarea', 'select', '[contenteditable]:not([contenteditable="false"])',
  '[role="slider"]', '[role="listbox"]', '[role="option"]', '[role="menu"]', '[role="menuitem"]',
  '[role="radiogroup"]', '[role="radio"]', '[role="tablist"]', '[role="tab"]', '[role="combobox"]',
  '[role="grid"]', '[role="tree"]', 'dialog', '[role="dialog"]', '[popover]',
].join(', ');
const SPACE_ACTIVATES = 'button, [role="button"], summary';

function scrollerFor(target) {
  const isWindow = !!target && typeof target === 'object' && 'document' in target && target.window === target;
  const doc = isWindow ? target.document : target?.ownerDocument;
  const win = doc?.defaultView;
  if (!win || (!isWindow && typeof target.getBoundingClientRect !== 'function')) {
    throw new TypeError('Scroll stepping needs a window or a scrolling element in a browser document.');
  }
  const element = isWindow ? doc.documentElement : target;
  return {
    doc, win, element, isWindow,
    input: isWindow ? win : target,
    position: () => (isWindow ? win.scrollY : target.scrollTop),
    set: top => (isWindow ? win : target).scrollTo({ top, behavior: 'instant' }),
    viewport: () => (isWindow ? win.innerHeight : target.clientHeight),
    maxScroll: () => Math.max(0, (isWindow ? doc.documentElement.scrollHeight - win.innerHeight : target.scrollHeight - target.clientHeight)),
  };
}

function validateIntent(element, name, phase) {
  if (typeof name !== 'string' || !/^[a-z][a-z0-9-]*$/.test(name)) throw new RangeError(`Invalid motion intent: ${name}`);
  const category = MOTION_INTENT_CATEGORIES[name];
  if (category === 'loop') throw new RangeError(`A loop intent cannot time a scroll ${phase}: --${name}`);
  // Overshoot on a scroll offset would carry the reader past the stop and back.
  if (category === 'feedback') throw new RangeError(`A feedback intent cannot time a scroll ${phase}: --${name}`);
  const style = element.ownerDocument.defaultView.getComputedStyle(element);
  if (!style.getPropertyValue(`--${name}`).trim()) throw new RangeError(`Unknown motion intent: --${name}`);
  return `--${name}`;
}

/** The distance ramp between the two intents, in milliseconds. Pure, for tests. */
export function scrollStepDuration(distance, { floor, ceiling, ramp, rate }) {
  if (!(floor > 0) || !(distance > 0)) return 0;
  return Math.round(Math.min(Math.max(ceiling, floor), Math.max(floor, ramp + rate * distance)));
}

/**
 * Resolve the step's duration and curve from the policy: the floor and its
 * ease-out curve from `--scroll-step-420`, the ceiling and its in-out curve from
 * `--scroll-step-1000`, and the ramp origin and rate from the semantic
 * supporting values, all already scaled by the app speed factor.
 */
export function scrollStepTiming(element, tokens, distance, scrollport) {
  const floor = resolveMotionTiming(element, tokens.step);
  const ceiling = resolveMotionTiming(element, tokens.travel);
  if (!(floor.duration > 0)) return { duration: 0, easing: 'linear' };
  const style = element.ownerDocument.defaultView.getComputedStyle(element);
  const factor = Number.parseFloat(style.getPropertyValue('--_motion-speed-factor')) || 1;
  const rate = (Number.parseFloat(style.getPropertyValue('--scroll-step-ramp-rate')) || 0) * factor;
  const ramp = resolveMotionTiming(element, '--scroll-step-ramp').duration;
  return {
    duration: scrollStepDuration(distance, { floor: floor.duration, ceiling: ceiling.duration, ramp, rate }),
    easing: distance > scrollport ? ceiling.easing : floor.easing,
  };
}

/**
 * Create a scroll-step controller for `target` (a Window, or an element that
 * scrolls along the block axis). `stops` is an array of scroll offsets or a
 * function returning them; it is read fresh for every step, so the consumer
 * measures its own layout. `inline` is for content that travels sideways as
 * the page scrolls: sideways input steps the same stops. The controller returns a handle per step and
 * releases every listener on `release()` or when `signal` aborts.
 */
export function createScrollStepMotion(target, options = {}) {
  const { stops, intents = {}, keyboard = true, inline = false, signal } = options;
  if (typeof stops !== 'function' && !Array.isArray(stops)) throw new TypeError('Scroll stepping needs an array of stops or a function returning them.');
  const scroller = scrollerFor(target);
  const { doc, win, element } = scroller;
  const tokens = {
    step: validateIntent(element, intents.step ?? scrollMotion.step.intents.step, 'step'),
    travel: validateIntent(element, intents.travel ?? scrollMotion.step.intents.travel, 'travel'),
  };
  let released = false;
  let step = null;
  let gesture = null;

  const readStops = () => normalizeScrollStops((typeof stops === 'function' ? stops() : stops).map(Number).filter(Number.isFinite), scroller.maxScroll());
  const settle = () => {
    if (!step) return;
    const current = step;
    step = null;
    if (current.frame) win.cancelAnimationFrame(current.frame);
    element.removeAttribute('data-motion-scroll-step');
    current.settle(result(current.status ?? 'completed', current.mode));
  };
  const cancel = () => {
    if (step) { step.status = 'cancelled'; settle(); }
    gesture = null;
  };
  const run = destination => {
    if (step) { step.status = 'cancelled'; settle(); }
    const from = scroller.position();
    const distance = Math.abs(destination - from);
    let resolve;
    const finished = new Promise(yes => { resolve = yes; });
    const task = { target: destination, frame: 0, began: 0, status: null, mode: 'instant', settle: resolve };
    if (distance < 0.5) { resolve(result('skipped')); return { finished, cancel() {} }; }
    const timing = scrollStepTiming(element, tokens, distance, scroller.viewport());
    step = task;
    element.setAttribute('data-motion-scroll-step', 'animating');
    // Cancel native smooth scrolling and momentum at exactly the visible frame.
    scroller.set(from);
    if (!(timing.duration > 0)) { scroller.set(destination); settle(); return { finished, cancel() {} }; }
    task.mode = 'animated';
    const ease = parseTimingFunction(timing.easing);
    task.began = win.performance.now();
    const tick = now => {
      if (step !== task) return;
      const progress = Math.min(1, (now - task.began) / timing.duration);
      scroller.set(from + (destination - from) * ease(progress));
      if (progress < 1) task.frame = win.requestAnimationFrame(tick);
      else { task.frame = 0; settle(); }
    };
    task.frame = win.requestAnimationFrame(tick);
    return { finished, cancel() { if (step === task) { task.status = 'cancelled'; settle(); } } };
  };
  const stepBy = direction => {
    // While a step is in flight, the next one counts from where it will land.
    const origin = step ? step.target : scroller.position();
    const destination = nextScrollStop(origin, direction, readStops());
    return destination === null ? null : run(destination);
  };

  // A nested area that scrolls along the pushed axis keeps the input.
  const ownsInput = (eventTarget, axis = 'block') => {
    if (!(eventTarget instanceof win.Element)) return false;
    if (eventTarget.closest(NATIVE_KEY_OWNERS)) return true;
    const sideways = axis === 'inline';
    for (let node = eventTarget; node && node !== element && node !== doc.body; node = node.parentElement) {
      const overflows = sideways ? node.scrollWidth > node.clientWidth + 1 : node.scrollHeight > node.clientHeight + 1;
      if (overflows && /auto|scroll/.test(win.getComputedStyle(node)[sideways ? 'overflowX' : 'overflowY'])) return true;
    }
    return false;
  };
  // Sideways input steps only while the scroller rests within its stops, where
  // the sideways content is on screen; elsewhere on the page it stays native.
  const withinStops = () => {
    const all = readStops();
    const position = scroller.position();
    return all.length > 0 && position >= all[0] - SCROLL_STEP_TOLERANCE_PX && position <= all[all.length - 1] + SCROLL_STEP_TOLERANCE_PX;
  };
  const onWheel = event => {
    if (released || !event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
      cancel();
      return;
    }
    const push = scrollWheelAxis(event, inline);
    if (!push) {
      if (event.shiftKey) cancel();
      return;
    }
    if (ownsInput(event.target, push.axis)) { cancel(); return; }
    const sideways = push.axis === 'inline';
    if (sideways && !step && !withinStops()) return;
    const delta = wheelDeltaPixels(push.delta, event.deltaMode, scroller.viewport());
    // The input timestamp survives a busy main thread; the handling time does not.
    const intent = scrollWheelIntent(gesture, delta, event.timeStamp || win.performance.now(), step === null);
    gesture = intent.gesture;
    // One push is one step. Nothing queues behind a running step, except a
    // reversal, which returns to the stop the reader just left.
    const fire = intent.fire && (step === null || intent.reason === 'reverse');
    const origin = step ? step.target : scroller.position();
    // At either end the scroller has nothing further to offer; leave a block
    // edge to the browser. A sideways edge is still held: the page does not
    // scroll sideways, so the browser's only use for it is history navigation.
    if (fire && !step && nextScrollStop(origin, intent.gesture.direction, readStops()) === null) {
      if (sideways) event.preventDefault();
      return;
    }
    event.preventDefault();
    if (fire) stepBy(intent.gesture.direction);
  };
  const onKeyDown = event => {
    if (released || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const eventTarget = event.composedPath?.()[0] ?? event.target;
    const sideways = event.key === 'ArrowRight' || event.key === 'ArrowLeft';
    if (sideways && (!inline || (!step && !withinStops()))) return;
    if (ownsInput(eventTarget, sideways ? 'inline' : 'block')) return;
    let direction = 0;
    let edge = null;
    switch (event.key) {
      case 'ArrowDown': case 'PageDown': case 'ArrowRight': direction = 1; break;
      case 'ArrowUp': case 'PageUp': case 'ArrowLeft': direction = -1; break;
      case ' ':
        if (eventTarget instanceof win.Element && eventTarget.closest(SPACE_ACTIVATES)) return;
        direction = event.shiftKey ? -1 : 1;
        break;
      case 'Home': edge = 'start'; break;
      case 'End': edge = 'end'; break;
      default: return;
    }
    if (event.shiftKey && event.key !== ' ') return;
    const all = readStops();
    if (!all.length) return;
    if (edge) { event.preventDefault(); run(edge === 'start' ? all[0] : all[all.length - 1]); return; }
    const origin = step ? step.target : scroller.position();
    if (nextScrollStop(origin, direction, all) === null && !step) return;
    event.preventDefault();
    // Holding a key walks the stops at the animation's pace instead of racing ahead.
    if (event.repeat && step) return;
    stepBy(direction);
  };
  const onVisibility = () => { if (doc.hidden) cancel(); };
  const timing = observeMotionTiming(element, tokens.step, next => {
    // A policy or system change to no motion lands the step at once.
    if (step && !(next.duration > 0)) { scroller.set(step.target); step.mode = 'instant'; settle(); }
  });

  scroller.input.addEventListener('wheel', onWheel, { capture: true, passive: false });
  if (keyboard) scroller.input.addEventListener('keydown', onKeyDown);
  for (const type of ['pointerdown', 'touchstart']) scroller.input.addEventListener(type, cancel, { passive: true });
  win.addEventListener('resize', cancel);
  win.addEventListener('pagehide', cancel);
  doc.addEventListener('visibilitychange', onVisibility);
  const release = () => {
    if (released) return;
    released = true;
    cancel();
    timing.release();
    scroller.input.removeEventListener('wheel', onWheel, true);
    scroller.input.removeEventListener('keydown', onKeyDown);
    for (const type of ['pointerdown', 'touchstart']) scroller.input.removeEventListener(type, cancel);
    win.removeEventListener('resize', cancel);
    win.removeEventListener('pagehide', cancel);
    doc.removeEventListener('visibilitychange', onVisibility);
    signal?.removeEventListener('abort', release);
  };
  signal?.addEventListener('abort', release, { once: true });
  if (signal?.aborted) release();

  const completed = () => ({ finished: Promise.resolve(result('skipped')), cancel() {} });
  return {
    /** Move one stop in `direction` (1 forward, -1 back); null at either end. */
    step(direction = 1) {
      if (released) return completed();
      return stepBy(Math.sign(direction) || 1) ?? completed();
    },
    /** Move to the stop at `index` in the consumer's stop order. */
    to(index) {
      if (released) return completed();
      const all = readStops();
      const destination = all[Math.min(all.length - 1, Math.max(0, Math.trunc(index)))];
      return destination === undefined ? completed() : run(destination);
    },
    get stops() { return readStops(); },
    get active() { return step !== null; },
    cancel,
    release,
  };
}
