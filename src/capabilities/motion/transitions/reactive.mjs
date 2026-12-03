import { observeMotionTiming, resolveMotionTiming } from '../timing.mjs';
import { MOTION_INTENT_CATEGORIES } from '../policy-values.mjs';

// Reactive motion interpolates supplied data. It is not a finite visibility
// preset, a recognition service, or an activity generator.
export const reactiveMotion = Object.freeze({
  text: Object.freeze({ label: 'Incremental text', export: 'createIncrementalTextMotion', source: 'src/capabilities/motion/transitions/reactive.mjs', intent: 'enter-150', description: 'Reveal only new or corrected supplied text; unchanged words and styling commits do not replay.' }),
  roll: Object.freeze({ label: 'Rolling text', export: 'createRollingTextMotion', source: 'src/capabilities/motion/transitions/reactive.mjs', intents: Object.freeze({ enter: 'enter-150', exit: 'exit-150' }), description: 'Roll a changed value along the block axis: the previous text leaves while the new text crosses in from the direction of change.' }),
});

const result = (status, mode = 'instant') => ({ status, mode });
const completed = (status = 'skipped') => ({ finished: Promise.resolve(result(status)), cancel() {} });

function context(element, intent) {
  const document = element?.ownerDocument;
  const window = document?.defaultView;
  if (!window || typeof element.getBoundingClientRect !== 'function') throw new TypeError('Reactive motion needs an element in a browser document.');
  if (typeof intent !== 'string' || !/^[a-z][a-z0-9-]*$/.test(intent)) throw new RangeError(`Invalid motion intent: ${intent}`);
  if (!window.getComputedStyle(element).getPropertyValue(`--${intent}`).trim()) throw new RangeError(`Unknown motion intent: --${intent}`);
  return { document, window, token: `--${intent}` };
}

function visuallyHidden(element) {
  if (element.ownerDocument.hidden) return true;
  for (let node = element; node; node = node.parentElement ?? node.getRootNode?.().host) if (node.hidden) return true;
  return false;
}

// Policy and visibility changes only matter to a change in flight: `active`
// gates the timing probe, so a `hidden` toggle anywhere in the document costs
// an idle controller nothing.
function subscription(element, token, signal, change, release, active) {
  const { ownerDocument: document } = element;
  const window = document.defaultView;
  const observed = new WeakSet();
  const roots = () => {
    for (let root = element.getRootNode?.(); root?.host; root = root.host.getRootNode()) {
      if (!observer || observed.has(root)) continue;
      observed.add(root);
      observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    }
  };
  const check = () => {
    if (!element.isConnected) release();
    else { roots(); if (active()) change(resolveMotionTiming(element, token)); }
  };
  const observer = window.MutationObserver ? new window.MutationObserver(records => {
    if (!element.isConnected) release();
    else if (records.some(record => record.type === 'attributes')) check();
    else roots();
  }) : null;
  observer?.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  roots();
  const timing = observeMotionTiming(element, token, change);
  document.addEventListener('visibilitychange', check);
  signal?.addEventListener('abort', release, { once: true });
  return () => {
    observer?.disconnect();
    timing.release();
    document.removeEventListener('visibilitychange', check);
    signal?.removeEventListener('abort', release);
  };
}

function operation(cleanup) {
  let settled = false;
  let resolve;
  let reject;
  const finished = new Promise((yes, no) => { resolve = yes; reject = no; });
  const settle = (value, error) => {
    if (settled) return;
    settled = true;
    cleanup();
    if (error) reject(error); else resolve(value);
  };
  return { finished, get active() { return !settled; }, settle, cancel() { settle(result('cancelled', 'animated')); } };
}

function segmentsFor(value) {
  if (typeof value === 'string') return [{ text: value, className: '' }];
  return Array.from(value ?? [], segment => ({ text: String(segment?.text ?? ''), className: String(segment?.className ?? '') }));
}

