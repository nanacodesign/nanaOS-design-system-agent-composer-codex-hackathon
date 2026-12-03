// Pointer light brightens the outlines near a mouse, a pen or a finger, after
// the X blog footer: by default only the stroke lights up. Inside a radial alpha mask
// around the pointer (opaque to 40% of the radius, then fading out), in Dark a
// `--border-width-2` halo in `--border-a20` lies under a `--border-width-1`
// core in `--foreground-default`; in Light, where ink cannot light a white
// page, both layers paint the spectrum flowing along the outline on Spectrum
// cycle (`loop-cycle-2000`). The glow fades in on the `enter-300`
// intent when the pointer arrives and out on `exit-300` when it leaves.
//
// A finger lights where it lands and carries the light along a sideways slide,
// since the scope pans only vertically. Lifting it, or a vertical
// swipe that the page takes as a scroll, lets the light fade, but never before
// the light has fully entered, so a quick tap still shows it.
//
// Two kinds of outline take the light. An SVG of outlines (a wordmark, a
// letter) gets its mask, its spectrum gradient and two glow layers, copied
// from its own paths, inside the SVG, positioned in its user units. An SVG
// with data-pointer-light-fill="light" also gets a spectrum fill beneath the
// outlines in Light, sharing that same mask and fade; Dark stays outline-only.
// A bordered
// element (a round pill) gets a masked ring on `::after`, positioned through
// `--pointer-light-x` and `--pointer-light-y` in the element's own box, so a
// tilted or scaled pill lights under the pointer. The consumer owns the resting
// outline; this controller owns only where the light falls. Reduced motion
// keeps the light without the fade and the spectrum without the flow.

const SVG = 'http://www.w3.org/2000/svg';
/** The mask's alpha along the radius: solid to 40%, then gone at the edge. */
const LIGHT_STOPS = [[0, 1], [0.4, 1], [1, 0]];
/** Spectrum cycle's hue order; each stop starts the cycle one hue further in. */
const SPECTRUM_HUES = ['rose', 'peach', 'butter', 'mint', 'sky', 'lilac'];
let sequence = 0;

/** An element's parent in the flat tree, through slots and shadow roots. */
const flatParent = node => node.assignedSlot ?? node.parentElement ?? node.getRootNode().host ?? null;

/** The 2D linear part of an element's own `rotate`, `scale` and `transform`,
 * composed in the order CSS applies them. Translations and origins move a box
 * without turning it, so they are left out. Null when nothing turns it. */
function ownLinear(window, node) {
  const style = window.getComputedStyle(node);
  const rotate = style.rotate && style.rotate !== 'none' ? style.rotate.split(' ') : [];
  const scale = style.scale && style.scale !== 'none' ? style.scale.split(' ') : [];
  const list = [
    rotate.length === 1 ? `rotate(${rotate[0]})`
      : rotate.length === 2 ? `rotate${rotate[0].toUpperCase()}(${rotate[1]})`
      : rotate.length === 4 ? `rotate3d(${rotate.join(', ')})` : '',
    scale.length ? `scale${scale.length === 3 ? '3d' : ''}(${scale.join(', ')})` : '',
    style.transform && style.transform !== 'none' ? style.transform : '',
  ].filter(Boolean).join(' ');
  if (!list) return null;
  const { a, b, c, d } = new window.DOMMatrix(list);
  return new window.DOMMatrix([a, b, c, d, 0, 0]);
}

/** Where the pointer falls in a ring's padding box, the box its `::after`
 * mask is drawn in. Under any 2D transform a box's centre lands on the centre
 * of its bounding rectangle, so the pointer is read from that centre back
 * through the transforms on the ring and its ancestors: a tilted or scaled
 * pill lights under the pointer, not where its upright box would be. Null
 * when a transform flattens the ring. */
