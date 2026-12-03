// =============================================================================
// Selection gestures
//
// The shortcuts every list of selectable items shares, whatever draws it (a
// Table's rows, a grid of Cards):
//
// - A plain press on an item's Checkbox is the Checkbox's own. The gestures
//   only remember that item as the anchor of the next range.
// - Shift+click, or Shift+Space on a focused Checkbox, sets every item from
//   the anchor to this one to the state this one would take: a range selects,
//   or clears, in one press (the keyboard and single-pointer alternative to the
//   sweep, WCAG 2.1.1 and 2.5.7).
// - A press on a Checkbox dragged across other items sweeps them: every item
//   from the pressed one to the one under the pointer takes the state the
//   press gave; moving back gives the others their state again, Escape puts
//   every item back, and the list scrolls when the pointer holds near its edge.
//   A touch press keeps scrolling the page.
//
// A grid that opts in with marquee() also takes the file manager's gestures:
//
// - A mouse or pen press dragged from anywhere in the root outside a control,
//   or from an item, draws a rectangle: the items it touches are the
//   selection. With Shift held at the press, every item it touches turns over
//   instead (selected ones clear, others join), and Shift+click on an item
//   turns that one over. Escape puts the selection back; the list scrolls at
//   its edge as a sweep does.
// - Items often stand flush with the root's edge, which leaves no ground to
//   start from, so the product may name a wider area(): an ancestor that
//   belongs to the list. Outside the root a rectangle starts only from bare
//   ground there (not a control, text or a picture), and it is drawn from
//   where it was pressed.
// - While touchSelecting() is true (a selection mode a held touch started), a
//   tap on an item turns it over, and a touch dragged sideways across items
//   sweeps them; a vertical drag still scrolls.
//
// The consumer owns the selection. The gestures only ask for the next one
// through request(); a refused request leaves the items as they were. Items
// added by a range join after the selection in the order the range runs.
// =============================================================================

/** The Selection Marquee's colours: blue (the System blue of the focus ring), gray, brand. */
export const SELECTION_MARQUEE_COLORS = ["blue", "gray", "brand"] as const;
export type SelectionMarqueeColor = (typeof SELECTION_MARQUEE_COLORS)[number];

export type SelectionGestureItem = {
  id: string;
  /** The item's selection control, such as its n-checkbox host. */
  control: Element;
  /** What a sweep passes over: the row or the Card that holds the control. */
  target: Element;
  disabled?: boolean;
};

export type SelectionGestureOptions = {
  /** The items in their listed order. Read at the start of every gesture. */
  items: () => SelectionGestureItem[];
  /** The ids selected now, in the consumer's order. */
  selected: () => readonly string[];
  /** Ask for the next selection. */
  request: (next: string[]) => void;
  /** Opt in to the rectangle and Shift toggling: the region that holds the items. */
  marquee?: () => HTMLElement | null;
  /** A wider region a rectangle may also start in: an ancestor of the root the product names. */
  area?: () => HTMLElement | null;
  /** The rectangle's colour, read as each rectangle starts; blue when omitted. */
  marqueeColor?: () => SelectionMarqueeColor;
  /** True while a touch selection mode is on: taps turn items over. */
  touchSelecting?: () => boolean;
};

export type SelectionGestures = { disconnect: () => void };

type Sweep = {
  items: SelectionGestureItem[];
  base: string[];
  start: number;
  current: number;
  state: boolean;
  sweeping: boolean;
  pointerId: number;
  x: number;
  y: number;
  /** A touch press waiting to learn whether it sweeps (sideways) or scrolls. */
  touch?: { x: number; y: number };
};

type Marquee = {
  items: SelectionGestureItem[];
  base: string[];
  /** The region that holds the items: the press is kept relative to it, so a scroll keeps it. */
  anchor: HTMLElement;
  /** Where the rectangle is drawn: the area the product named, or the root. */
  host: HTMLElement;
  pointerId: number;
  toggle: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  box: HTMLElement | null;
  last: string;
};

