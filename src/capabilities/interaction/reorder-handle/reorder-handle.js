// =============================================================================

import { resolveMotionTiming, observeMotionTiming } from "../../motion/timing.mjs";
// Reorder Handle interaction runtime
//
// Moves the rows of a root that says its rows move. reorder-handle says what
// a person grabs: none (nothing moves), invisible (no handle shows and the
// row itself is grabbed), auto-hide and visible (a handle shows, and only it
// is grabbed). reorder-style says what a held row looks like:
//
//   live       the row follows the pointer and the other rows make room at
//              once, each sliding as the held row's centre passes its
//              midpoint. The default.
//   indicator  the rows stay where they are: the held row dims in place, a
//              copy of it is carried by the pointer and a line shows where it
//              will land. Nothing moves until the release; Escape puts it
//              back.
//
// The arrow keys move a focused row one slot at a time: ArrowUp and ArrowDown
// on a handle or on a row that has focus itself, and Alt with either key from
// any control of a row. A command moves a row one slot too
// (moveReorderHandleItem: a row menu's Move up and Move down), so a move
// never needs a drag (WCAG 2.5.7). The capability owns the behaviour;
// consuming patterns (List, Table, Worksheet, Repeater) only say which rows
// move.
//
// A single set of delegated document listeners drives every list, so the
// behaviour survives async Web Component hydration and never double-binds when
// both the host element and its inner container expose a reorder-handle value.
// =============================================================================

const HANDLE_SELECTOR = [
  ".list__reorder-handle",
  ".data-table__reorder-handle",
  ".worksheet-row__reorder-handle",
  "[data-reorder-handle-control]",
].join(", ");
const ITEM_SELECTOR = ".list__item, tbody > tr, .worksheet-row, [data-reorder-item]";
const TEXT_ENTRY_SELECTOR = [
  "textarea",
  "input",
  "select",
  "n-textarea",
  "n-input",
  "n-checkbox",
  "[contenteditable]",
  "[role='textbox']",
  "[role='combobox']",
  "[role='spinbutton']",
  "[role='checkbox']",
].join(", ");
// Alt with an arrow key already means something in these: the caret's line in
// a text field, the list of a select or a combobox.
const ALT_ARROW_OWNER_SELECTOR = [
  "textarea",
  "select",
  "input:not([type='checkbox'], [type='radio'], [type='button'], [type='submit'], [type='reset'])",
  "[contenteditable]",
  "[role='textbox']",
  "[role='combobox']",
  "[role='spinbutton']",
].join(", ");
// A control inside a row keeps its own press: with reorder-handle invisible
// the row is grabbed anywhere else. A control marked data-reorder-grab, or
// inside an element marked so, grabs the row too (a header that opens the row
// on a click and moves it on a drag).
const CONTROL_SELECTOR = [
  "a[href]",
  "button",
  "input",
  "select",
  "textarea",
  "summary",
  "[contenteditable]",
  "[role='button']",
  "[role='textbox']",
  "[role='combobox']",
  "[role='spinbutton']",
  "[role='slider']",
  "[role='switch']",
  "[role='menuitem']",
  "[role='option']",
  "[role='tab']",
].join(", ");
// The values whose rows move, and every value a root may carry. A root is an
// element that carries one of them; the same attribute left empty on another
// node marks nothing.
const ACTIVE_VALUES = ["invisible", "auto-hide", "visible"];
const ROOT_SELECTOR = ["none", ...ACTIVE_VALUES]
  .flatMap((value) => [`[reorder-handle="${value}"]`, `[data-reorder-handle="${value}"]`])
  .join(", ");
const ACTIVE_ROOT_SELECTOR = ACTIVE_VALUES
  .flatMap((value) => [`[reorder-handle="${value}"]`, `[data-reorder-handle="${value}"]`])
  .join(", ");
const STYLE_SELECTOR = "[reorder-style], [data-reorder-style]";
const ACTIVE_ROOT_DRAG_ATTRIBUTE = "data-reorder-dragging";
// A press becomes a drag once it has travelled this far (a mouse or a pen),
// or been held still this long (a finger, which otherwise scrolls the page).
const DRAG_DISTANCE = 4;
const TOUCH_HOLD_MS = 400;

let session = null;
// A press on a row that has not yet travelled or been held: still a click.
let press = null;
// A drag just ended: the click its release makes is not a press on a row.
let swallowClick = false;
let sharedLiveRegion = null;
let initialized = false;
const SHARED_RUNTIME_KEY = Symbol.for("nanaos.reorder-handle.runtime.v1");

// Component bundles and source Pattern modules may contain distinct copies.
// One document owns the first runtime, including its drag and fixed-slot state.
const sharedRuntime = () => {
  if (typeof document === "undefined") return null;
  let runtime = document[SHARED_RUNTIME_KEY];
  if (!runtime) {
    runtime = { init, refresh: refreshPositions, move: moveItem, scheduled: false };
    Object.defineProperty(document, SHARED_RUNTIME_KEY, { value: runtime });
  }
  return runtime;
};

// --- helpers ---------------------------------------------------------------

// The root a row belongs to is the nearest element that carries the value,
// so a list with reorder-handle none inside a row that moves stays still.
const modeOf = (root) =>
  root?.getAttribute("data-reorder-handle") ?? root?.getAttribute("reorder-handle") ?? "none";

const activeRoot = (el) => {
  const root = el.closest(ROOT_SELECTOR);
  return root && ACTIVE_VALUES.includes(modeOf(root)) ? root : null;
};

