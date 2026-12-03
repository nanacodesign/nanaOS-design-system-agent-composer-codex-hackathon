import { resolveMotionTiming } from "../motion/timing.mjs";

// One decorative ring per document. Products retain focus, navigation, sound
// preferences and their own lifetime; this capability only follows focus.
const managers = new WeakMap();
const navigationKeys = new Set(["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown", "Enter", " ", "Escape"]);
const targetAttribute = "data-global-focus-ring-target";
// A component whose focused element is a visually hidden native input marks the
// decorative element that draws it (the Checkbox's box) with this attribute.
const proxyAttribute = "data-focus-ring-proxy";

function activeElement(doc) {
  let active = doc.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

function isNavigation(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || !navigationKeys.has(event.key)) return false;
  if (event.key === "Tab") return true;
  const target = event.composedPath()[0];
  return !target?.matches?.('textarea, [contenteditable]:not([contenteditable="false"]), input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"], [type="reset"])');
}

function topLayerAncestor(target) {
  // Unknown selectors must not disable the baseline fallback.
  try { return target.closest(":modal, :popover-open"); }
  catch { return target.closest("dialog[open]"); }
}

function isClipped(target, rect, win) {
  let left = 0, top = 0, right = win.innerWidth, bottom = win.innerHeight;
  const boundary = topLayerAncestor(target);
  for (let node = target.parentElement; node; node = node.parentElement) {
    const styles = win.getComputedStyle(node);
    const clipsX = /auto|scroll|hidden|clip/.test(styles.overflowX);
    const clipsY = /auto|scroll|hidden|clip/.test(styles.overflowY);
    if (clipsX || clipsY) {
      const bounds = node.getBoundingClientRect();
      if (clipsX) { left = Math.max(left, bounds.left); right = Math.min(right, bounds.right); }
      if (clipsY) { top = Math.max(top, bounds.top); bottom = Math.min(bottom, bounds.bottom); }
    }
    if (node === boundary) break;
  }
  return rect.right <= left || rect.left >= right || rect.bottom <= top || rect.top >= bottom;
}

// A hidden input's proxy is the marked element after it among its siblings,
// the element its component's own focus style reaches
// (`input:focus-visible ~ [data-focus-ring-proxy]`).
function proxyOf(element) {
  for (let next = element.nextElementSibling; next; next = next.nextElementSibling) {
    if (next.hasAttribute(proxyAttribute)) return next;
  }
  return null;
}

function isUnseen(element, styles, rect, win) {
  return styles.visibility !== "visible" || Number(styles.opacity) === 0 || rect.width <= 2 || rect.height <= 2
    || isClipped(element, rect, win);
}

// The ring's corner continues the drawn corner outward: the shape's used radius
// (a pill's 800px is drawn as half its height, so every corner is scaled by the
// same factor as CSS does) plus the gap and the ring's width. Moving between a
// pill and a field then eases between two drawn corners and never through 0.
// Corners are [horizontal, vertical] pairs: top left, top right, bottom right,
// bottom left.
function ringCorners(styles, rect, outset) {
  const length = (value, size) => value.endsWith("%") ? Number.parseFloat(value) / 100 * size : Number.parseFloat(value) || 0;
  const corners = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(corner => {
    const [horizontal, vertical = horizontal] = styles[`border${corner}Radius`].trim().split(/\s+/);
    return [length(horizontal, rect.width), length(vertical, rect.height)];
  });
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  const fit = (side, sum) => sum > 0 ? side / sum : 1;
  const scale = Math.min(1,
    fit(rect.width, topLeft[0] + topRight[0]), fit(rect.width, bottomLeft[0] + bottomRight[0]),
    fit(rect.height, topLeft[1] + bottomLeft[1]), fit(rect.height, topRight[1] + bottomRight[1]));
  return corners.map(pair => pair.map(value => Math.round((value * scale + outset) * 100) / 100));
}

const cornerText = corners =>
  `${corners.map(([horizontal]) => `${horizontal}px`).join(" ")} / ${corners.map(([, vertical]) => `${vertical}px`).join(" ")}`;

// A link that wraps is drawn once per line (nana, 2026-11-25): the ring takes
// its first line and a piece takes each further line, each piece open on the
// side where the link breaks, so the text between the lines stays outside.
// Anything drawn as one box keeps one.
function lineShapes(element, rect, styles, outset) {
  const boxes = [...element.getClientRects()].filter(box => box.width > 0.5 && box.height > 0.5);
  const lines = boxes.length > 1 ? boxes : [rect];
  const rtl = styles.direction === "rtl";
  return lines.map((line, index) => {
    const opensBefore = index > 0;
    const opensAfter = index < lines.length - 1;
    const openLeft = rtl ? opensAfter : opensBefore;
    const openRight = rtl ? opensBefore : opensAfter;
    const corners = ringCorners(styles, line, outset);
    if (openLeft) corners[0] = corners[3] = [0, 0];
    if (openRight) corners[1] = corners[2] = [0, 0];
    return { line, openLeft, openRight, radius: cornerText(corners) };
  });
}

