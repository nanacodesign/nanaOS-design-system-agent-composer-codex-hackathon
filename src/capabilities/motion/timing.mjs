// The parser needs one connected element for the browser to compute a
// transition on. It is created once per document and kept, hidden and inert.
// A probe appended and removed on every read is two insertions into the
// document, and on a large page each one can restyle every element: a read
// cost 60 ms on a 2,300 element page and 128 ms on a 4,200 element one, and a
// shared transform reads three intents before it starts. Bundled
// copies of this module share the probe through the Document, like every
// nanaOS per-document registry.
const PROBE = Symbol.for("nanaos.motion.timing-probe.v1");
const RESOLVED = Symbol.for("nanaos.motion.timing-resolved.v1");

function timingProbe(doc) {
  let probe = doc[PROBE];
  if (!probe?.isConnected) {
    probe = doc.createElement("span");
    probe.hidden = true;
    probe.setAttribute("aria-hidden", "true");
    probe.setAttribute("data-nanaos-motion-probe", "");
    probe[RESOLVED] = new Map();
    (doc.body ?? doc.documentElement).append(probe);
    doc[PROBE] = probe;
  }
  return probe;
}

// Resolve a composite intent through the browser's CSS parser. Custom property
// text can contain calc() and multi-stop linear() easing, so splitting it into
// whitespace tokens cannot recover the duration or curve reliably.
export function resolveMotionTiming(target, intent) {
  const doc = target.ownerDocument;
  const win = doc.defaultView;
  const instant = { duration: 0, easing: "linear" };
  if (!win || win.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return instant;
  // The computed text has every var() already substituted, so the same text
  // always parses to the same timing: each distinct composite is parsed once.
  const composite = win.getComputedStyle(target).getPropertyValue(intent).trim();
  if (!composite) return instant;
  const probe = timingProbe(doc);
  const known = probe[RESOLVED].get(composite);
  if (known) return { ...known };
  probe.style.transition = `transform ${composite}`;
  const computed = win.getComputedStyle(probe);
  const raw = computed.transitionDuration.trim();
  const duration = Number.parseFloat(raw) * (raw.endsWith("ms") ? 1 : 1000);
  const timing = {
    duration: Number.isFinite(duration) ? duration : 0,
    easing: computed.transitionTimingFunction.trim() || "linear",
  };
  probe[RESOLVED].set(composite, timing);
  return { ...timing };
}

// WAAPI and requestAnimationFrame animations do not react to CSS timing changes
// on their own. Consumers use this subscription to stop an active animation
// immediately when a scoped app or system preference resolves its intent to 0.
export function observeMotionTiming(target, intent, listener) {
  const doc = target.ownerDocument;
  const win = doc.defaultView;
  if (!win) return { release() {} };
  const options = {
    subtree: true,
    attributes: true,
    childList: true,
    attributeFilter: ["scheme", "duration", "loop-duration", "preference"].flatMap(axis => [
      `data-motion-${axis}`, `data-motion-inherited-${axis}`,
    ]),
  };
  const observed = new WeakSet();
  const boundaries = () => {
    const nodes = [target];
    // Follow shadow roots only: a detached element host is its own root and
    // exposes itself as `host`.
    for (let root = target.getRootNode?.(); root?.nodeType === 11 && root.host; root = root.host.getRootNode()) {
      nodes.push(root.host);
      if (observer && !observed.has(root)) {
        observed.add(root);
        observer.observe(root, options);
      }
    }
    return nodes;
  };
  const update = () => { boundaries(); listener(resolveMotionTiming(target, intent)); };
  const observer = win.MutationObserver ? new win.MutationObserver(records => {
    // The timing parser mounts its probe once. Ignore unrelated child-list
    // changes, including that probe, so observation cannot trigger itself.
    const nodes = boundaries();
    if (!records?.length || records.some(record => record.type === "attributes"
      || [...record.addedNodes, ...record.removedNodes].some(node => nodes.some(boundary => node === boundary || node.contains?.(boundary))))) update();
  }) : null;
  observer?.observe(doc.documentElement, options);
  boundaries();
  const query = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  query?.addEventListener?.("change", update);
  return { release() { observer?.disconnect(); query?.removeEventListener?.("change", update); } };
}