const styleOf = (el) => {
  const owner = el.closest(STYLE_SELECTOR);
  const value = owner?.getAttribute("data-reorder-style") ?? owner?.getAttribute("reorder-style");
  return value === "indicator" ? "indicator" : "live";
};

// The row a press or a key belongs to: the nearest row of a root whose rows
// move. A row-shaped element inside a row (a table in a list row) is that
// row's content, not a row of the root.
const movableRow = (start) => {
  let item = start instanceof Element ? start.closest(ITEM_SELECTOR) : null;
  while (item) {
    const root = activeRoot(item);
    const outer = item.parentElement?.closest(ITEM_SELECTOR) ?? null;
    if (root && item.parentElement && !(outer && root.contains(outer))) return { item, root };
    item = outer;
  }
  return null;
};

// With reorder-handle invisible a press anywhere on the row grabs it, except
// on a control of its own between the press and the row.
const grabsRow = (target, item) => {
  for (let el = target; el && el !== item; el = el.parentElement) {
    if (el.hasAttribute("data-reorder-grab")) return true;
    if (el.matches(CONTROL_SELECTOR)) {
      // A host marks itself; the control it renders is inside it.
      const marked = el.closest("[data-reorder-grab]");
      return Boolean(marked && marked !== item && item.contains(marked));
    }
  }
  return true;
};

const itemsOf = (container) =>
  Array.from(container.children).filter((el) => el.matches?.(ITEM_SELECTOR));

const moveNodeBefore = (container, node, reference) => {
  if (reference === node) return;
  // No reference is the last slot: the place right after the last other row,
  // wherever the container keeps the nodes that are not rows. They may follow
  // the rows (a live region, inactive rows), where `insertBefore(node, null)`
  // would put the row behind them and make a consumer that reads its active
  // range from DOM order activate the wrong row on the next sync; and they may
  // lead the rows (a Radio Group's legend), where the first node that is not
  // a row stands before every row.
  let insertionPoint = reference;
  if (!insertionPoint) {
    const last = itemsOf(container).filter((row) => row !== node).pop();
    if (!last) return;
    insertionPoint = last.nextElementSibling === node ? node.nextElementSibling : last.nextElementSibling;
  }
  if (typeof container.moveBefore === "function") {
    try {
      container.moveBefore(node, insertionPoint);
      return;
    } catch (_) {
      /* fall through to insertBefore */
    }
  }
  container.insertBefore(node, insertionPoint);
};

export const reorderHandleItemLabel = (item) => {
  const explicitLabel = item.getAttribute("aria-label");
  if (explicitLabel) return explicitLabel;
  const authored = item.getAttribute("data-reorder-label")?.trim();
  if (authored) return authored;
  const entry = item.matches(".worksheet-row") ? item.querySelector(".worksheet-row__content textarea") : null;
  if (entry?.value.trim()) return entry.value.trim();

  const text = (el) => {
    if (!el) return "";
    const clone = el.cloneNode(true);
    clone.querySelectorAll?.(HANDLE_SELECTOR).forEach((node) => node.remove());
    return clone.textContent?.trim().replace(/\s+/g, " ");
  };
  // Prefer an explicit row label, then a table row header, then the first
  // content cell — never the reorder or selection control columns.
  const composed = item.querySelector(
    '[data-reorder-label], .list__item-label, .typography-composition [data-composition-role="title"], .typography-composition [data-composition-role="headline"], .worksheet-row__label, .worksheet-row__mark, .checkbox-label, .radio-label',
  );
  if (text(composed)) return text(composed);
  const rowHeader = item.querySelector('th[scope="row"]');
  if (text(rowHeader)) return text(rowHeader);
  const cell = Array.from(item.querySelectorAll("th, td")).find(
    (c) => !c.matches(".data-table__select") && text(c),
  );
  if (text(cell)) return text(cell);
  const handleName = item.querySelector(HANDLE_SELECTOR)?.getAttribute("aria-label");
  const field = item.querySelector("n-textarea[label], n-input[label], n-select[label]");
  return handleName?.replace(/^Reorder\s+/i, "") || field?.getAttribute("label")
    || text(item) || "Item";
};

// --- fixed-slot labels -----------------------------------------------------
//
// Fixed-slot consumers (worksheet schedule / priority) pin a leading label
// (time, order number) to its POSITION: when a row moves, the labels stay put
// and the content slides under them. Each row carries the position-bound label
// in a `[data-reorder-fixed-slot]` node. We snapshot the original label
// sequence once (before the first move) and re-stamp it in DOM order after
// every move, so position N always shows label N. Non-fixed-slot containers
// (List, Table, checklist) have no such node and are left untouched.
const FIXED_SLOT_SELECTOR = "[data-reorder-fixed-slot]";
const FIXED_SLOT_CONTENT_SELECTOR = ".worksheet-row__content";
const fixedSlotLabels = new WeakMap();

const captureFixedSlots = (container) => {
  if (fixedSlotLabels.has(container)) return;
  const slots = itemsOf(container).map((item) => item.querySelector(FIXED_SLOT_SELECTOR));
  if (!slots.length || slots.some((slot) => slot == null)) return;
  fixedSlotLabels.set(container, slots.map((slot) => slot.textContent));
};

const restampFixedSlots = (container, items) => {
  const labels = fixedSlotLabels.get(container);
  if (!labels) return;
  items.forEach((item, index) => {
    const slot = item.querySelector(FIXED_SLOT_SELECTOR);
    if (slot && labels[index] != null && slot.textContent !== labels[index]) {
      slot.textContent = labels[index];
    }
  });
};

const animationTargetFor = (item, animateFixedSlotContent) =>
  animateFixedSlotContent
    ? item.querySelector(FIXED_SLOT_CONTENT_SELECTOR) ?? item
    : item;