function changedRange(before, after) {
  const oldPoints = [...before];
  const newPoints = [...after];
  let prefix = 0;
  let suffix = 0;
  while (prefix < oldPoints.length && prefix < newPoints.length && oldPoints[prefix] === newPoints[prefix]) prefix++;
  while (suffix < oldPoints.length - prefix && suffix < newPoints.length - prefix && oldPoints[oldPoints.length - suffix - 1] === newPoints[newPoints.length - suffix - 1]) suffix++;
  return { start: newPoints.slice(0, prefix).join('').length, end: after.length - newPoints.slice(newPoints.length - suffix).join('').length };
}

/** Render actual full-text updates and decorate only their new/corrected range. */
export function createIncrementalTextMotion(element, { intent = 'enter-150', signal } = {}) {
  const { document, token } = context(element, intent);
  let text = String(element.textContent ?? '');
  let signature = null;
  let running = null;
  let disposed = false;
  let unsubscribe = () => {};
  const cancel = () => running?.state.cancel();
  const release = () => { if (disposed) return; disposed = true; cancel(); unsubscribe(); };
  const update = (value, { animate = true } = {}) => {
    if (disposed || signal?.aborted || !element.isConnected) { release(); return completed('cancelled'); }
    const segments = segmentsFor(value);
    const next = segments.map(segment => segment.text).join('');
    const nextSignature = JSON.stringify(segments);
    if (next === text && (signature === nextSignature || signature === null && segments.length === 1 && !segments[0].className)) {
      signature = nextSignature;
      if (!animate) { cancel(); return completed(); }
      return running ? { finished: running.state.finished, cancel: running.state.cancel } : completed();
    }
    cancel();
    const range = changedRange(text, next);
    const sameText = next === text;
    const changed = [];
    const fragment = document.createDocumentFragment();
    let offset = 0;
    for (const segment of segments) {
      const parent = segment.className ? document.createElement('span') : fragment;
      if (segment.className) { parent.className = segment.className; fragment.append(parent); }
      const end = offset + segment.text.length;
      const boundaries = [...new Set([offset, end, Math.max(offset, Math.min(end, range.start)), Math.max(offset, Math.min(end, range.end))])].sort((left, right) => left - right);
      for (let index = 1; index < boundaries.length; index++) {
        const start = boundaries[index - 1];
        const stop = boundaries[index];
        if (stop <= start) continue;
        const span = document.createElement('span');
        span.textContent = segment.text.slice(start - offset, stop - offset);
        const fresh = !sameText && start >= range.start && stop <= range.end && range.end > range.start;
        span.dataset.motionText = fresh ? 'changed' : 'stable';
        parent.append(span);
        if (fresh) changed.push(span);
      }
      offset = end;
    }
    // Supplied text is committed immediately. Motion never synthesizes letters
    // or delays accessibility; the consumer owns announcements and ARIA.
    element.replaceChildren(fragment);
    text = next;
    signature = nextSignature;
    const timing = resolveMotionTiming(element, token);
    if (!animate || !changed.length || timing.duration <= 0 || visuallyHidden(element) || typeof element.animate !== 'function') return completed('completed');
    const animations = [];
    try {
      for (const span of changed) animations.push(span.animate([{ opacity: 0 }, { opacity: 1 }], timing));
    } catch {
      for (const animation of animations) animation.cancel();
      return completed('completed');
    }
    const run = { animations, state: null };
    run.state = operation(() => {
      for (const animation of animations) animation.cancel();
      if (running === run) running = null;
    });
    running = run;
    Promise.all(animations.map(animation => animation.finished)).then(() => {
      run.state.settle(result('completed', 'animated'));
    }).catch(() => { if (run.state.active) run.state.cancel(); });
    return { finished: run.state.finished, cancel: run.state.cancel };
  };
  unsubscribe = subscription(element, token, signal, timing => {
    if (!element.isConnected) { release(); return; }
    if (!running) return;
    if (timing.duration <= 0 || visuallyHidden(element)) running.state.settle(result('completed'));
    else for (const animation of running.animations) animation.effect?.updateTiming(timing);
  }, release, () => Boolean(running));
  if (signal?.aborted || !element.isConnected) release();
  return { update, cancel, release, get text() { return text; } };
}