// How near the scroller's edge the held pointer starts scrolling, the most it
// scrolls in one frame, how far a press travels before it draws or sweeps,
// and the hold that selects on touch (Card's): a tap that long was a hold.
// Behaviour, not paint: no token describes them.
const EDGE = 48;
const STEP = 16;
const SLOP = 4;
const TOUCH_SLOP = 8;
const TOUCH_HOLD_MS = 400;

// A press on one of these is its own, not a gesture's.
const INTERACTIVE = 'a[href], button, input, select, textarea, label, summary, [role="button"], [role="link"], [contenteditable]:not([contenteditable="false"])';

const indexOfControl = (items: SelectionGestureItem[], node: EventTarget | null): number =>
  node instanceof Node ? items.findIndex((item) => item.control.contains(node)) : -1;

const indexOfTarget = (items: SelectionGestureItem[], node: EventTarget | null): number =>
  node instanceof Node ? items.findIndex((item) => item.target.contains(node)) : -1;

// A press on an item outside its control and outside any other control in it.
function indexOfItemBody(items: SelectionGestureItem[], node: EventTarget | null): number {
  const index = indexOfTarget(items, node);
  if (index < 0 || !(node instanceof Element)) return index;
  if (items[index].control.contains(node)) return -1;
  const control = node.closest(INTERACTIVE);
  return control && items[index].target.contains(control) ? -1 : index;
}

// Outside the list a rectangle starts only from bare ground: a press on a
// control, on text or on a picture is that thing's own.
function bareGround(target: Element): boolean {
  if (target.closest(INTERACTIVE) || target.matches("img, picture, video, canvas, svg, iframe, object, embed")) return false;
  for (const node of target.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) return false;
  }
  return true;
}

function scrollerOf(root: Element): Element {
  for (let node = root.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) return node;
  }
  return root.ownerDocument.scrollingElement ?? root.ownerDocument.documentElement;
}

/** The selection once the items from `from` to `to` take `state`. */
export function rangeSelection(base: readonly string[], items: SelectionGestureItem[], from: number, to: number, state: boolean): string[] {
  const [low, high] = from <= to ? [from, to] : [to, from];
  const range = items.slice(low, high + 1).filter((item) => !item.disabled).map((item) => item.id);
  if (!state) {
    const leaving = new Set(range);
    return base.filter((id) => !leaving.has(id));
  }
  const ordered = from <= to ? range : range.reverse();
  return [...base, ...ordered.filter((id) => !base.includes(id))];
}

/**
 * The selection a rectangle gives. Plain, the items it touches replace the
 * listed ones (an id a filter hid stays). Toggling, each touched item turns
 * over: selected ones leave, the others join in listed order.
 */
export function marqueeSelection(base: readonly string[], items: SelectionGestureItem[], touched: ReadonlySet<string>, toggle: boolean): string[] {
  const enabled = items.filter((item) => !item.disabled);
  if (toggle) {
    const kept = base.filter((id) => !touched.has(id));
    return [...kept, ...enabled.map((item) => item.id).filter((id) => touched.has(id) && !base.includes(id))];
  }
  const listed = new Set(items.map((item) => item.id));
  return [...base.filter((id) => !listed.has(id)), ...enabled.map((item) => item.id).filter((id) => touched.has(id))];
}