const syncPositions = (container) => {
  const items = itemsOf(container);
  const size = String(items.length);
  items.forEach((item, index) => {
    item.setAttribute("aria-posinset", String(index + 1));
    item.setAttribute("aria-setsize", size);
  });
  restampFixedSlots(container, items);
  return items;
};

// What changed after a move: the position is said, and the root hears it.
const reportMove = (item, container, root) => {
  announce(item, container);
  notifyReorder(item, container, root);
};

// --- live region -----------------------------------------------------------

const visuallyHidden = (el) => {
  Object.assign(el.style, {
    position: "absolute",
    inlineSize: "1px",
    blockSize: "1px",
    margin: "0",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  });
};

const liveRegionFor = (item) => {
  const local = activeRoot(item)?.querySelector("[data-reorder-status]");
  if (local) return local;
  if (!sharedLiveRegion) {
    sharedLiveRegion = document.createElement("div");
    sharedLiveRegion.setAttribute("data-reorder-status", "");
    sharedLiveRegion.setAttribute("aria-live", "polite");
    visuallyHidden(sharedLiveRegion);
    document.body.append(sharedLiveRegion);
  }
  return sharedLiveRegion;
};

const announce = (item, container) => {
  const items = itemsOf(container);
  const index = items.indexOf(item);
  if (index < 0) return;
  liveRegionFor(item).textContent =
    `${reorderHandleItemLabel(item)} moved to position ${index + 1} of ${items.length}.`;
};

const notifyReorder = (item, container, root) => {
  const items = itemsOf(container);
  root?.dispatchEvent(
    new CustomEvent("reorder-change", {
      bubbles: true,
      detail: {
        item,
        index: items.indexOf(item),
        items,
      },
    }),
  );
};

// --- reordering ------------------------------------------------------------

// Displaced items slide with the movement intent. One running animation per
// element: a new move cancels the old one AFTER its visual position was read,
// so rapid consecutive swaps continue from where the item is on screen instead
// of jumping back to its layout slot first.
const runningMoves = new WeakMap();

// Move `mutate`'s DOM change behind a FLIP animation so displaced rows slide
// into place instead of jumping. Reads, the DOM change, and writes are batched
// (one forced layout per move) and the intent is resolved once per move.
// `exclude` skips an element the caller positions itself (the dragged item).
// Returns the post-move layout rects of the items, before any animation starts.
const flip = (container, mutate, { exclude = null } = {}) => {
  const items = itemsOf(container);
  const animateFixedSlotContent = fixedSlotLabels.has(container);
  const targets = items
    .map((item) => animationTargetFor(item, animateFixedSlotContent))
    .filter((el) => el !== exclude);

  const before = targets.map((el) => el.getBoundingClientRect().top);
  targets.forEach((el) => runningMoves.get(el)?.cancel());
  mutate();
  const ordered = syncPositions(container);
  const after = targets.map((el) => el.getBoundingClientRect().top);
  const layout = new Map(ordered.map((item) => [item, item.getBoundingClientRect()]));

  const { duration, easing } = resolveMotionTiming(container, "--move-300");
  if (duration === 0) return layout;
  const animations = [];
  targets.forEach((el, index) => {
    const delta = before[index] - after[index];
    if (Math.abs(delta) < 0.5 || typeof el.animate !== "function") return;
    const animation = el.animate(
      [{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }],
      { duration, easing },
    );
    runningMoves.set(el, animation);
    animations.push(animation);
  });
  if (animations.length) {
    const observer = observeMotionTiming(container, "--move-300", (timing) => {
      if (timing.duration === 0) animations.forEach((animation) => animation.cancel());
    });
    Promise.allSettled(animations.map((animation) => animation.finished))
      .then(() => observer.release());
  }
  return layout;
};

// --- pointer drag ----------------------------------------------------------
//
// The dragged item follows the pointer 1:1 (a `translate` offset, so it never
// fights the FLIP `transform` of its neighbours) while the neighbours slide out
// of its way. Its order changes when its centre crosses a neighbour's midpoint.
// Inside a scroll window that keeps its clip (overflow: auto), the item is held
// inside the visible window and the window auto-scrolls near its edges, so the
// dragged item and its movement ring are never sliced or pushed out of view.

const scrollWindowFor = (container) => {
  for (let el = container; el && el !== document.body; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1) {
      return el;
    }
  }
  return null;
};

// Layout positions are cached relative to the container's scroll origin, so a
// frame needs one rect read (the container) instead of one per item, and the
// running FLIP transforms of the neighbours never skew the midpoint test.
const scrollOrigin = (container) => container.getBoundingClientRect().top - container.scrollTop;

const cacheLayout = (rects) => {
  const origin = scrollOrigin(session.container);
  session.layout = new Map();
  session.extent = { start: Infinity, end: -Infinity };
  rects.forEach((rect, item) => {
    const shift = item === session.target ? session.offset : 0;
    const top = rect.top - shift - origin;
    session.layout.set(item, { top, height: rect.height });
    session.extent.start = Math.min(session.extent.start, top);
    session.extent.end = Math.max(session.extent.end, top + rect.height);
  });
};

// Where the dragged item may be held: inside its own list, and inside the
// visible part of a clipping scroll window when there is one.
const holdBounds = (origin) => {
  const { scroller, target, extent } = session;
  const height = target.offsetHeight;
  const bounds = { top: origin + extent.start, bottom: origin + extent.end - height };
  if (!scroller) return bounds;
  const rect = scroller.getBoundingClientRect();
  const edgeTop = rect.top + scroller.clientTop;
  const edgeBottom = edgeTop + scroller.clientHeight;
  return {
    top: Math.max(bounds.top, edgeTop),
    bottom: Math.min(bounds.bottom, edgeBottom - height),
    edgeTop,
    edgeBottom,
  };
};