function ringPoint(window, ring, clientX, clientY) {
  const box = ring.getBoundingClientRect();
  let linear = new window.DOMMatrix();
  for (let node = ring; node; node = flatParent(node)) {
    const own = ownLinear(window, node);
    if (own) linear = own.multiply(linear);
  }
  const local = new window.DOMPoint(clientX - box.left - box.width / 2, clientY - box.top - box.height / 2).matrixTransform(linear.inverse());
  const x = local.x + ring.offsetWidth / 2 - ring.clientLeft;
  const y = local.y + ring.offsetHeight / 2 - ring.clientTop;
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

export const pointerMotion = Object.freeze({
  light: Object.freeze({
    label: 'Pointer light',
    export: 'createPointerLightMotion',
    source: 'src/capabilities/motion/transitions/pointer-light.mjs',
    intents: Object.freeze({ enter: 'enter-300', exit: 'exit-300', cycle: 'loop-cycle-2000' }),
    description: 'Light the outlines near a mouse, pen or finger: inside a radial mask around the pointer, SVG outlines and round borders light up, in Dark as a halo under a bright core, in Light as the spectrum flowing along the outline. SVG data-pointer-light-fill="light" opts into a Light-only spectrum fill under the same mask and fade. Omission keeps outlines only. A finger lights where it lands and along a sideways slide, and the light fades once it lifts or the page scrolls.',
  }),
});

/** How long the light takes to come on, read from what is lit: the enter
 * intent's duration, or 0 under reduced motion. */
function enterTime(window, element) {
  if (!element) return 0;
  const style = element instanceof window.SVGElement ? window.getComputedStyle(element) : window.getComputedStyle(element, '::after');
  const duration = style.transitionDuration.split(',')[0].trim();
  const value = Number.parseFloat(duration) || 0;
  return duration.endsWith('ms') ? value : value * 1000;
}

/**
 * Light the outlines inside `scope` around a mouse, a pen or a finger.
 * `strokes` selects SVGs whose paths are outlines; `borders` selects elements
 * whose border is the outline. SVG `data-pointer-light-fill="light"` adds a
 * Light-only fill under the same pointer mask. Returns `refresh()`, for paths
 * or fill markers added or changed later, and `destroy()`.
 */
export function createPointerLightMotion(scope, { strokes = '[data-pointer-light="stroke"]', borders = '[data-pointer-light="border"]' } = {}) {
  const document = scope.ownerDocument;
  const window = document.defaultView;
  const abort = new window.AbortController();
  const make = (tag, attributes = {}) => {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    return node;
  };
  let lights = [];
  let rings = [];
  // A touch's start, and the pending fade of a light a finger let go of.
  let touchedAt = 0;
  let release = 0;

  // Each SVG carries its own mask, so the light lands in its user units.
  const lightStroke = svg => {
    const id = `pointer-light-${++sequence}`;
    const gradient = make('radialGradient', { id: `${id}-gradient` });
    for (const [offset, opacity] of LIGHT_STOPS) gradient.append(make('stop', { offset, 'stop-opacity': opacity }));
    const circle = make('circle', { r: 0, fill: `url(#${id}-gradient)` });
    // The mask's region is set to the light's own box on every move: its
    // default, the viewport and a tenth around it measured from the user
    // origin, misses a viewBox that starts elsewhere, like a glyph's whose
    // top is the ascender above the baseline at 0.
    const mask = make('mask', { id: `${id}-mask`, maskUnits: 'userSpaceOnUse', style: 'mask-type: alpha' });
    mask.append(circle);
    // The Light glow: the spectrum across the outline, each stop a hue apart.
    const spectrum = make('linearGradient', { id: `${id}-spectrum`, class: 'pointer-light__spectrum' });
    spectrum.append(...SPECTRUM_HUES.map((hue, index) => make('stop', { offset: index / (SPECTRUM_HUES.length - 1), 'data-spectrum-cycle': hue })));
    const defs = make('defs', { class: 'pointer-light__defs' });
    defs.append(gradient, mask, spectrum);
    svg.style.setProperty('--pointer-light-spectrum', `url(#${id}-spectrum)`);
    const paths = [...svg.querySelectorAll('path')];
    const layer = name => {
      const group = make('g', { class: `pointer-light__${name}` });
      group.append(...paths.map(path => make('path', {
        d: path.getAttribute('d') ?? '',
        ...(path.hasAttribute('transform') ? { transform: path.getAttribute('transform') } : {}),
        ...(name === 'fill' ? { 'fill-rule': window.getComputedStyle(path).fillRule } : {}),
      })));
      return group;
    };
    const glow = make('g', { class: 'pointer-light__glow', mask: `url(#${id}-mask)` });
    if (svg.getAttribute('data-pointer-light-fill') === 'light') glow.append(layer('fill'));
    glow.append(layer('halo'), layer('core'));
    svg.append(defs, glow);
    return { svg, mask, circle, glow, remove: () => { defs.remove(); glow.remove(); svg.style.removeProperty('--pointer-light-spectrum'); } };
  };

  const refresh = () => {
    lights.forEach(light => light.remove());
    lights = [...scope.querySelectorAll(strokes)].map(lightStroke);
    rings = [...scope.querySelectorAll(borders)];
  };

  const move = event => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen' && event.pointerType !== 'touch') return;
    window.clearTimeout(release);
    if (event.type === 'pointerenter' && event.pointerType === 'touch') touchedAt = event.timeStamp;
    // A registered length, so it reads back in pixels whatever token sets it.
    const radius = Number.parseFloat(window.getComputedStyle(scope).getPropertyValue('--pointer-light-radius')) || 0;
    for (const { svg, mask, circle } of lights) {
      const matrix = svg.getScreenCTM();
      if (!matrix) continue;
      const point = new window.DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      const reach = radius / Math.hypot(matrix.a, matrix.b);
      circle.setAttribute('cx', String(point.x));
      circle.setAttribute('cy', String(point.y));
      circle.setAttribute('r', String(reach));
      mask.setAttribute('x', String(point.x - reach));
      mask.setAttribute('y', String(point.y - reach));
      mask.setAttribute('width', String(reach * 2));
      mask.setAttribute('height', String(reach * 2));
    }
    // Every ring is measured before any is written, so a move costs one
    // style pass, not one per ring.
    const points = rings.map(ring => ringPoint(window, ring, event.clientX, event.clientY));
    rings.forEach((ring, index) => {
      const point = points[index];
      if (!point) return;
      ring.style.setProperty('--pointer-light-x', `${point.x}px`);
      ring.style.setProperty('--pointer-light-y', `${point.y}px`);
    });
    scope.dataset.pointerLightActive = '';
  };

  scope.dataset.pointerLightScope = '';
  refresh();
  scope.addEventListener('pointerenter', move, { signal: abort.signal });
  scope.addEventListener('pointermove', move, { signal: abort.signal });
  // A finger leaves when it lifts or when the page takes the gesture as a
  // scroll. A tap is shorter than the fade in, so the light stays until it has
  // fully entered, then fades.
  const leave = event => {
    window.clearTimeout(release);
    const rest = event.pointerType === 'touch'
      ? enterTime(window, lights[0]?.glow ?? rings[0]) - (event.timeStamp - touchedAt) : 0;
    if (rest > 0) release = window.setTimeout(() => { delete scope.dataset.pointerLightActive; }, rest);
    else delete scope.dataset.pointerLightActive;
  };
  scope.addEventListener('pointerleave', leave, { signal: abort.signal });

  return {
    refresh,
    destroy() {
      abort.abort();
      window.clearTimeout(release);
      lights.forEach(light => light.remove());
      lights = [];
      rings = [];
      delete scope.dataset.pointerLightActive;
      delete scope.dataset.pointerLightScope;
    },
  };
}