export function installSelectionGestures(root: HTMLElement, options: SelectionGestureOptions): SelectionGestures {
  const doc = root.ownerDocument;
  const win = doc.defaultView ?? window;
  let anchor: string | null = null;
  let sweep: Sweep | null = null;
  let marquee: Marquee | null = null;
  let swallowClick = false;
  let spaceHeld = false;
  let frame = 0;
  let press: { type: string; time: number } = { type: "", time: 0 };

  const isSelected = (id: string): boolean => options.selected().includes(id);

  const range = (items: SelectionGestureItem[], from: number, to: number): void => {
    const state = !isSelected(items[to].id);
    options.request(rangeSelection(options.selected(), items, from, to, state));
    anchor = items[to].id;
  };

  // A range from the anchor, or the item alone when there is none yet.
  const extend = (items: SelectionGestureItem[], index: number): void => {
    const from = anchor === null ? -1 : items.findIndex((item) => item.id === anchor);
    range(items, from >= 0 ? from : index, index);
  };

  // One item turns over.
  const turnOver = (item: SelectionGestureItem): void => {
    const selected = options.selected();
    options.request(selected.includes(item.id) ? selected.filter((id) => id !== item.id) : [...selected, item.id]);
    anchor = item.id;
  };

  const indexAt = (items: SelectionGestureItem[], x: number, y: number): number => {
    const hit = root.ownerDocument.elementFromPoint(x, y);
    return hit ? items.findIndex((item) => item.target.contains(hit)) : -1;
  };

  const sweepTo = (x: number, y: number): void => {
    if (!sweep) return;
    const index = indexAt(sweep.items, x, y);
    // Between items, or off the list: the sweep keeps its last reach.
    if (index < 0 || (index === sweep.current && sweep.sweeping)) return;
    if (!sweep.sweeping) {
      if (index === sweep.start) return;
      sweep.sweeping = true;
      win.getSelection()?.removeAllRanges();
    }
    sweep.current = index;
    options.request(rangeSelection(sweep.base, sweep.items, sweep.start, index, sweep.state));
  };

  // The rectangle from the press to the pointer, drawn in its host and kept
  // inside the host's box; every item it touches is in the selection it asks
  // for. The press stays where it was on the page however the list scrolls.
  const drawMarquee = (): void => {
    if (!marquee) return;
    const { host } = marquee;
    const anchor = marquee.anchor.getBoundingClientRect();
    const frame = host.getBoundingClientRect();
    const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
    const startX = anchor.left + marquee.startX;
    const startY = anchor.top + marquee.startY;
    const endX = clamp(marquee.x, frame.left, frame.right);
    const endY = clamp(marquee.y, frame.top, frame.bottom);
    const area = { left: Math.min(startX, endX), top: Math.min(startY, endY), right: Math.max(startX, endX), bottom: Math.max(startY, endY) };
    if (!marquee.box) {
      marquee.box = root.ownerDocument.createElement("div");
      marquee.box.className = "selection-marquee";
      marquee.box.setAttribute("aria-hidden", "true");
      const color = options.marqueeColor?.() ?? "blue";
      marquee.box.setAttribute("data-color", SELECTION_MARQUEE_COLORS.includes(color) ? color : "blue");
      // The host holds the rectangle; one that is not positioned is, while it is drawn.
      host.setAttribute("data-selection-marquee", getComputedStyle(host).position === "static" ? "relative" : "");
      host.append(marquee.box);
      win.getSelection()?.removeAllRanges();
    }
    // In the host's own padding box.
    const originX = frame.left + host.clientLeft - host.scrollLeft;
    const originY = frame.top + host.clientTop - host.scrollTop;
    Object.assign(marquee.box.style, { left: `${area.left - originX}px`, top: `${area.top - originY}px`, width: `${area.right - area.left}px`, height: `${area.bottom - area.top}px` });
    const touched = new Set<string>();
    for (const item of marquee.items) {
      const box = item.target.getBoundingClientRect();
      if (box.right > area.left && box.left < area.right && box.bottom > area.top && box.top < area.bottom) touched.add(item.id);
    }
    const next = marqueeSelection(marquee.base, marquee.items, touched, marquee.toggle);
    const key = next.join("\n");
    if (key === marquee.last) return;
    marquee.last = key;
    options.request(next);
  };

  // While the pointer holds near the scroller's edge the list scrolls, and the
  // sweep or the rectangle reaches what comes into view.
  const edgeScroll = (): void => {
    frame = 0;
    const y = sweep?.sweeping ? sweep.y : marquee?.box ? marquee.y : null;
    if (y === null) return;
    const scroller = scrollerOf(root);
    const viewport = scroller === root.ownerDocument.scrollingElement || scroller === root.ownerDocument.documentElement;
    const top = viewport ? 0 : scroller.getBoundingClientRect().top;
    const bottom = viewport ? win.innerHeight : scroller.getBoundingClientRect().bottom;
    const delta = y < top + EDGE ? -Math.ceil(((top + EDGE - y) / EDGE) * STEP)
      : y > bottom - EDGE ? Math.ceil(((y - (bottom - EDGE)) / EDGE) * STEP)
        : 0;
    if (delta === 0) return;
    const before = scroller.scrollTop;
    scroller.scrollTop = before + delta;
    if (scroller.scrollTop === before) return;
    if (sweep) sweepTo(sweep.x, sweep.y);
    else drawMarquee();
    frame = win.requestAnimationFrame(edgeScroll);
  };

  const finish = (): void => {
    win.removeEventListener("pointermove", onPointerMove, true);
    win.removeEventListener("pointerup", onPointerUp, true);
    win.removeEventListener("pointercancel", onPointerCancel, true);
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
    sweep = null;
    if (marquee) {
      marquee.box?.remove();
      marquee.host.removeAttribute("data-selection-marquee");
    }
    marquee = null;
    doc.removeEventListener("selectstart", onSelectStart, true);
    doc.removeEventListener("dragstart", onDragStart, true);
    doc.removeEventListener("keydown", onLiveKeyDown, true);
  };

  // A gesture may leave the root, and a rectangle may start outside it: the
  // page's own text selection and picture drag stay out while one is live,
  // and Escape is heard wherever focus is.
  const listen = (): void => {
    win.addEventListener("pointermove", onPointerMove, true);
    win.addEventListener("pointerup", onPointerUp, true);
    win.addEventListener("pointercancel", onPointerCancel, true);
    doc.addEventListener("selectstart", onSelectStart, true);
    doc.addEventListener("dragstart", onDragStart, true);
    doc.addEventListener("keydown", onLiveKeyDown, true);
  };

  // A press that may become a rectangle. It is drawn in the area the product
  // named when that holds the root, else in the root.
  const startMarquee = (event: PointerEvent, region: HTMLElement, items: SelectionGestureItem[]): void => {
    finish();
    const anchor = region.getBoundingClientRect();
    const area = options.area?.();
    marquee = {
      items,
      base: [...options.selected()],
      anchor: region,
      host: area && area !== root && area.contains(root) ? area : root,
      pointerId: event.pointerId,
      toggle: event.shiftKey,
      startX: event.clientX - anchor.left,
      startY: event.clientY - anchor.top,
      x: event.clientX,
      y: event.clientY,
      box: null,
      last: options.selected().join("\n"),
    };
    listen();
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (marquee && event.pointerId === marquee.pointerId) {
      marquee.x = event.clientX;
      marquee.y = event.clientY;
      if (!marquee.box) {
        const anchor = marquee.anchor.getBoundingClientRect();
        if (Math.hypot(event.clientX - (anchor.left + marquee.startX), event.clientY - (anchor.top + marquee.startY)) < SLOP) return;
      }
      drawMarquee();
      if (!frame) frame = win.requestAnimationFrame(edgeScroll);
      return;
    }
    if (!sweep || event.pointerId !== sweep.pointerId) return;
    sweep.x = event.clientX;
    sweep.y = event.clientY;
    // A touch decides once it has travelled: sideways sweeps, up or down
    // leaves the page to scroll.
    if (sweep.touch) {
      const dx = event.clientX - sweep.touch.x;
      const dy = event.clientY - sweep.touch.y;
      if (Math.hypot(dx, dy) < TOUCH_SLOP) return;
      if (Math.abs(dy) >= Math.abs(dx)) { finish(); return; }
      sweep.touch = undefined;
      sweep.sweeping = true;
      options.request(rangeSelection(sweep.base, sweep.items, sweep.start, sweep.start, sweep.state));
    }
    sweepTo(event.clientX, event.clientY);
    if (sweep?.sweeping && !frame) frame = win.requestAnimationFrame(edgeScroll);
  };

  // The click that ends a sweep or a rectangle is not a press on what it ends over.
  const swallowNextClick = (): void => {
    swallowClick = true;
    win.setTimeout(() => { swallowClick = false; }, 0);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (marquee && event.pointerId === marquee.pointerId) {
      if (marquee.box) swallowNextClick();
      finish();
      return;
    }
    if (!sweep || event.pointerId !== sweep.pointerId) return;
    if (sweep.sweeping) {
      anchor = sweep.items[sweep.current].id;
      swallowNextClick();
    }
    finish();
  };

  const onPointerCancel = (event: PointerEvent): void => {
    if ((sweep && event.pointerId === sweep.pointerId) || (marquee && event.pointerId === marquee.pointerId)) finish();
  };

  const onPointerDown = (event: PointerEvent): void => {
    press = { type: event.pointerType, time: event.timeStamp };
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const items = options.items();
    if (event.pointerType === "touch") {
      // Selecting on touch: a press on an item may become a sideways sweep.
      if (!options.touchSelecting?.()) return;
      const index = indexOfTarget(items, event.target);
      if (index < 0 || items[index].disabled) return;
      finish();
      const base = [...options.selected()];
      sweep = { items, base, start: index, current: index, state: !base.includes(items[index].id), sweeping: false, pointerId: event.pointerId, x: event.clientX, y: event.clientY, touch: { x: event.clientX, y: event.clientY } };
      listen();
      return;
    }
    const index = indexOfControl(items, event.target);
    if (index >= 0) {
      if (event.shiftKey || items[index].disabled) return;
      finish();
      const base = [...options.selected()];
      sweep = { items, base, start: index, current: index, state: !base.includes(items[index].id), sweeping: false, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      listen();
      return;
    }
    // The rectangle starts anywhere in the root that is not a control: from
    // an item, from the ground between items, from the room round the list.
    const region = options.marquee?.();
    if (!region || !(event.target instanceof Element)) return;
    const control = event.target.closest(INTERACTIVE);
    if (control && root.contains(control)) return;
    startMarquee(event, region, items);
  };

  // The same press outside the root, on bare ground of the area the product named.
  const startsInArea = (event: MouseEvent): HTMLElement | null => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey) return null;
    const target = event.target;
    if (!(target instanceof Element) || root.contains(target)) return null;
    const region = options.marquee?.();
    const area = options.area?.();
    return region && area && area !== root && area.contains(root) && area.contains(target) && bareGround(target) ? region : null;
  };

  const onAreaPointerDown = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    const region = startsInArea(event);
    if (region) startMarquee(event, region, options.items());
  };

  // Shift held at that press would extend the page's text selection to it.
  const onAreaMouseDown = (event: MouseEvent): void => {
    if (event.shiftKey && startsInArea(event)) event.preventDefault();
  };

  // Shift on a Checkbox, or on an item of a grid that toggles with Shift, would
  // extend the page's text selection and move focus before the click arrives;
  // neither stays. Focus still lands on the Checkbox.
  const onMouseDown = (event: MouseEvent): void => {
    if (!event.shiftKey || event.button !== 0) return;
    const items = options.items();
    const index = indexOfControl(items, event.target);
    if (index >= 0) {
      if (items[index].disabled) return;
      event.preventDefault();
      items[index].control.querySelector<HTMLElement>("input, button, [tabindex]")?.focus({ preventScroll: true });
      return;
    }
    if (options.marquee && indexOfItemBody(items, event.target) >= 0) event.preventDefault();
  };

  const onClick = (event: MouseEvent): void => {
    if (swallowClick) {
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const items = options.items();
    // Selecting on touch, a tap turns an item over instead of opening it. A
    // press held long enough to select was the hold, not a tap.
    if (press.type === "touch" && options.touchSelecting?.() && event.timeStamp - press.time < TOUCH_HOLD_MS) {
      const body = indexOfItemBody(items, event.target);
      if (body >= 0 && !items[body].disabled) {
        event.preventDefault();
        event.stopPropagation();
        turnOver(items[body]);
        return;
      }
    }
    // Shift on an item of a grid that opts in turns that item over.
    if (event.shiftKey && options.marquee) {
      const body = indexOfItemBody(items, event.target);
      if (body >= 0 && !items[body].disabled) {
        event.preventDefault();
        event.stopPropagation();
        turnOver(items[body]);
        return;
      }
    }
    const index = indexOfControl(items, event.target);
    if (index < 0 || items[index].disabled) return;
    if (!event.shiftKey || anchor === null || anchor === items[index].id) {
      anchor = items[index].id;
      return;
    }
    // The Checkbox does not toggle on its own: the range sets it with the rest.
    // The browser puts a cancelled Checkbox back only when the click is over,
    // after the consumer may already have drawn it, so the range waits for that.
    event.preventDefault();
    event.stopPropagation();
    win.setTimeout(() => extend(items, index), 0);
  };

  // Escape while a sweep or a rectangle is live puts the selection back.
  const cancel = (event: KeyboardEvent): boolean => {
    if (event.key !== "Escape" || !(sweep?.sweeping || marquee?.box)) return false;
    event.preventDefault();
    options.request((sweep ?? marquee)!.base);
    finish();
    return true;
  };

  // Heard on the document while a gesture is live: focus may be anywhere, as
  // after a rectangle drawn from bare ground outside the root.
  const onLiveKeyDown = (event: KeyboardEvent): void => {
    cancel(event);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (cancel(event)) return;
    if (event.key !== " " || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    const items = options.items();
    const index = indexOfControl(items, event.target);
    if (index < 0 || items[index].disabled) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    spaceHeld = true;
    extend(items, index);
  };

  // The release of that Space would toggle the Checkbox again.
  const onKeyUp = (event: KeyboardEvent): void => {
    if (event.key !== " " || !spaceHeld) return;
    spaceHeld = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const onSelectStart = (event: Event): void => {
    if (sweep || marquee) event.preventDefault();
  };

  // A picture dragged from a press that may draw a rectangle would start the
  // browser's own drag and cancel the pointer.
  const onDragStart = (event: DragEvent): void => {
    if (marquee) event.preventDefault();
  };

  root.addEventListener("pointerdown", onPointerDown, true);
  root.addEventListener("mousedown", onMouseDown, true);
  root.addEventListener("click", onClick, true);
  root.addEventListener("keydown", onKeyDown, true);
  root.addEventListener("keyup", onKeyUp, true);
  root.addEventListener("selectstart", onSelectStart, true);
  root.addEventListener("dragstart", onDragStart, true);
  doc.addEventListener("pointerdown", onAreaPointerDown, true);
  doc.addEventListener("mousedown", onAreaMouseDown, true);

  return {
    disconnect: () => {
      finish();
      root.removeEventListener("pointerdown", onPointerDown, true);
      root.removeEventListener("mousedown", onMouseDown, true);
      root.removeEventListener("click", onClick, true);
      root.removeEventListener("keydown", onKeyDown, true);
      root.removeEventListener("keyup", onKeyUp, true);
      root.removeEventListener("selectstart", onSelectStart, true);
      root.removeEventListener("dragstart", onDragStart, true);
      doc.removeEventListener("pointerdown", onAreaPointerDown, true);
      doc.removeEventListener("mousedown", onAreaMouseDown, true);
    },
  };
}