const AUTOSCROLL_MAX_STEP = 12;
// Rows may differ by a divider width; within this distance of a list edge the
// held item counts as being at that edge.
const EDGE_SLOT_TOLERANCE = 1;

// Scroll the window while the pointer sits in an edge zone one item tall and
// has moved toward that edge (grabbing the last visible row does not scroll on
// its own); speed ramps with depth into the zone. Returns true while scrolling.
const autoScroll = (pointerY, bounds) => {
  const { scroller, target, startY } = session;
  if (!scroller || bounds.edgeTop == null) return false;
  const zone = target.offsetHeight;
  let step = 0;
  if (pointerY < startY && pointerY < bounds.edgeTop + zone) {
    step = -Math.ceil(AUTOSCROLL_MAX_STEP * Math.min(1, (bounds.edgeTop + zone - pointerY) / zone));
  } else if (pointerY > startY && pointerY > bounds.edgeBottom - zone) {
    step = Math.ceil(AUTOSCROLL_MAX_STEP * Math.min(1, (pointerY - (bounds.edgeBottom - zone)) / zone));
  }
  if (!step) return false;
  const before = scroller.scrollTop;
  scroller.scrollTop = before + step;
  return scroller.scrollTop !== before;
};

const desiredTop = (bounds) => {
  const top = session.grabTop + (session.pointerY - session.startY);
  return Math.min(Math.max(top, bounds.top), bounds.bottom);
};

// The follow offset is written into a paused Web Animation rather than an
// inline style: updating keyframes skips selector invalidation, so following
// the pointer costs no per-frame style recalculation of the page.
const applyOffset = (offset) => {
  if (Math.abs(offset - session.offset) < 0.25 && offset !== 0) return;
  session.offset = offset;
  const value = `0 ${offset}px`;
  if (session.follow) session.follow.effect.setKeyframes([{ translate: value }, { translate: value }]);
  else session.target.style.translate = offset ? value : "";
};

// One animation frame: auto-scroll, reorder when the dragged centre crosses a
// neighbour midpoint, then pin the item under the pointer.
const dragFrame = () => {
  if (!session || session.kind !== "live") return;
  session.pendingFrame = null;
  const { item, container, target } = session;
  const scrolling = autoScroll(session.pointerY, holdBounds(scrollOrigin(container)));
  const origin = scrollOrigin(container);
  const top = desiredTop(holdBounds(origin));
  const centre = top + target.offsetHeight / 2;

  const items = itemsOf(container);
  const next = items[items.indexOf(item) + 1] ?? null;
  // Held against the list's start or end edge, the item takes that slot
  // outright. A midpoint comparison alone can miss the edge slot by a pixel
  // when item heights differ (e.g. the last row drops its divider).
  const listTop = origin + session.extent.start;
  const listBottom = origin + session.extent.end - target.offsetHeight;
  let reference = null;
  if (top >= listBottom - EDGE_SLOT_TOLERANCE) {
    reference = null;
  } else if (top <= listTop + EDGE_SLOT_TOLERANCE) {
    reference = items.find((sibling) => sibling !== item) ?? null;
  } else {
    for (const sibling of items) {
      if (sibling === item) continue;
      const box = session.layout.get(sibling);
      if (box && centre < origin + box.top + box.height / 2) {
        reference = sibling;
        break;
      }
    }
  }
  if (reference !== next) {
    cacheLayout(flip(container, () => moveNodeBefore(container, item, reference), { exclude: target }));
    session.moved = true;
  }

  const layoutTop = origin + (session.layout.get(item)?.top ?? 0);
  applyOffset(top - layoutTop);
  if (scrolling) session.pendingFrame = requestAnimationFrame(dragFrame);
};

const onPointerMove = (event) => {
  if (!session || session.kind !== "live" || event.pointerId !== session.pointerId) return;
  session.pointerY = event.clientY;
  if (session.pendingFrame == null) session.pendingFrame = requestAnimationFrame(dragFrame);
};

// Settle the dragged item from where it is held into its slot. A slot that
// lands partly outside a scroll window is scrolled into view first, with the
// offset compensated so the item does not jump.
const settle = (target, container, scroller) => {
  if (scroller) {
    const view = scroller.getBoundingClientRect();
    const viewTop = view.top + scroller.clientTop;
    const viewBottom = viewTop + scroller.clientHeight;
    const rect = target.getBoundingClientRect();
    const slotTop = rect.top - session.offset;
    const slotBottom = slotTop + rect.height;
    const shift = slotTop < viewTop ? slotTop - viewTop : slotBottom > viewBottom ? slotBottom - viewBottom : 0;
    if (shift) {
      const before = scroller.scrollTop;
      scroller.scrollTop = before + shift;
      applyOffset(session.offset + (scroller.scrollTop - before));
    }
  }
  const from = session.offset;
  session.follow?.cancel();
  session.follow = null;
  session.target.style.translate = "";
  const { duration, easing } = resolveMotionTiming(container, "--move-300");
  if (!from || duration === 0 || typeof target.animate !== "function") return;
  runningMoves.get(target)?.cancel();
  const animation = target.animate(
    [{ translate: `0 ${from}px` }, { translate: "0 0" }],
    { duration, easing },
  );
  runningMoves.set(target, animation);
};

