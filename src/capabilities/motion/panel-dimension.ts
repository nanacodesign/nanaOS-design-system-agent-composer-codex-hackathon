// =============================================================================
// Panel-dimension motion — height / width interpolation for disclosure surfaces.
//
// Base UI exposes `--accordion-panel-height` / `--accordion-panel-width` on
// Panel so consumers can transition the block / inline size between 0 and the
// measured content size. nanaOS lifts that contract to the capability layer
// as generic `--panel-height` / `--panel-width` CSS variables so any
// disclosure component (accordion, collapsible, future ones) shares one
// transition shape.
//
// Components opt in by toggling `[data-open]` and calling `syncPanelDimension`
// whenever the open set or content changes. CSS reads the var and animates
// between 0 and the measured size.
//
// Sync requests are queued and flushed in one microtask: every pending panel
// is measured before any panel is written. A write between two reads forces
// a style and layout flush per panel, which on a large catalog page costs
// ~25 ms each; one batch pays that once. The microtask still runs before the
// browser's rendering steps, so the variable is in place before the next
// frame, the same guarantee the synchronous write gave.
//
// Reduced-motion: the helper still writes the var (so the open layout is
// correct). The semantic motion intent token (`--panel-expand-500`, `--panel-collapse-500`)
// rebinds to `0ms linear` under prefers-reduced-motion, so no per-component
// guard is needed.
// /.
// =============================================================================

export type PanelDimensionAxis = "height" | "width";

const HEIGHT_VAR = "--panel-height";
const WIDTH_VAR = "--panel-width";

function varName(axis: PanelDimensionAxis): string {
  return axis === "height" ? HEIGHT_VAR : WIDTH_VAR;
}

function measure(element: HTMLElement, axis: PanelDimensionAxis): number {
  return axis === "height" ? element.scrollHeight : element.scrollWidth;
}

function measureIntrinsic(element: HTMLElement, axis: PanelDimensionAxis, content: HTMLElement): number {
  const view = element.ownerDocument.defaultView;
  if (!view) return measure(element, axis);
  const contentStyle = view.getComputedStyle(content);
  const panelStyle = view.getComputedStyle(element);
  const edges = axis === "width" ? ["Left", "Right"] : ["Top", "Bottom"];
  const boxEdges = (style: CSSStyleDeclaration) => edges.reduce((total, edge) => total
    + (Number.parseFloat(style.getPropertyValue(`padding-${edge.toLowerCase()}`)) || 0)
    + (Number.parseFloat(style.getPropertyValue(`border-${edge.toLowerCase()}-width`)) || 0), 0);
  // Computed layout size ignores the content's transform while it animates.
  // The intrinsic child must size independently of the panel's current width.
  const layoutSize = Number.parseFloat(contentStyle[axis]);
  const contentSize = Number.isFinite(layoutSize)
    ? layoutSize + (contentStyle.boxSizing === "border-box" ? 0 : boxEdges(contentStyle))
    : axis === "width" ? content.offsetWidth : content.offsetHeight;
  return contentSize + boxEdges(panelStyle);
}

const pending = new Map<HTMLElement, Map<PanelDimensionAxis, HTMLElement | undefined>>();
let flushQueued = false;

function flush(): void {
  flushQueued = false;
  const batch = [...pending];
  pending.clear();

  // Read phase. A disconnected element measures 0, a value no panel should
  // keep; the next sync after it reconnects measures it for real.
  const writes: Array<[HTMLElement, string, string]> = [];
  for (const [element, axes] of batch) {
    if (!element.isConnected) continue;
    for (const [axis, content] of axes) {
      if (content && !content.isConnected) continue;
      const size = content ? measureIntrinsic(element, axis, content) : measure(element, axis);
      writes.push([element, varName(axis), `${size}px`]);
    }
  }

  // Write phase. An unchanged value is skipped so a panel whose content did
  // not move never invalidates style.
  for (const [element, name, value] of writes) {
    if (element.style.getPropertyValue(name) === value) continue;
    element.style.setProperty(name, value);
  }
}

/**
 * Queue a measurement of the element's content size on the requested axis;
 * the matching `--panel-{height,width}` CSS variable is written in the next
 * microtask, after every other pending panel has been measured.
 *
 * Disclosure panels use `overflow: hidden` and a zero baseline dimension.
 * An optional intrinsic content element instead measures its untransformed
 * border box plus the outer element's padding and borders. Give that child
 * an independent natural size (such as max-content) and the outer element
 * box-sizing: border-box so a nonzero surface can grow and shrink smoothly.
 */
export function syncPanelDimension(
  element: HTMLElement,
  axis: PanelDimensionAxis = "height",
  content?: HTMLElement,
): void {
  let axes = pending.get(element);
  if (!axes) {
    axes = new Map();
    pending.set(element, axes);
  }
  axes.set(axis, content);
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(flush);
}

/**
 * Remove the panel-dimension CSS variable at once and drop any queued sync
 * for the same axis. Call when the component unmounts or when the axis
 * changes so stale values do not block layout.
 */
export function clearPanelDimension(
  element: HTMLElement,
  axis: PanelDimensionAxis = "height",
): void {
  const axes = pending.get(element);
  if (axes) {
    axes.delete(axis);
    if (axes.size === 0) pending.delete(element);
  }
  element.style.removeProperty(varName(axis));
}