function createManager(doc) {
  const win = doc.defaultView;
  const subscriptions = new Set();
  const listeners = [];
  const forcedColors = win.matchMedia("(forced-colors: active)");
  const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const ring = doc.createElement("div");
  ring.setAttribute("data-global-focus-ring", "");
  ring.setAttribute("aria-hidden", "true");
  ring.hidden = true;
  const canPopover = typeof ring.showPopover === "function" && typeof ring.hidePopover === "function";
  if (canPopover) ring.setAttribute("popover", "manual");
  (doc.body ?? doc.documentElement).append(ring);

  let keyboard = doc.documentElement.dataset.focusSource === "key";
  let target = null;
  let marked = null;
  let originalMarker = null;
  let frame = 0;
  let visible = false;
  let overlay = null;
  let geometry = "";
  let paintedTarget = null;
  let shape = null;
  let motionFrame = 0;
  let measured = "";
  let destroyed = false;
  // The pieces that draw a wrapped link's second and further lines.
  const pieces = [];

  const on = (host, name, handler, options) => {
    host.addEventListener(name, handler, options);
    listeners.push(() => host.removeEventListener(name, handler, options));
  };
  const unmark = () => {
    if (!marked) return;
    if (originalMarker === null) marked.removeAttribute(targetAttribute);
    else marked.setAttribute(targetAttribute, originalMarker);
    marked = null;
  };
  const hidePiece = (piece) => {
    if (canPopover && piece.matches(":popover-open")) piece.hidePopover();
    piece.hidden = true;
  };
  const hide = () => {
    unmark();
    visible = false;
    overlay = null;
    geometry = "";
    paintedTarget = null;
    shape = null;
    if (motionFrame) win.cancelAnimationFrame(motionFrame);
    motionFrame = 0;
    if (canPopover && ring.matches(":popover-open")) ring.hidePopover();
    ring.hidden = true;
    pieces.forEach(hidePiece);
  };
  // Draws a wrapped link's further lines. On a move they join over the second
  // half of the ring's travel, as the ring reaches the first line.
  function drawPieces(shapes, { outset, border, color, colorScheme, duration, easing, changedContext }) {
    shapes.forEach((part, index) => {
      let piece = pieces[index];
      if (!piece) {
        piece = pieces[index] = doc.createElement("div");
        piece.setAttribute("data-global-focus-ring-piece", "");
        piece.setAttribute("aria-hidden", "true");
        piece.hidden = true;
        if (canPopover) piece.setAttribute("popover", "manual");
      }
      if (!piece.isConnected) (doc.body ?? doc.documentElement).append(piece);
      piece.hidden = false;
      if (canPopover) {
        if (changedContext && piece.matches(":popover-open")) piece.hidePopover();
        if (!piece.matches(":popover-open")) piece.showPopover();
      }
      const { line } = part;
      Object.assign(piece.style, {
        colorScheme,
        borderColor: color,
        borderWidth: `${border}px`,
        borderLeftStyle: part.openLeft ? "none" : "",
        borderRightStyle: part.openRight ? "none" : "",
        borderRadius: part.radius,
        width: `${line.width + outset * 2}px`,
        height: `${line.height + outset * 2}px`,
        transform: `translate(${line.left - outset}px, ${line.top - outset}px)`,
      });
      if (duration) {
        piece.style.transition = "none";
        piece.style.opacity = "0";
        piece.getBoundingClientRect();
        piece.style.transition = `opacity ${duration / 2}ms ${easing} ${duration / 2}ms`;
      } else piece.style.transition = "none";
      piece.style.opacity = "1";
    });
    pieces.slice(shapes.length).forEach(hidePiece);
  }
  const eligibleSubscriptions = (element) => [...subscriptions].filter(({ root, options }) =>
    (root === doc || root === element || root.contains(element)) && (!options.filter || options.filter(element)));
  const matchesFocus = (element) => element && element !== doc.body && element !== doc.documentElement
    && element.isConnected && element.matches(":focus-visible") && !element.closest("[inert]");

  function render(animate = false) {
    frame = 0;
    if (destroyed) return;
    if (!keyboard || forcedColors.matches || doc.hidden || !matchesFocus(target)) { hide(); return; }
    const owners = eligibleSubscriptions(target);
    if (!owners.length) { hide(); return; }

    // A hidden native input is drawn by its component's marked proxy, and the
    // ring surrounds that. Without a proxy the component keeps its own
    // indicator rather than a ring around an invisible hit area.
    let drawn = target;
    let styles = win.getComputedStyle(target);
    let rect = target.getBoundingClientRect();
    if (isUnseen(target, styles, rect, win)) {
      drawn = proxyOf(target);
      if (!drawn) { hide(); return; }
      styles = win.getComputedStyle(drawn);
      rect = drawn.getBoundingClientRect();
      if (isUnseen(drawn, styles, rect, win)) { hide(); return; }
    }
    const context = topLayerAncestor(target);
    if (context && !canPopover) { hide(); return; }

    const padding = Number.parseFloat(styles.getPropertyValue("--focus-ring-move-padding"));
    const border = Number.parseFloat(styles.getPropertyValue("--focus-ring-move-width"));
    if (!Number.isFinite(padding) || !Number.isFinite(border) || border <= 0) { hide(); return; }
    const timing = resolveMotionTiming(target, "--focus-ring-move-1000");
    const allowedDuration = !reducedMotion.matches && owners.every(({ options }) => options.motion?.() !== false) ? timing.duration : 0;
    const outset = padding + border;
    const [first, ...rest] = lineShapes(drawn, rect, styles, outset);
    const lines = [first, ...rest].map(({ line, radius }) => [line.left, line.top, line.width, line.height, radius].join(","));
    const nextGeometry = [...lines, padding, border,
      styles.colorScheme, styles.getPropertyValue("--focus-ring-move-color"), allowedDuration, timing.easing].join("|");
    // Initial ResizeObserver delivery and a focusout microtask must not turn a
    // real focus journey into a zero-duration geometry refresh.
    if (visible && paintedTarget === target && geometry === nextGeometry && context === overlay) return;
    const duration = animate && visible ? allowedDuration : 0;
    const changedContext = context !== overlay;
    unmark();
    // A document shell can replace its body contents between mounts. Reattach
    // only our decoration; no product focus or content is reconstructed here.
    if (!ring.isConnected) (doc.body ?? doc.documentElement).append(ring);
    ring.hidden = false;
    ring.style.visibility = "hidden";
    try {
      if (canPopover) {
        // A newly opened dialog/popover is above older top-layer entries.
        if (changedContext && ring.matches(":popover-open")) ring.hidePopover();
        if (!ring.matches(":popover-open")) ring.showPopover();
      }
    } catch { hide(); return; }
    const ringStyles = win.getComputedStyle(ring);
    // If the stylesheet has not arrived, native focus must remain intact.
    if (ringStyles.position !== "fixed" || Number.parseFloat(ringStyles.borderTopWidth) <= 0) { hide(); return; }

    const color = styles.getPropertyValue("--focus-ring-move-color");
    ring.style.colorScheme = styles.colorScheme;
    ring.style.borderColor = color;
    ring.style.borderWidth = `${border}px`;
    ring.style.borderLeftStyle = first.openLeft ? "none" : "";
    ring.style.borderRightStyle = first.openRight ? "none" : "";
    ring.style.borderRadius = first.radius;
    ring.style.transitionDuration = `${changedContext ? 0 : duration}ms`;
    ring.style.transitionTimingFunction = timing.easing;
    ring.style.width = `${first.line.width + outset * 2}px`;
    ring.style.height = `${first.line.height + outset * 2}px`;
    ring.style.transform = `translate(${first.line.left - outset}px, ${first.line.top - outset}px)`;
    ring.style.visibility = "visible";
    if (!duration) ring.getAnimations().forEach(animation => animation.finish());
    try {
      drawPieces(rest, { outset, border, color, colorScheme: styles.colorScheme, duration: changedContext ? 0 : duration, easing: timing.easing, changedContext });
    } catch { hide(); return; }
    visible = true;
    overlay = context;
    geometry = nextGeometry;
    paintedTarget = target;
    shape = drawn;
    measured = [rect.left, rect.top, rect.width, rect.height].join("|");
    trackMotion();

    // One ring at a time (nana, 2026-11-25): the ring is painted for this
    // target from the first frame of its move, so the target's own ring stands
    // down at once instead of on arrival. Every path that stops drawing the
    // ring goes through hide(), which unmarks first, so the control's own
    // indicator returns whenever the ring is gone.
    marked = target;
    originalMarker = target.getAttribute(targetAttribute);
    target.setAttribute(targetAttribute, "");
  }

  const schedule = () => {
    if (!frame && !destroyed) frame = win.requestAnimationFrame(() => render(false));
  };
  const resize = win.ResizeObserver ? new win.ResizeObserver(schedule) : null;
  function follow(element, notify = false) {
    const changed = element !== target;
    if (!changed) return;
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
    if (changed) {
      unmark();
      resize?.disconnect();
      target = element;
      if (target?.isConnected) resize?.observe(target);
    }
    render(changed);
    // Sound is product-owned and supplementary. Geometry refreshes, mounting
    // and returning to a browser window never replay the focus notification.
    if (notify && changed && keyboard && matchesFocus(target)) {
      for (const { options } of eligibleSubscriptions(target)) options.onFocus?.(target);
    }
  }
  on(doc, "focusin", event => follow(event.composedPath()[0], true), true);
  on(doc, "focusout", () => {
    // Browsers may run microtasks between blur and the following focusin, while
    // activeElement temporarily points at body. Reconcile at the next frame;
    // an intervening focusin cancels it and carries the ring to its next target.
    if (frame) win.cancelAnimationFrame(frame);
    frame = win.requestAnimationFrame(() => { frame = 0; follow(activeElement(doc)); });
  }, true);
  on(doc, "pointerdown", () => { keyboard = false; hide(); }, { capture: true, passive: true });
  on(doc, "keydown", event => {
    if (!isNavigation(event)) return;
    keyboard = true;
    // Arrow-key widgets may keep the same focused element.
    schedule();
  }, true);
  on(doc, "scroll", schedule, { capture: true, passive: true });
  on(win, "resize", schedule, { passive: true });
  on(win, "blur", hide);
  const restore = () => { follow(activeElement(doc)); render(); };
  on(win, "focus", restore);
  on(doc, "visibilitychange", () => doc.hidden ? hide() : restore());
  // The ring and its pieces open and close themselves; only another popover or
  // dialog moves what the ring must stay above.
  on(doc, "toggle", event => { if (event.target !== ring && !pieces.includes(event.target)) schedule(); }, true);
  // ResizeObserver cannot see CSS/WAAPI transforms or a sibling's layout shift.
  // While keyboard focus has a ring, one bounds read per frame detects these;
  // computed styles and writes happen only when geometry changes. Pointer input,
  // a hidden tab, clipped focus and teardown stop this loop entirely.
  function trackMotion() {
    if (motionFrame || destroyed || !target || !keyboard || !visible) return;
    const tick = () => {
      motionFrame = 0;
      if (destroyed || !target || !keyboard || !visible) return;
      const rect = (shape ?? target).getBoundingClientRect();
      if ([rect.left, rect.top, rect.width, rect.height].join("|") !== measured) render(false);
      if (visible && !motionFrame) motionFrame = win.requestAnimationFrame(tick);
    };
    motionFrame = win.requestAnimationFrame(tick);
  }
  if (win.visualViewport) {
    on(win.visualViewport, "resize", schedule, { passive: true });
    on(win.visualViewport, "scroll", schedule, { passive: true });
  }
  on(forcedColors, "change", () => forcedColors.matches ? hide() : schedule());
  on(reducedMotion, "change", schedule);
  const observer = new win.MutationObserver(records => {
    if (!target) return;
    if (!target.isConnected) { resize?.disconnect(); target = null; hide(); return; }
    if (records.some(record => record.target !== ring && (
      (record.type === "attributes" && record.target.contains(target))
      || (record.type === "childList" && [...record.removedNodes].some(node => node === target || node.contains?.(target)))
    ))) schedule();
  });
  observer.observe(doc.documentElement, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ["hidden", "inert", "open", "disabled", "class", "style", "data-focus", "data-theme",
      "data-focus-ring-gap", "data-focus-ring-width",
      ...["scheme", "duration", "loop-duration", "preference"].flatMap(axis => [`data-motion-${axis}`, `data-motion-inherited-${axis}`])],
  });

  return {
    add(root, options) {
      const subscription = { root, options };
      subscriptions.add(subscription);
      follow(activeElement(doc));
      render();
      trackMotion();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        subscriptions.delete(subscription);
        if (subscriptions.size) { render(); return; }
        destroyed = true;
        hide();
        if (frame) win.cancelAnimationFrame(frame);
        if (motionFrame) win.cancelAnimationFrame(motionFrame);
        resize?.disconnect();
        observer.disconnect();
        listeners.forEach(remove => remove());
        ring.remove();
        pieces.forEach(piece => piece.remove());
        managers.delete(doc);
      };
    },
  };
}

/** Mount the shared decorative focus ring; the returned function releases it. */
export function mountGlobalFocusRing(root, options = {}) {
  const doc = root?.nodeType === 9 ? root : root?.ownerDocument;
  if (!doc?.defaultView) return () => {};
  let manager = managers.get(doc);
  if (!manager) { manager = createManager(doc); managers.set(doc, manager); }
  return manager.add(root, options);
}