// Where a held row is let go: the row settles, and the move is said.
const endLive = (event) => {
  if (!session || session.kind !== "live" || (event && event.pointerId !== session.pointerId)) return;
  const { item, container, target, scroller, pointerId, pendingFrame, root, moved, whole } = session;

  if (pendingFrame != null) cancelAnimationFrame(pendingFrame);
  if (root) root.removeAttribute(ACTIVE_ROOT_DRAG_ATTRIBUTE);

  container.removeEventListener("pointermove", onPointerMove);
  container.removeEventListener("pointerup", endLive);
  container.removeEventListener("pointercancel", endLive);
  container.removeEventListener("lostpointercapture", endLive);
  try {
    container.releasePointerCapture(pointerId);
  } catch (_) {
    /* capture already gone */
  }

  settle(target, container, scroller);
  item.removeAttribute("data-dragged");
  item.setAttribute("aria-grabbed", "false");
  session = null;
  if (whole) armClickSwallow();
  if (moved) reportMove(item, container, root);
};

// reorder-style live: the row follows the pointer from where it was taken.
const startLive = ({ item, container, root, pointerId, startY, whole }) => {
  captureFixedSlots(container); // snapshot label order before the first move
  const target = animationTargetFor(item, fixedSlotLabels.has(container));
  runningMoves.get(target)?.cancel();
  session = {
    kind: "live",
    item,
    container,
    target,
    root,
    whole,
    scroller: scrollWindowFor(container),
    pointerId,
    moved: false,
    startY,
    pointerY: startY,
    grabTop: target.getBoundingClientRect().top,
    offset: 0,
    follow: null,
    layout: new Map(),
    extent: { start: 0, end: 0 },
    pendingFrame: null,
  };
  if (typeof target.animate === "function") {
    session.follow = target.animate(
      [{ translate: "0 0px" }, { translate: "0 0px" }],
      { duration: 1, fill: "forwards" },
    );
    session.follow.pause();
  }
  if (root) root.setAttribute(ACTIVE_ROOT_DRAG_ATTRIBUTE, "");
  item.setAttribute("data-dragged", "");
  item.setAttribute("aria-grabbed", "true");
  // Rows still sliding from the last move take their place first, so the
  // places the drag measures are their slots, not a frame of the slide.
  itemsOf(container).forEach((row) => runningMoves.get(row)?.finish());
  cacheLayout(new Map(syncPositions(container).map((row) => [row, row.getBoundingClientRect()])));

  // Capture on the stable container, not the row — the row gets moved during
  // the drag, which would release a capture held on it (or its handle).
  try {
    container.setPointerCapture(pointerId);
  } catch (_) {
    /* capture unsupported — pointer events still bubble to the container */
  }
  container.addEventListener("pointermove", onPointerMove);
  container.addEventListener("pointerup", endLive);
  container.addEventListener("pointercancel", endLive);
  container.addEventListener("lostpointercapture", endLive);
};

// --- reorder-style indicator -----------------------------------------------
//
// The rows stay where they are while one is held, so nothing shifts under the
// pointer. The held row dims in place (data-drag-source), a copy of it
// (.reorder-ghost) is carried by the pointer, which keeps the point where the
// row was taken, and a line (.reorder-drop) stands in the gap where it will
// land: the gap above the row under the pointer in its upper half, the gap
// below it in its lower half. Over the held row itself the line shows its own
// place, and a release there moves nothing. The copy and the line are
// children of the root, so the consumer's own rules draw them, and stand in
// the top layer, so no box that clips the root cuts them.

const COPY_DROPS = [
  "id",
  "tabindex",
  "data-dragged",
  "data-drag-source",
  "data-reorder-item",
  "aria-grabbed",
  "aria-posinset",
  "aria-setsize",
];

// A copied element never runs: a custom element in the copy becomes a plain
// element with its classes and what it drew. No rule written for the host's
// tag reaches that element, so it takes the display the host had; a host that
// was a block would otherwise wrap its content as a line of text. Nothing in
// the copy keeps an id, and no field keeps its name (a copied radio would take
// its group's choice).
const isHost = (element) => element.localName.includes("-");

const standIn = (element, tag, display) => {
  const stand = document.createElement(tag);
  for (const { name, value } of Array.from(element.attributes)) stand.setAttribute(name, value);
  if (display) stand.style.display = display;
  stand.append(...Array.from(element.childNodes));
  return stand;
};

const heldCopy = (item) => {
  const ghost = document.createElement("div");
  ghost.className = "reorder-ghost";
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("popover", "manual");
  // The System's node: a root that is an element host does not take it for
  // the author's content.
  ghost.setAttribute("data-content-system", "");
  ghost.inert = true;

  let copy = item.cloneNode(true);
  // The copy has the row's structure, so its hosts pair with the row's in order.
  const displays = [item, ...item.querySelectorAll("*")].filter(isHost).map((host) => getComputedStyle(host).display);
  const hosts = [copy, ...copy.querySelectorAll("*")].filter(isHost);
  hosts.forEach((host, index) => {
    if (host === copy) copy = standIn(host, "div", displays[index]);
    else host.replaceWith(standIn(host, "span", displays[index]));
  });
  for (const name of COPY_DROPS) copy.removeAttribute(name);
  for (const element of Array.from(copy.querySelectorAll("[id], [name], [for]"))) {
    element.removeAttribute("id");
    element.removeAttribute("name");
    element.removeAttribute("for");
  }
  // A label pinned to its position stays with the position, not with the copy.
  for (const slot of Array.from(copy.querySelectorAll(FIXED_SLOT_SELECTOR))) slot.style.visibility = "hidden";

  if (item.matches("tr")) {
    // A table row keeps its cells' widths inside a table of its own.
    const table = document.createElement("table");
    table.className = item.closest("table")?.className ?? "";
    const body = document.createElement("tbody");
    const cells = Array.from(item.children);
    Array.from(copy.children).forEach((cell, index) => {
      const width = cells[index]?.getBoundingClientRect().width;
      if (width) cell.style.inlineSize = `${width}px`;
    });
    body.append(copy);
    table.append(body);
    ghost.append(table);
  } else {
    ghost.append(copy);
  }
  return ghost;
};