const rollPhases = ['enter', 'exit'];
const rollDirections = ['forward', 'back'];
const composed = (...parts) => parts.filter(Boolean).join(' ') || 'none';

// Authored layer effects are kept and composed with the roll, never replaced.
function layerStyle(window, layer) {
  const style = window.getComputedStyle(layer);
  const own = value => (!value || value === 'none' ? '' : value);
  return { transform: own(style.transform), filter: own(style.filter), opacity: style.opacity || '1' };
}

// A signed offset along the host's block axis; positive moves toward the block
// end. Vertical writing modes progress blocks horizontally, leftward for -rl.
function blockOffset(writingMode, distance) {
  const value = Number(distance.toFixed(2));
  if (!writingMode || writingMode.startsWith('horizontal')) return `translateY(${value}px)`;
  return `translateX(${writingMode.endsWith('-rl') ? -value : value}px)`;
}

/**
 * Roll a changed value along the block axis. The new text is committed at once
 * in the one accessible layer; the previous text stays briefly in an
 * aria-hidden outgoing layer while both cross in the same grid cell.
 * direction 'forward' (the value increased) rolls content toward the block
 * start: the old text leaves upward and the new text rises from the block end.
 * 'back' mirrors it. The controller owns the host's children.
 */
export function createRollingTextMotion(element, { intents = {}, signal } = {}) {
  const names = { ...reactiveMotion.roll.intents };
  for (const [phase, value] of Object.entries(intents ?? {})) {
    if (!rollPhases.includes(phase)) throw new RangeError(`Unknown rolling text phase override: ${phase}`);
    if (value !== undefined) {
      // Loops never time a layer and overshoot belongs to the incoming layer only.
      const category = MOTION_INTENT_CATEGORIES[value];
      if (category === 'loop') throw new RangeError(`A loop intent cannot time a rolling layer: --${value}`);
      if (phase === 'exit' && category === 'feedback') throw new RangeError(`A feedback intent cannot time the outgoing layer: --${value}`);
      names[phase] = value;
    }
  }
  const { document, window, token: enterToken } = context(element, names.enter);
  const { token: exitToken } = context(element, names.exit);
  const bases = new WeakMap();
  let text = String(element.textContent ?? '');
  let current = null;
  let run = null;
  let disposed = false;
  let unsubscribe = () => {};
  const layer = value => {
    const span = document.createElement('span');
    span.dataset.motionRollLayer = 'current';
    span.textContent = value;
    return span;
  };
  const cancel = () => run?.state.cancel();
  const release = () => {
    if (disposed) return;
    disposed = true;
    cancel();
    unsubscribe();
    // Hand the host back as plain committed text in its own display.
    if (current?.parentNode === element) element.replaceChildren(...(text ? [document.createTextNode(text)] : []));
    element.removeAttribute('data-motion-roll');
  };
  const update = (value, { direction = 'forward', animate = true } = {}) => {
    if (!rollDirections.includes(direction)) throw new RangeError(`Unknown rolling text direction: ${direction}`);
    if (disposed || signal?.aborted || !element.isConnected) { release(); return completed('cancelled'); }
    const next = String(value ?? '');
    if (next === text) {
      if (!animate) { cancel(); return completed(); }
      return run ? { finished: run.state.finished, cancel: run.state.cancel } : completed();
    }
    const enter = resolveMotionTiming(element, enterToken);
    const exit = resolveMotionTiming(element, exitToken);
    const animated = animate && (enter.duration > 0 || exit.duration > 0) && !visuallyHidden(element) && typeof element.animate === 'function';
    let leaving = animated && exit.duration > 0 && current?.parentNode === element ? current : null;
    // A change in flight leaves from where it is now, so a fast drag never
    // snaps back to rest before rolling on. Read it before settling that run.
    let from = leaving ? layerStyle(window, leaving) : null;
    // Of the two layers in flight, the more visible one leaves and the other,
    // the fainter, is dropped: a burst never pops an opaque text out.
    const previous = run?.outgoing;
    if (leaving && previous?.parentNode === element) {
      const prior = layerStyle(window, previous);
      if (Number(prior.opacity) > Number(from.opacity)) {
        leaving = previous;
        from = prior;
        run.outgoing = null;
      }
    }
    const leavingBase = run && leaving ? bases.get(leaving) ?? from : from;
    cancel();
    const incoming = layer(next);
    // Supplied text is committed immediately. Motion never delays content or
    // accessibility; the consumer owns announcements and ARIA.
    text = next;
    current = incoming;
    if (!animated) { element.replaceChildren(incoming); return completed('completed'); }
    if (leaving) {
      leaving.dataset.motionRollLayer = 'outgoing';
      leaving.setAttribute('aria-hidden', 'true');
    }
    // Never more than two layers: the dropped layer goes with this replace.
    element.replaceChildren(...(leaving ? [leaving, incoming] : [incoming]));
    const style = window.getComputedStyle(element);
    const incomingBase = layerStyle(window, incoming);
    bases.set(incoming, incomingBase);
    // Live geometry ratio: the text travels half of one line along the block
    // axis (half the measured block size when line-height is `normal`). It is
    // an animation endpoint, not a new public distance token.
    const line = Number.parseFloat(style.lineHeight);
    const block = Number.parseFloat(style.blockSize);
    const distance = (Number.isFinite(line) && line > 0 ? line : Number.isFinite(block) ? block : 0) / 2;
    const blur = style.getPropertyValue('--blur-4').trim();
    const sign = direction === 'back' ? -1 : 1;
    const away = (base, offset) => ({
      transform: composed(base.transform, blockOffset(style.writingMode, offset)),
      opacity: 0,
      filter: composed(base.filter, blur && `blur(${blur})`),
    });
    const rest = state => ({ transform: state.transform || 'none', opacity: state.opacity, filter: state.filter || 'none' });
    const change = { outgoing: leaving, enter: null, exit: null, state: null };
    change.state = operation(() => {
      change.enter?.cancel();
      change.exit?.cancel();
      if (change.outgoing?.parentNode === element) change.outgoing.remove();
      if (run === change) run = null;
    });
    try {
      // Both layers start in the same frame and overlap: a crossfade, not exit
      // then enter. The outgoing layer holds its final frame until removal.
      if (enter.duration > 0) change.enter = incoming.animate([away(incomingBase, sign * distance), rest(incomingBase)], enter);
      if (leaving) change.exit = leaving.animate([rest(from), away(leavingBase, -sign * distance)], { ...exit, fill: 'forwards' });
    } catch {
      change.state.settle(result('completed'));
      return completed('completed');
    }
    const animations = [change.enter, change.exit].filter(Boolean);
    if (!animations.length) { change.state.settle(result('completed')); return completed('completed'); }
    run = change;
    Promise.all(animations.map(animation => animation.finished)).then(() => {
      change.state.settle(result('completed', 'animated'));
    }, () => { if (change.state.active) change.state.cancel(); });
    return { finished: change.state.finished, cancel: change.state.cancel };
  };
  const api = { update, cancel, release, get text() { return text; } };
  if (signal?.aborted) { disposed = true; return api; }
  // The library stylesheet stacks both layers in one cell of the host's own
  // display level. Hide the host with `hidden`; the stack never overrides it.
  element.setAttribute('data-motion-roll', window.getComputedStyle(element).display.startsWith('inline') ? 'inline' : 'block');
  current = layer(text);
  element.replaceChildren(current);
  unsubscribe = subscription(element, enterToken, signal, timing => {
    if (!element.isConnected) { release(); return; }
    if (!run) return;
    if (timing.duration <= 0 || visuallyHidden(element)) run.state.settle(result('completed'));
    else {
      run.enter?.effect?.updateTiming(timing);
      run.exit?.effect?.updateTiming(resolveMotionTiming(element, exitToken));
    }
  }, release, () => Boolean(run));
  if (!element.isConnected) release();
  return api;
}