const dropLine = () => {
  const line = document.createElement("div");
  line.className = "reorder-drop";
  line.setAttribute("aria-hidden", "true");
  line.setAttribute("popover", "manual");
  line.setAttribute("data-content-system", "");
  return line;
};

const showInTopLayer = (element) => {
  try {
    element.showPopover();
    return true;
  } catch (_) {
    // No top layer here: the element stays over the root, placed against the viewport.
    element.style.position = "fixed";
    return false;
  }
};

// The place under the pointer: the index the held row would take among the
// rows, the row it would stand before, and the line of that gap.
const dropPlace = () => {
  const { container, item, x, y } = session;
  const items = itemsOf(container);
  const own = items.indexOf(item);
  if (own < 0) return null;
  const box = container.getBoundingClientRect();
  if (x < box.left || x > box.right) return null;
  const rects = items.map((row) => row.getBoundingClientRect());
  let at = rects.findIndex((rect) => rect.height > 0 && y < rect.bottom);
  // Below the last row is the lower part of the last row.
  if (at === -1) at = rects.length - 1;
  const rect = rects[at];
  let before;
  if (at === own) before = y - rect.top <= rect.bottom - y ? own : own + 1;
  else before = y < (rect.top + rect.bottom) / 2 ? at : at + 1;
  const upper = rects[before - 1];
  const lower = rects[before];
  // Midway between two rows, or the open edge of the first or last.
  const line = upper && lower ? (upper.bottom + lower.top) / 2 : upper ? upper.bottom : lower.top;
  return {
    reference: items[before] ?? null,
    // The row's own place, above or below it: a release there moves nothing.
    stays: before === own || before === own + 1,
    line,
    left: box.left,
    width: box.width,
    key: `${before}:${Math.round(line)}:${Math.round(box.left)}:${Math.round(box.width)}`,
  };
};

const paintDrop = (drop) => {
  const { line, scroller } = session;
  let shown = Boolean(drop);
  if (shown && scroller) {
    // Inside a scroll window the line shows only where the window does.
    const view = scroller.getBoundingClientRect();
    shown = drop.line >= view.top + scroller.clientTop - 1 && drop.line <= view.top + scroller.clientTop + scroller.clientHeight + 1;
  }
  if (!shown) {
    line.style.display = "none";
    return;
  }
  line.style.display = "";
  line.style.top = `${drop.line}px`;
  line.style.left = `${drop.left}px`;
  line.style.inlineSize = `${drop.width}px`;
};

// The window scrolls while the pointer stands in an edge zone one row tall.
const edgeScroll = () => {
  const { scroller, y, zone } = session;
  if (!scroller) return false;
  const view = scroller.getBoundingClientRect();
  const top = view.top + scroller.clientTop;
  const bottom = top + scroller.clientHeight;
  let step = 0;
  if (y < top + zone) step = -Math.ceil(AUTOSCROLL_MAX_STEP * Math.min(1, (top + zone - y) / zone));
  else if (y > bottom - zone) step = Math.ceil(AUTOSCROLL_MAX_STEP * Math.min(1, (y - (bottom - zone)) / zone));
  if (!step) return false;
  const before = scroller.scrollTop;
  scroller.scrollTop = before + step;
  return scroller.scrollTop !== before;
};

// One frame of the drag: the copy keeps under the pointer the point where the
// row was taken, and the line is redrawn only when the place changes.
const indicatorFrame = () => {
  if (!session || session.kind !== "indicator") return;
  session.pendingFrame = null;
  const scrolling = edgeScroll();
  // Read against where the copy stands now, so the top layer and
  // right-to-left text place it the same way.
  const stands = session.ghost.getBoundingClientRect();
  session.shiftX += session.x - session.grabX - stands.left;
  session.shiftY += session.y - session.grabY - stands.top;
  session.ghost.style.translate = `${session.shiftX}px ${session.shiftY}px`;
  const drop = dropPlace();
  if (drop?.key !== session.drop?.key) {
    session.drop = drop;
    paintDrop(drop);
  }
  if (scrolling) session.pendingFrame = requestAnimationFrame(indicatorFrame);
};

const onIndicatorMove = (event) => {
  if (!session || session.kind !== "indicator" || event.pointerId !== session.pointerId) return;
  session.x = event.clientX;
  session.y = event.clientY;
  if (session.pendingFrame == null) session.pendingFrame = requestAnimationFrame(indicatorFrame);
};

// Release asks for the place under the pointer; a cancel (Escape, a lost
// pointer) leaves every row where it was.
const endIndicator = (release) => {
  if (!session || session.kind !== "indicator") return;
  const { item, container, root, pointerId, pendingFrame, ghost, line } = session;
  if (pendingFrame != null) cancelAnimationFrame(pendingFrame);
  // The place is read where the pointer lifts.
  const drop = release ? dropPlace() : null;

  container.removeEventListener("pointermove", onIndicatorMove);
  container.removeEventListener("pointerup", onIndicatorUp);
  container.removeEventListener("pointercancel", onIndicatorCancel);
  container.removeEventListener("lostpointercapture", onIndicatorCancel);
  document.removeEventListener("touchmove", holdPage);
  try {
    container.releasePointerCapture(pointerId);
  } catch (_) {
    /* capture already gone */
  }
  for (const part of [ghost, line]) {
    try {
      part.hidePopover();
    } catch (_) {
      /* never reached the top layer */
    }
    part.remove();
  }
  if (root) root.removeAttribute(ACTIVE_ROOT_DRAG_ATTRIBUTE);
  item.removeAttribute("data-drag-source");
  item.setAttribute("aria-grabbed", "false");
  session = null;
  armClickSwallow();
  if (!drop || drop.stays) return;
  captureFixedSlots(container); // snapshot label order before the move
  flip(container, () => moveNodeBefore(container, item, drop.reference));
  reportMove(item, container, root);
};

function onIndicatorUp(event) {
  if (!session || session.kind !== "indicator" || event.pointerId !== session.pointerId) return;
  session.x = event.clientX;
  session.y = event.clientY;
  endIndicator(true);
}

function onIndicatorCancel(event) {
  if (session?.kind === "indicator" && event.pointerId === session.pointerId) endIndicator(false);
}

// A held finger moves the row, not the page.
function holdPage(event) {
  if (event.cancelable) event.preventDefault();
}

const startIndicator = ({ item, container, root, pointerId, startX, startY, x, y }) => {
  const held = item.getBoundingClientRect();
  const ghost = heldCopy(item);
  const line = dropLine();
  // The consumer may trim the copy before it shows (a row whose open fields
  // would make it as tall as the row itself).
  root.dispatchEvent(new CustomEvent("reorder-copy", { bubbles: true, detail: { item, copy: ghost } }));
  session = {
    kind: "indicator",
    item,
    container,
    root,
    pointerId,
    scroller: scrollWindowFor(container),
    zone: Math.max(held.height, 1),
    ghost,
    line,
    grabX: startX - held.left,
    grabY: startY - held.top,
    shiftX: 0,
    shiftY: 0,
    x,
    y,
    drop: null,
    pendingFrame: null,
  };
  root.setAttribute(ACTIVE_ROOT_DRAG_ATTRIBUTE, "");
  item.setAttribute("data-drag-source", "");
  item.setAttribute("aria-grabbed", "true");
  syncPositions(container);
  // The copy is the held row's box: its width, whatever the copy holds.
  ghost.style.inlineSize = `${held.width}px`;
  line.style.display = "none";
  root.append(ghost, line);
  showInTopLayer(ghost);
  showInTopLayer(line);
  try {
    container.setPointerCapture(pointerId);
  } catch (_) {
    /* capture unsupported — pointer events still bubble to the container */
  }
  container.addEventListener("pointermove", onIndicatorMove);
  container.addEventListener("pointerup", onIndicatorUp);
  container.addEventListener("pointercancel", onIndicatorCancel);
  container.addEventListener("lostpointercapture", onIndicatorCancel);
  document.addEventListener("touchmove", holdPage, { passive: false });
  indicatorFrame();
};

// --- pressing --------------------------------------------------------------
//
// A press on a handle with reorder-style live takes the row at once. Every
// other press (a row with reorder-handle invisible, a handle with
// reorder-style indicator) is a click until it travels (a mouse or a pen) or
// is held still (a finger on a row); then the row is held.

const clearPress = () => {
  if (!press) return;
  window.clearTimeout(press.hold);
  document.removeEventListener("pointermove", onPressMove);
  document.removeEventListener("pointerup", onPressEnd);
  document.removeEventListener("pointercancel", onPressEnd);
  press = null;
};

const startDrag = () => {
  const taken = press;
  clearPress();
  if (!taken || session || !taken.item.isConnected || taken.item.parentElement !== taken.container) return;
  if (taken.style === "indicator") startIndicator(taken);
  else startLive(taken);
};

function onPressMove(event) {
  if (!press || event.pointerId !== press.pointerId) return;
  press.x = event.clientX;
  press.y = event.clientY;
  if (Math.hypot(press.x - press.startX, press.y - press.startY) < DRAG_DISTANCE) return;
  // A finger that moves before it is held scrolls the page.
  if (press.touch) clearPress();
  else startDrag();
}

function onPressEnd(event) {
  if (press && event.pointerId === press.pointerId) clearPress();
}

const armClickSwallow = () => {
  swallowClick = true;
  window.setTimeout(() => {
    swallowClick = false;
  });
};

const onPointerDown = (event) => {
  if (session || press) return;
  if (event.isPrimary === false) return;
  if (event.button != null && event.button !== 0) return; // primary button / touch only
  const target = event.target instanceof Element ? event.target : null;
  const found = movableRow(target);
  if (!target || !found) return;
  const { item, root } = found;
  const container = item.parentElement;
  const handle = target.closest(HANDLE_SELECTOR);
  const onHandle = Boolean(handle && item.contains(handle));
  const whole = modeOf(root) === "invisible";
  // A handle the markup still holds does not show with invisible; the row is grabbed.
  if (whole ? !grabsRow(target, item) : !onHandle) return;
  const style = styleOf(root);
  const taken = {
    item,
    container,
    root,
    style,
    whole,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    x: event.clientX,
    y: event.clientY,
    // The handle never scrolls the page (touch-action none); a row does.
    touch: event.pointerType === "touch" && whole,
    hold: 0,
  };

  if (!whole) event.preventDefault(); // stop text selection and native anchor drag
  if (!whole && style === "live") {
    startLive(taken);
    return;
  }
  press = taken;
  if (taken.touch) taken.hold = window.setTimeout(() => { if (press === taken) startDrag(); }, TOUCH_HOLD_MS);
  document.addEventListener("pointermove", onPressMove);
  document.addEventListener("pointerup", onPressEnd);
  document.addEventListener("pointercancel", onPressEnd);
};

// A finger held on a row picks it up instead of opening the context menu.
const onContextMenu = (event) => {
  if (press?.touch || (session && event.pointerType === "touch")) event.preventDefault();
};

// --- keyboard --------------------------------------------------------------

// Escape puts a row held with reorder-style indicator back. It is heard
// first, so the same key does not also close the dialog or the menu the list
// stands in.
const onEscape = (event) => {
  if (event.key !== "Escape" || session?.kind !== "indicator") return;
  event.preventDefault();
  event.stopPropagation();
  endIndicator(false);
};

const onKeyDown = (event) => {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  // A control in the row (Toggle Group, Select listbox) already used the key.
  if (event.defaultPrevented) return;
  const target = event.target instanceof Element ? event.target : null;
  const found = movableRow(target);
  if (!target || !found) return;
  const { item, root } = found;
  const whole = modeOf(root) === "invisible";
  const handle = target.closest(HANDLE_SELECTOR);
  if (event.altKey) {
    // Alt with an arrow key moves the row from any of its controls, except
    // one where the keys already mean something.
    if (target.closest(ALT_ARROW_OWNER_SELECTOR)) return;
  } else if (whole) {
    // A keyboard-only button can move the row even when it has no drawn handle.
    if (!handle && target !== item) return;
  } else {
    if (!item.querySelector(HANDLE_SELECTOR)) return;
    if (!handle && target.closest(TEXT_ENTRY_SELECTOR)) return;
    // A row that holds many controls of its own (a Repeater row: a disclosure,
    // a menu, the product's fields) asks that only its handle move it.
    if (!handle && item.closest('[data-reorder-keys="handle"]')) return;
  }
  // The handle keeps focus; with no handle, the control that had it, else the row.
  const keeper = handle instanceof HTMLElement ? handle : null;
  const moved = stepRow(item, root, event.key === "ArrowDown" ? 1 : -1, keeper, item);
  if (moved || handle) event.preventDefault();
};

// One slot earlier (-1) or later (1): the row slides to its place, the move
// is said and the root hears it. The control that had focus keeps it,
// wherever the move left it. False when the row stands at that end.
const stepRow = (item, root, delta, keeper = null, fallback = null) => {
  const container = item.parentElement;
  if (!container) return false;
  const items = itemsOf(container);
  const index = items.indexOf(item);
  const targetIndex = index + delta;
  if (index < 0 || targetIndex < 0 || targetIndex >= items.length) return false;

  captureFixedSlots(container); // snapshot label order before the move
  const reference = delta > 0 ? items[targetIndex + 1] ?? null : items[targetIndex];
  const focused = document.activeElement;
  flip(container, () => moveNodeBefore(container, item, reference));
  const keep = keeper ?? (focused instanceof HTMLElement && item.contains(focused) ? focused : fallback);
  if (keep && document.activeElement !== keep) keep.focus?.();
  reportMove(item, container, root);
  return true;
};

// A move by a command, not a key or a drag: a row of a root whose rows move
// goes one slot earlier (a negative delta) or later, exactly as the arrow
// keys move it.
function moveItem(item, delta) {
  const found = item instanceof Element ? movableRow(item) : null;
  if (!found || found.item !== item || session) return false;
  return stepRow(item, found.root, delta < 0 ? -1 : 1);
}

// The handle is a drag affordance, never a link or activator — swallow its
// click so grabbing it does not navigate the surrounding anchor/button row.
// The click a drag's release makes is swallowed too: it is not a press.
const onClick = (event) => {
  if (swallowClick) {
    swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  const handle = event.target instanceof Element ? event.target.closest(HANDLE_SELECTOR) : null;
  if (handle && activeRoot(handle)) {
    event.preventDefault();
    event.stopPropagation();
  }
};

// Reorderable rows are usually anchors (draggable by default), so the browser
// would start a native drag the moment the pointer moves — hijacking the
// pointer stream and cancelling the reorder. Suppress native drag on any row
// inside an active reorder root so pointer dragging stays in control.
const onDragStart = (event) => {
  if (movableRow(event.target)) event.preventDefault();
};

// --- init ------------------------------------------------------------------

const init = () => {
  if (typeof document === "undefined") return;
  const runtime = sharedRuntime();
  if (runtime.init !== init) { runtime.init(); return; }
  if (initialized) return;
  initialized = true;
  document.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("dragstart", onDragStart);
  document.addEventListener("contextmenu", onContextMenu);
  document.addEventListener("keydown", onEscape, true);
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("click", onClick, true);
  refreshPositions();
};

// Seed aria-posinset / aria-setsize for any reorderable list already present.
function refreshPositions() {
  if (typeof document === "undefined") return;
  document.querySelectorAll(ACTIVE_ROOT_SELECTOR).forEach((root) => {
    const item = root.querySelector(ITEM_SELECTOR);
    if (item?.parentElement) syncPositions(item.parentElement);
  });
}

export function refreshReorderHandlePositions() {
  sharedRuntime()?.refresh();
}

export function initReorderHandleBehavior() {
  init();
}

export function moveReorderHandleItem(item, delta) {
  return Boolean((sharedRuntime()?.move ?? moveItem)(item, delta));
}

export function autoInitReorderHandleBehavior() {
  if (typeof document === "undefined") return;
  const runtime = sharedRuntime();
  if (document.readyState === "loading") {
    if (runtime.scheduled) return;
    runtime.scheduled = true;
    document.addEventListener("DOMContentLoaded", runtime.init, { once: true });
  } else {
    runtime.init();
  }
}

autoInitReorderHandleBehavior();
