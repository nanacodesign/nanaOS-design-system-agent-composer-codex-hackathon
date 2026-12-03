import {
  BRAND_ROLE_IDS, ROLE_RECIPES, BRAND_SEMANTIC_BASES, brandSemanticToken, LINK_TEXT_CONSUMERS, SWITCH_TRACK_CONSUMERS,
  TONE_ROLE_MAP, PLANE_CHROMA_STRENGTH, FEEDBACK_CHROMA_STRENGTH, TONE_TEXT_ROLES, INTERACTION_ROLE_MAP, INTERACTION_PLANE_TONES, DARK_FEEDBACK_LIGHTNESS_ROLES, TAG_BACKGROUND_TONES,
  TEXT_MIN, LARGE_MIN, THEMES,
} from './recipes.js';
import * as SYSTEM_MODULE from './system.js';
import { protectedColorPairs } from './protected-pairs.js';
import { BRAND_CODE_PATTERN, brandChromaPart, brandColorFamily, suggestedBrandCode } from './primitive-names.js';
export { BRAND_CODE_PATTERN, brandChromaPart, brandColorFamily, suggestedBrandCode } from './primitive-names.js';
export { COLOR_FORMATS, colorChannels, seedFromChannels } from './seed-channels.js';
// Seeds that pass this engine's own strict report; see seeds.js.
export { BRAND_SEEDS, brandSeed } from './seeds.js';
import { OKLCH_PRECISION as PRECISION, canonicalBrandColor, canonicalColor, canonicalFamilyColor, formatOklch, isLightnessEndpoint, primitiveLightness, roundHalfUp } from './color-precision.js';
export { canonicalBrandColor, canonicalColor, canonicalFamilyColor, formatOklch, isLightnessEndpoint } from './color-precision.js';
export const SYSTEM_ROLES = SYSTEM_MODULE.SYSTEM_ROLES;
export const SYSTEM_PRIMITIVE_REFS = SYSTEM_MODULE.SYSTEM_PRIMITIVE_REFS;
export const SYSTEM_PRIMITIVE_COLORS = SYSTEM_MODULE.SYSTEM_PRIMITIVE_COLORS;
const DEFAULT_SYSTEM_PRIMITIVE_REFS = SYSTEM_PRIMITIVE_REFS;
const DEFAULT_SYSTEM_PRIMITIVE_COLORS = SYSTEM_PRIMITIVE_COLORS;

const PAINT_ROLE_MAP = Object.freeze({ ...TONE_ROLE_MAP, ...INTERACTION_ROLE_MAP });
// System canvases that Brand text and action fills are measured against.
const SYSTEM_TEXT_SURFACES = Object.freeze(['background-default', 'background-dim1', 'background-dim2']);
// Component bindings (--brand-color-*) exist only for roles that components
// read through a brandCode-free name. Tones are product paint; feedback swaps
// System state tokens.
const BINDING_ROLE_IDS = Object.freeze(BRAND_ROLE_IDS.filter((role) => !Object.hasOwn(PAINT_ROLE_MAP, role)));

export {
  BRAND_ROLE_IDS, ROLE_RECIPES, TEXT_MIN, LARGE_MIN,
} from './recipes.js';
export { recommendBrandColor } from './recommendations.js';

const round = (value, places = 8) => roundHalfUp(value, places);
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

export class BrandInputError extends Error {
  constructor(code, path, message) {
    super(message);
    this.name = 'BrandInputError';
    this.code = code;
    this.path = path;
  }
}

function oklchToLinearSrgb(Lpct, C, H) {
  const L = Lpct / 100;
  const h = H * Math.PI / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

// CSS Color 4 matrices as rationals. Display P3 shares the OKLab step above:
// OKLCH → linear sRGB (unclamped, so a P3 color keeps its channels past 0 and
// 1) → XYZ D65 → linear P3, and back for measurement.
const SRGB_TO_XYZ = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
const XYZ_TO_SRGB = [
  [12831 / 3959, -329 / 214, -1974 / 3959],
  [-851781 / 878810, 1648619 / 878810, 36519 / 878810],
  [705 / 12673, -2585 / 12673, 705 / 667],
];
const XYZ_TO_P3 = [
  [446124 / 178915, -333277 / 357830, -72051 / 178915],
  [-14852 / 17905, 63121 / 35810, 423 / 17905],
  [11844 / 330415, -50337 / 660830, 316169 / 330415],
];
const P3_TO_XYZ = [
  [608311 / 1250200, 189793 / 714400, 198249 / 1000160],
  [35783 / 156275, 247089 / 357200, 198249 / 2500400],
  [0, 32229 / 714400, 5220557 / 5000800],
];
const multiply = (matrix, [x, y, z]) => matrix.map((row) => row[0] * x + row[1] * y + row[2] * z);

function oklchToLinearP3(Lpct, C, H) {
  const { r, g, b } = oklchToLinearSrgb(Lpct, C, H);
  const [pr, pg, pb] = multiply(XYZ_TO_P3, multiply(SRGB_TO_XYZ, [r, g, b]));
  return { r: pr, g: pg, b: pb };
}

/** Display gamuts the engine paints and measures; sRGB is every Brand's base. */
export const GAMUTS = Object.freeze(['srgb', 'p3']);
// Every Brand ships both unless its config opts out with gamuts: ["srgb"].
const DEFAULT_GAMUTS = Object.freeze(['srgb', 'p3']);
const GAMUT_MEDIA = Object.freeze({ p3: '(color-gamut: p3)' });
// Per gamut: the linear conversion, the bisection ceiling above its largest
// chroma, APCA's luminance weights (W3 0.1.9), and the XYZ Y row for WCAG.
const GAMUT = Object.freeze({
  srgb: { linear: oklchToLinearSrgb, chromaCeiling: 0.4, apca: [0.2126729, 0.7151522, 0.072175], luminance: [0.2126, 0.7152, 0.0722] },
  p3: { linear: oklchToLinearP3, chromaCeiling: 0.5, apca: [0.228982959480578, 0.691749262585238, 0.0792677779341829], luminance: P3_TO_XYZ[1] },
});
function gamutOf(gamut) {
  const entry = GAMUT[gamut];
  if (!entry) throw new BrandInputError('invalid-gamut', 'gamut', 'gamut must be srgb or p3.');
  return entry;
}

const gammaEncode = (value) => {
  const channel = clamp(value);
  return channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055;
};
const gammaDecode = (value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

export function oklchToSrgb(L, C, H) {
  const linear = oklchToLinearSrgb(L, C, H);
  return { r: gammaEncode(linear.r), g: gammaEncode(linear.g), b: gammaEncode(linear.b) };
}

/** Encoded Display P3 channels, clipped to P3; P3 shares the sRGB transfer curve. */
export function oklchToP3(L, C, H) {
  const linear = oklchToLinearP3(L, C, H);
  return { r: gammaEncode(linear.r), g: gammaEncode(linear.g), b: gammaEncode(linear.b) };
}

/** The encoded channels a color paints in one gamut, which contrast checks measure. */
const paintOf = (color, gamut = 'srgb') => (gamut === 'p3' ? oklchToP3 : oklchToSrgb)(color.L, color.C, color.H);

function linearSrgbToOklch(lr, lg, lb) {
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073963966 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  const H = C < 1e-8 ? 0 : (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
  return canonicalColor({ L: L * 100, C, H });
}

export function srgbToOklch({ r, g, b }) {
  // Exact achromatic inputs have no hue. Avoid matrix round-off manufacturing
  // a tiny chroma or a second almost-white Primitive for an authored HEX white.
  if (r === g && g === b) return canonicalColor({ L: Math.cbrt(gammaDecode(r)) * 100, C: 0, H: 0 });
  return linearSrgbToOklch(gammaDecode(r), gammaDecode(g), gammaDecode(b));
}

/** Encoded Display P3 channels back to canonical OKLCH, through XYZ. */
export function p3ToOklch({ r, g, b }) {
  if (r === g && g === b) return canonicalColor({ L: Math.cbrt(gammaDecode(r)) * 100, C: 0, H: 0 });
  const [lr, lg, lb] = multiply(XYZ_TO_SRGB, multiply(P3_TO_XYZ, [gammaDecode(r), gammaDecode(g), gammaDecode(b)]));
  return linearSrgbToOklch(lr, lg, lb);
}

const paintToOklch = (rgb, gamut = 'srgb') => (gamut === 'p3' ? p3ToOklch : srgbToOklch)(rgb);

export function srgbToHex({ r, g, b }, alpha) {
  const byte = (value) => Math.round(clamp(value) * 255).toString(16).padStart(2, '0').toUpperCase();
  const value = '#' + byte(r) + byte(g) + byte(b);
  return alpha == null || alpha >= 1 ? value : value + byte(alpha);
}

export function inGamut(L, C, H, eps = 1e-4, gamut = 'srgb') {
  return Object.values(gamutOf(gamut).linear(L, C, H)).every((channel) => channel >= -eps && channel <= 1 + eps);
}

export function maxChromaInGamut(L, H, iterations = 28, gamut = 'srgb') {
  if (L <= 0 || L >= 100) return 0;
  let low = 0;
  let high = gamutOf(gamut).chromaCeiling;
  for (let i = 0; i < iterations; i += 1) {
    const middle = (low + high) / 2;
    if (inGamut(L, middle, H, 1e-7, gamut)) low = middle;
    else high = middle;
  }
  return low;
}

const APCA = {
  mainTRC: 2.4,
  normBG: 0.56, normTXT: 0.57, revTXT: 0.62, revBG: 0.65,
  blkThrs: 0.022, blkClmp: 1.414, scaleBoW: 1.14, scaleWoB: 1.14,
  loBoWoffset: 0.027, loWoBoffset: 0.027, deltaYmin: 0.0005, loClip: 0.1,
};

// APCA reads Y from the channels encoded in the gamut a color is painted in,
// with that gamut's weights; the sRGB weights are APCA's Rco, Gco and Bco.
function apcaY({ r, g, b }, gamut = 'srgb') {
  const [Rco, Gco, Bco] = gamutOf(gamut).apca;
  let Y = Rco * r ** APCA.mainTRC + Gco * g ** APCA.mainTRC + Bco * b ** APCA.mainTRC;
  if (Y < APCA.blkThrs) Y += (APCA.blkThrs - Y) ** APCA.blkClmp;
  return Y;
}

export function apcaLc(text, background, gamut = 'srgb') {
  const textY = apcaY(text, gamut);
  const backgroundY = apcaY(background, gamut);
  if (Math.abs(backgroundY - textY) < APCA.deltaYmin) return 0;
  if (backgroundY > textY) {
    const value = (backgroundY ** APCA.normBG - textY ** APCA.normTXT) * APCA.scaleBoW;
    return (value < APCA.loClip ? 0 : value - APCA.loBoWoffset) * 100;
  }
  const value = (backgroundY ** APCA.revBG - textY ** APCA.revTXT) * APCA.scaleWoB;
  return (value > -APCA.loClip ? 0 : value + APCA.loWoBoffset) * 100;
}

function relativeLuminance({ r, g, b }, gamut = 'srgb') {
  const [R, G, B] = gamutOf(gamut).luminance;
  return R * gammaDecode(r) + G * gammaDecode(g) + B * gammaDecode(b);
}
export function wcagRatio(a, b, gamut = 'srgb') {
  const x = relativeLuminance(a, gamut);
  const y = relativeLuminance(b, gamut);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Porter-Duff source-over compositing in encoded sRGB, with arbitrary alpha. */
export function compositeRGBA(foreground, background) {
  const fa = foreground.alpha ?? 1;
  const ba = background.alpha ?? 1;
  const alpha = fa + ba * (1 - fa);
  if (alpha === 0) return { r: 0, g: 0, b: 0, alpha: 0 };
  const channel = (key) => (foreground[key] * fa + background[key] * ba * (1 - fa)) / alpha;
  return { r: channel('r'), g: channel('g'), b: channel('b'), alpha };
}

/** An opaque foreground at a separate alpha over an opaque background, composited in encoded sRGB. */
export function composite(foreground, alpha, background) {
  return compositeRGBA({ ...foreground, alpha }, { ...background, alpha: 1 });
}

function parseHex(value) {
  const raw = value.slice(1);
  if (![3, 4, 6, 8].includes(raw.length)) return null;
  const expanded = raw.length <= 4 ? [...raw].map((digit) => digit + digit).join('') : raw;
  const channels = [0, 2, 4].map((index) => parseInt(expanded.slice(index, index + 2), 16) / 255);
  const alpha = expanded.length === 8 ? parseInt(expanded.slice(6, 8), 16) / 255 : undefined;
  const color = canonicalColor({ ...srgbToOklch({ r: channels[0], g: channels[1], b: channels[2] }), ...(alpha == null ? {} : { alpha }) });
  return { ...color, css: formatOklch(color), sourceInput: value, sourceFormat: 'hex', sourceGamut: inGamut(color.L, color.C, color.H, 1e-7) ? 'srgb' : 'out-of-srgb' };
}

const CSS_COLOR_COMPONENT = /^([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?$/i;
const CSS_SPACE = /[\t\n\f\r ]+/;
const trimCssSpace = (value) => value.replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '');

// Absolute numeric syntax from CSS Color 4, sections 4.2, 4.3, 5.1 and 7:
// https://www.w3.org/TR/css-color-4/. Expressions and missing components are
// deliberately excluded: a Brand config must carry a resolved colour value.
function parseSrgbFunction(value) {
  const match = /^(rgba?|hsla?)\(([\s\S]*)\)$/i.exec(value);
  if (!match) return null;
  const sourceFormat = match[1].toLowerCase().startsWith('rgb') ? 'rgb' : 'hsl';
  const body = match[2];
  const commaSyntax = body.includes(',');
  let parts;
  if (commaSyntax) {
    if (body.includes('/')) return null;
    parts = body.split(',').map(trimCssSpace);
  } else {
    const sections = body.split('/');
    if (sections.length > 2) return null;
    parts = trimCssSpace(sections[0]).split(CSS_SPACE);
    if (parts.length !== 3) return null;
    if (sections.length === 2) parts.push(trimCssSpace(sections[1]));
  }
  if (parts.length !== 3 && parts.length !== 4) return null;
  const tokens = parts.map((part) => {
    const token = CSS_COLOR_COMPONENT.exec(part);
    return token && { value: Number(token[1]), unit: (token[2] ?? '').toLowerCase() };
  });
  if (tokens.some((token) => !token || !Number.isFinite(token.value))) return null;
  const [first, second, third, opacity] = tokens;
  const isNumberOrPercent = (token) => token.unit === '' || token.unit === '%';
  if (opacity && !isNumberOrPercent(opacity)) return null;
  const alpha = opacity ? clamp(opacity.value / (opacity.unit === '%' ? 100 : 1)) : undefined;
  let rgb;
  if (sourceFormat === 'rgb') {
    const channels = tokens.slice(0, 3);
    if (!channels.every(isNumberOrPercent)) return null;
    if (commaSyntax && !channels.every((channel) => channel.unit === first.unit)) return null;
    const [r, g, b] = channels.map((channel) => clamp(channel.value / (channel.unit === '%' ? 100 : 255)));
    rgb = { r, g, b };
  } else {
    const turns = { '': 360, deg: 360, grad: 400, rad: 2 * Math.PI, turn: 1 };
    if (!Object.hasOwn(turns, first.unit) || !isNumberOrPercent(second) || !isNumberOrPercent(third)) return null;
    if (commaSyntax && (second.unit !== '%' || third.unit !== '%')) return null;
    const turn = turns[first.unit];
    const hue = ((first.value % turn + turn) % turn) * (360 / turn);
    const saturation = Math.max(0, second.value) / 100;
    const lightness = third.value / 100;
    const amplitude = saturation * Math.min(lightness, 1 - lightness);
    const channel = (offset) => {
      const phase = (offset + hue / 30) % 12;
      return lightness - amplitude * Math.max(-1, Math.min(phase - 3, 9 - phase, 1));
    };
    rgb = { r: channel(0), g: channel(8), b: channel(4) };
    if (!Object.values(rgb).every(Number.isFinite)) return null;
  }
  const color = canonicalColor({ ...srgbToOklch(rgb), ...(alpha == null ? {} : { alpha }) });
  if (![color.L, color.C, color.H].every(Number.isFinite)) return null;
  return { ...color, css: formatOklch(color), sourceInput: value, sourceFormat, sourceGamut: inGamut(color.L, color.C, color.H, 1e-7) ? 'srgb' : 'out-of-srgb' };
}

export function parseColor(input) {
  const value = String(input ?? '').trim();
  if (/^#[0-9a-f]{3,8}$/i.test(value)) {
    const parsed = parseHex(value);
    if (parsed) return parsed;
  }
  const srgb = parseSrgbFunction(value);
  if (srgb) return srgb;
  const match = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([+-]?[\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/i.exec(value);
  if (match) {
    const L = Number(match[1]) * (match[2] ? 1 : 100);
    const C = Number(match[3]);
    const H = Number(match[4]);
    const alpha = match[5] == null ? undefined : Number(match[5]) / (match[6] ? 100 : 1);
    if (!Number.isFinite(L) || L < 0 || L > 100 || !Number.isFinite(C) || C < 0 || !Number.isFinite(H) || (alpha != null && (!Number.isFinite(alpha) || alpha < 0 || alpha > 1))) {
      throw new BrandInputError('invalid-color', 'color', 'Invalid color value: ' + value);
    }
    const color = canonicalColor({ L, C, H, ...(alpha == null ? {} : { alpha }) });
    const sourceGamut = inGamut(color.L, color.C, color.H, 1e-7) ? 'srgb' : 'out-of-srgb';
    return { ...color, css: formatOklch(color), sourceInput: value, sourceFormat: 'oklch', sourceGamut };
  }
  throw new BrandInputError('invalid-color', 'color', 'Expected HEX, rgb(), hsl() or oklch() color, received "' + value + '".');
}

const isRecord = (value) => value != null && typeof value === 'object' && !Array.isArray(value);

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (!isRecord(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
}

function stableHash(value) {
  const text = JSON.stringify(stableValue(value));
  let hash = 0xcbf29ce484222325n;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= BigInt(text.charCodeAt(i));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return 'brand-v1-' + hash.toString(16).padStart(16, '0');
}

const rgbOf = (color) => oklchToSrgb(color.L, color.C, color.H);
const rgbChannels = ({ r, g, b }) => ({ r, g, b });
const fitsGamut = (color, gamut = 'srgb') => inGamut(color.L, color.C, color.H, 1e-7, gamut);
const gamutStatus = (color, gamut = 'srgb') => (gamut === 'srgb' ? color.sourceGamut : undefined) ?? (fitsGamut(color, gamut) ? gamut : 'out-of-' + gamut);
function systemColor(system, role, theme) {
  const color = system[role]?.[theme];
  if (!color) throw new BrandInputError('missing-system-role', 'system.' + role + '.' + theme, 'Missing System role --' + role + '.');
  return canonicalColor(color);
}

function fittedSeed(seed) {
  if (inGamut(seed.L, seed.C, seed.H, 1e-7)) return canonicalColor(seed);
  const H = seed.C === 0 ? 0 : seed.H;
  const cusp = maxChromaInGamut(seed.L, H);
  let fitted = canonicalColor({ L: seed.L, C: Math.min(seed.C, cusp), H, ...(seed.alpha == null ? {} : { alpha: seed.alpha }) });
  while (fitted.C > 0 && !inGamut(fitted.L, fitted.C, fitted.H, 1e-7)) {
    fitted = canonicalColor({ ...fitted, C: Math.max(0, fitted.C - 1 / 10 ** PRECISION.C) });
  }
  return fitted;
}

function colorAt(L, seed) {
  return canonicalFamilyColor({ L }, seed);
}

/**
 * The largest chroma (at canonical precision, rounded down) that L can display
 * in a gamut (sRGB by default, or Display P3), capped at the family chroma.
 * Past it, browsers clip the channels and the hue shifts (a C 0.23 pink at
 * L 87 paints magenta).
 */
export function displayableChroma(L, C, H, gamut = 'srgb') {
  const factor = 10 ** PRECISION.C;
  return Math.min(C, Math.floor((maxChromaInGamut(L, H, 28, gamut) + 1e-9) * factor) / factor);
}

// The Seed's gamut utilisation is always read in sRGB, every Brand's base, and
// applied to the painted gamut's maximum at the new L: in Display P3 a plane
// keeps the Seed's share of a wider gamut, at the same L and H.
function displayableColorAt(L, seed, chromaStrength = 1, gamut = 'srgb') {
  const sourceGamut = maxChromaInGamut(seed.L, seed.H);
  const saturation = sourceGamut > 0 ? Math.min(1, seed.C / sourceGamut) : 0;
  return canonicalBrandColor({ L, C: maxChromaInGamut(L, seed.H, 28, gamut) * saturation * chromaStrength, H: seed.H });
}

/** Opaque tone with the Seed hue and relative sRGB saturation at a new L, painted in sRGB or Display P3. */
export function deriveBrandTone(seedInput, L, gamut = 'srgb') {
  const seed = canonicalBrandColor(typeof seedInput === 'string' ? parseColor(seedInput) : seedInput);
  return displayableColorAt(L, seed, 1, gamut);
}

/**
 * Opaque Brand tone at a System surface's lightness: the canonical opt-in
 * tones and any product-owned canvas step. It paints nothing by
 * itself; products choose where a Brand canvas belongs.
 */
export function deriveBrandSurface(seedInput, systemSurface, { theme = 'light', strength = PLANE_CHROMA_STRENGTH[theme], gamut = 'srgb' } = {}) {
  const seed = canonicalBrandColor(typeof seedInput === 'string' ? parseColor(seedInput) : seedInput);
  const base = canonicalColor(systemSurface);
  if (seed.C === 0 || isLightnessEndpoint(base.L)) return base;
  return displayableColorAt(base.L, seed, strength, gamut);
}

/** The System role whose lightness a plane reads (tones; Dark feedback). */
function planeLightnessRole(tone, theme, feedbackRole = null) {
  return feedbackRole && theme === 'dark' ? DARK_FEEDBACK_LIGHTNESS_ROLES[feedbackRole] : TONE_ROLE_MAP[tone];
}

/**
 * Plane lightness: the tone's System step. Dark feedback instead reads the
 * System state ladder it replaces, so hover/selected/pressed keep the neutral
 * UI's step order.
 */
function planeLightness(system, tone, theme, feedbackRole = null) {
  return systemColor(system, planeLightnessRole(tone, theme, feedbackRole), theme).L;
}

/** Recipe description of the lightness source. */
function planeLightnessSource(tone, theme, feedbackRole = null) {
  return '--' + planeLightnessRole(tone, theme, feedbackRole);
}

// The selected standard gates diagnostics; the other is reported as reference.
// Generation always uses APCA so changing the report cannot change the paint.
export const CONTRAST_STANDARDS = Object.freeze(['apca', 'wcag']);
const GENERATION_CONTRAST_STANDARD = 'apca';
const meetsStandard = (standard, rawWcag, rawApca, criteria) => (standard === 'wcag'
  ? rawWcag >= criteria.wcag
  : rawApca >= criteria.apca);
const readable = (foreground, background, criteria = TEXT_MIN, standard = 'apca') =>
  meetsStandard(standard, wcagRatio(foreground, background), Math.abs(apcaLc(foreground, background)), criteria);

function compositeColor(foreground, background) {
  const composed = compositeRGBA(
    { ...rgbOf(foreground), alpha: foreground.alpha ?? 1 },
    { ...rgbOf(background), alpha: background.alpha ?? 1 },
  );
  const value = srgbToOklch(composed);
  return canonicalColor({ ...value, ...(composed.alpha < 1 ? { alpha: composed.alpha } : {}) });
}

function compositePaint(foreground, background) {
  return compositeRGBA(toRGBA(foreground), toRGBA(background));
}

// A scoped Brand surface paints color-mix(in oklab) of its opaque Seed-colored
// Primitive and the System surface, with the Primitive alpha as the mix share
// (brandThemeBlocks). Equal L keeps the System ladder; chroma scales by alpha.
function surfaceMixPaint(color, base, gamut = 'srgb') {
  const lab = ({ L, C, H }) => ({ L, a: C * Math.cos(H * Math.PI / 180), b: C * Math.sin(H * Math.PI / 180) });
  const share = color.alpha;
  const seed = lab(color);
  const system = lab(base);
  const mix = (key) => seed[key] * share + system[key] * (1 - share);
  const a = mix('a');
  const b = mix('b');
  return { ...paintOf({ L: mix('L'), C: Math.hypot(a, b), H: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 }, gamut), alpha: 1 };
}

// A Brand surface mixes its opaque color into the System surface. When the two
// are already equal (an L100 white tint, or an achromatic Seed), every mix is
// the System surface, so the Brand plane reuses it instead of a Primitive.
function paintsSystemSurface(color, base) {
  const { alpha, ...opaque } = canonicalBrandColor(color);
  return coordinateKey(opaque) === coordinateKey(base);
}

// Ink reuses System text where the full Seed chroma cannot be displayed
// without clipping. Background planes fit their painted chroma.
function showsSeedChroma(L, seed) {
  return seed.C <= maxChromaInGamut(L, seed.H) + 1e-4;
}

// Every opaque plane Brand ink may sit on: System canvases, opt-in tones,
// and the Brand feedback planes.
function textBackgrounds(theme, system, semantic, brandCode = 'brand') {
  const systemBases = SYSTEM_TEXT_SURFACES.map((role) => {
    const color = systemColor(system, role, theme);
    return { role, token: '--' + role, color, rgba: toRGBA(color) };
  });
  const brandPlanes = Object.keys(PAINT_ROLE_MAP).map((role) => {
    const color = semantic[role][theme];
    return { role, token: brandSemanticToken(role, brandCode), color, rgba: toRGBA(color) };
  });
  return [...systemBases, ...brandPlanes];
}

function buildGenerated(config, system, seedState, systemPrimitiveColors = DEFAULT_SYSTEM_PRIMITIVE_COLORS) {
  const semantic = Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, {}]));
  const recipes = Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, {}]));
  // Display P3 twins, one per role and theme. A gamut-derived role (the other
  // theme's rest, hover, pressed, every tone and feedback plane) takes the P3
  // maximum at its L and H times the same Seed utilisation and strength. The
  // rest in the Seed's theme paints the Seed as entered and keeps its sRGB
  // value, as do ink and every customization.
  const semanticP3 = config.gamuts.includes('p3') ? Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, {}])) : null;
  const twin = (role, theme, color) => { if (semanticP3) semanticP3[role][theme] = typeof color === 'function' ? color() : color; };
  const warnings = [];
  const seed = seedState.requested;
  const sys = (role, theme) => systemColor(system, role, theme);

  for (const role of Object.keys(PAINT_ROLE_MAP)) {
    for (const theme of THEMES) {
      const baseRole = PAINT_ROLE_MAP[role];
      const base = sys(baseRole, theme);
      const feedback = Object.hasOwn(INTERACTION_ROLE_MAP, role);
      // Tones read their System step; Light feedback reads its tone's step and
      // Dark feedback reads the System state plane it replaces.
      const tone = feedback ? INTERACTION_PLANE_TONES[role] : role;
      const targetL = planeLightness(system, tone, theme, feedback ? role : null);
      const lightness = planeLightnessSource(tone, theme, feedback ? role : null);
      const strength = (feedback ? FEEDBACK_CHROMA_STRENGTH : PLANE_CHROMA_STRENGTH)[theme];
      const color = deriveBrandSurface(seed, { L: targetL, C: 0, H: 0 }, { theme, strength });
      if (paintsSystemSurface(color, base)) {
        semantic[role][theme] = base;
        twin(role, theme, base);
        recipes[role][theme] = { targetL, lightness, chromaStrength: strength, chroma: 'system-reused', ...semantic[role][theme] };
        continue;
      }
      semantic[role][theme] = color;
      twin(role, theme, () => deriveBrandSurface(seed, { L: targetL, C: 0, H: 0 }, { theme, strength, gamut: 'p3' }));
      recipes[role][theme] = { targetL, lightness, chromaStrength: strength, chroma: 'relative-gamut-plane', paintedChroma: color.C, adjusted: false, ...color };
    }
  }

  const solidGroups = new Map();
  for (const [role, recipe] of Object.entries(ROLE_RECIPES)) {
    if (recipe.kind !== 'solid' || !recipe.group) continue;
    if (!solidGroups.has(recipe.group)) solidGroups.set(recipe.group, []);
    solidGroups.get(recipe.group).push(role);
  }
  for (const [group, members] of solidGroups) {
    for (const theme of THEMES) {
      const systemTargets = members.map((role) => sys(ROLE_RECIPES[role].target[theme].system, theme).L);
      const restIndex = members.findIndex((role) => ROLE_RECIPES[role].state === 'rest');
      const referenceShift = seedState.requested.L - systemTargets[restIndex];
      const targets = systemTargets.map((target) => target + referenceShift);
      members.forEach((role, index) => {
        // Resting brand fills use the normalized user Seed. Contrast is
        // measured on that paint; recommendations remain explicit edits.
        const color = index === restIndex ? seedState.requested : canonicalColor({
          ...colorAt(targets[index], seed),
          ...(seedState.requested.alpha == null ? {} : { alpha: seedState.requested.alpha }),
        });
        semantic[role][theme] = color;
        twin(role, theme, color);
        recipes[role][theme] = {
          targetL: targets[index], lightness: index === restIndex ? 'seed' : 'seed-relative',
          systemTargetL: systemTargets[index], shift: 0, group,
          contrast: ROLE_RECIPES[role].contrast, onRole: 'foreground-inverse',
          chroma: 'seed', adjusted: false,
          ...color,
        };
      });
    }
  }

  const backgrounds = (theme) => textBackgrounds(theme, system, semantic, config.brandCode);
  for (const role of ['ink']) {
    for (const theme of THEMES) {
      const targetRole = ROLE_RECIPES[role].target[theme].system;
      const targetL = sys(targetRole, theme).L;
      const direction = sys('background-default', theme).L > targetL ? -1 : 1;
      const passes = (color) => backgrounds(theme).every((item) => readable(rgbOf(color), rgbChannels(item.rgba), TEXT_MIN, GENERATION_CONTRAST_STANDARD));
      const inkAt = (L) => showsSeedChroma(L, seed) ? colorAt(L, seed) : canonicalColor({ L, C: 0, H: 0 });
      let result = inkAt(targetL);
      let shift = 0;
      if (!passes(result)) {
        let found = false;
        for (let distance = 1; distance <= 100 && !found; distance += 1) {
          const L = targetL + direction * distance;
          if (L < 0 || L > 100) break;
          const candidate = inkAt(L);
          if (passes(candidate)) { result = candidate; shift = direction * distance; found = true; }
        }
        if (!found) warnings.push(theme + ' ink cannot meet every declared text pairing.');
      }
      semantic[role][theme] = result;
      twin(role, theme, result);
      recipes[role][theme] = { targetL, shift, chroma: result.C === 0 && seed.C !== 0 ? 'system-reused' : 'seed', contrast: 'brand-text', adjusted: shift !== 0, ...result };
    }
  }

  fitActionFamily(config, system, seedState, semantic, recipes, warnings, systemPrimitiveColors, semanticP3);
  return { semantic, semanticP3, recipes, warnings };
}

/** The theme whose rest paints the Seed as entered: Light by default, the one
 * supported theme when a Brand uses only one, or an explicit seedTheme. */
export function seedThemeOf(config) {
  if (config.seedTheme) return config.seedTheme;
  const themes = config.themes ?? THEMES;
  return themes.length === 1 ? themes[0] : 'light';
}

/**
 * Rest in the Seed's theme is the Seed. The other theme's rest is fitted for
 * its real foreground/fill pairs. Filled hover/pressed brighten that rest at
 * stable relative saturation, or step darker when no brighter readable state
 * exists. Resting link text, outlined labels and the checked Switch thumb are
 * measured on these same roles, in APCA whatever the report gate.
 */
function fitActionFamily(config, system, seedState, semantic, recipes, warnings, systemPrimitiveColors = DEFAULT_SYSTEM_PRIMITIVE_COLORS, semanticP3 = null) {
  const seed = seedState.requested;
  const seedTheme = seedThemeOf(config);
  const alpha = seed.alpha == null ? {} : { alpha: seed.alpha };
  const sys = (role, theme) => systemColor(system, role, theme);
  const members = ['primary', 'primary-hover', 'primary-pressed'];
  // A translucent Seed keeps its opacity when a lightness passes; otherwise
  // the fitted Dark and state colors fall back to an opaque alternative.
  const planes = seed.alpha == null ? [alpha] : [alpha, {}];
  const colorFor = (L, plane, gamut = 'srgb') => canonicalColor({ ...displayableColorAt(L, seed, 1, gamut), ...plane });
  // Fitting measures sRGB, every Brand's base; the P3 twin follows each choice.
  const twin = (role, theme, color) => { if (semanticP3) semanticP3[role][theme] = typeof color === 'function' ? color() : color; };
  // An achromatic Seed only lands on existing opaque System neutral steps, so
  // fitted grays reuse System Primitives instead of minting Brand neutrals.
  const achromaticSteps = seed.C === 0 ? new Set(Object.values(systemPrimitiveColors)
    .filter((color) => color.C === 0 && color.alpha == null).map((color) => color.L)) : null;
  // Each role's pairs involve only that role's color, so a lightness passes or
  // fails independently of the other states. Results are memoized and measured
  // only as the nearest-first search needs them.
  const memo = new Map();
  const passes = (role, theme, L, plane) => {
    if (L < 0 || L > 100 || (achromaticSteps && !achromaticSteps.has(L))) return false;
    const key = role + '|' + theme + '|' + L + '|' + (plane.alpha ?? 1);
    if (memo.has(key)) return memo.get(key);
    semantic[role][theme] = colorFor(L, plane);
    const { checks } = measureResult(semantic, system, new Map(), null, [theme], config.brandCode, GENERATION_CONTRAST_STANDARD, { roles: new Set([role]) });
    const result = checks.length > 0 && checks.every((check) => check.passed);
    memo.set(key, result);
    return result;
  };
  // Nearest passing lightness to `start`; on ties the lighter value wins.
  const nearestPassing = (role, theme, start, plane, ok = () => true) => {
    for (let distance = 0; distance <= 100; distance += 1) {
      for (const L of distance ? [start + distance, start - distance] : [start]) {
        if (ok(L) && passes(role, theme, L, plane)) return L;
      }
    }
    return null;
  };
  const planeFor = (role, theme, start) => planes.find((plane) => nearestPassing(role, theme, start, plane) != null) ?? alpha;
  for (const theme of THEMES) {
    const systemTargets = members.map((role) => sys(ROLE_RECIPES[role].target[theme].system, theme).L);
    let restL = Math.round(seed.L);
    if (theme === seedTheme) {
      semantic.primary[theme] = seed;
      twin('primary', theme, seed);
    } else {
      const plane = planeFor('primary', theme, restL);
      const fitted = nearestPassing('primary', theme, restL, plane);
      if (fitted == null) warnings.push(theme + ' primary cannot meet every declared APCA pairing.');
      else restL = fitted;
      semantic.primary[theme] = fitted == null ? seed : colorFor(restL, plane);
      twin('primary', theme, () => (fitted == null ? seed : colorFor(restL, plane, 'p3')));
      recipes.primary[theme] = { ...recipes.primary[theme], targetL: seed.L, lightness: 'seed-fitted', shift: restL - Math.round(seed.L), adjusted: restL !== Math.round(seed.L), ...semantic.primary[theme] };
    }
    // Hover lifts the resting color slightly while chroma follows relative
    // gamut saturation. Pressed sits between rest and hover, never wine-dark.
    // Where no brighter readable state exists (rest at the lightness end, or
    // a translucent fill), the states step darker by the same distances
    // instead of collapsing onto rest.
    const fitStates = (direction) => {
      const starts = [1, 2].map((index) => Math.max(0, Math.min(100, Math.round(restL + direction * ROLE_RECIPES[members[index]].target[theme].brightenBy))));
      const statePlanes = [1, 2].map((index, position) => planeFor(members[index], theme, starts[position]));
      const ok = (position, L) => passes(members[position + 1], theme, L, statePlanes[position]);
      const away = (L) => (L - restL) * direction;
      let best = null;
      for (const gap of [2, 1]) {
        for (let cost = 0; cost <= 200 && !best; cost += 1) {
          for (let hoverDistance = 0; hoverDistance <= cost && !best; hoverDistance += 1) {
            const pressedDistance = cost - hoverDistance;
            for (const hoverL of hoverDistance ? [starts[0] + hoverDistance, starts[0] - hoverDistance] : [starts[0]]) {
              if (best || hoverL < 0 || hoverL > 100 || away(hoverL) < gap || !ok(0, hoverL)) continue;
              for (const pressedL of pressedDistance ? [starts[1] + pressedDistance, starts[1] - pressedDistance] : [starts[1]]) {
                if (away(pressedL) < gap || away(hoverL) - away(pressedL) < gap) continue;
                if (ok(1, pressedL)) { best = [hoverL, pressedL]; break; }
              }
            }
          }
        }
        if (best) break;
      }
      return { starts, statePlanes, best };
    };
    let fit = fitStates(1);
    if (!fit.best) {
      const darker = fitStates(-1);
      if (darker.best) fit = darker;
    }
    const { starts, statePlanes, best } = fit;
    [1, 2].forEach((index, position) => {
      const role = members[index];
      let L = best?.[position];
      if (L == null) {
        L = nearestPassing(role, theme, starts[position], statePlanes[position], (value) => value > restL)
          ?? nearestPassing(role, theme, starts[position], statePlanes[position], (value) => value < restL)
          ?? restL;
        warnings.push(theme + ' ' + role + ' cannot meet every declared APCA pairing as a distinct state.');
      }
      semantic[role][theme] = L === restL ? semantic.primary[theme] : colorFor(L, statePlanes[position]);
      twin(role, theme, () => (L === restL ? semanticP3.primary[theme] : colorFor(L, statePlanes[position], 'p3')));
      recipes[role][theme] = { ...recipes[role][theme], targetL: starts[position], lightness: 'seed-relative-fitted', shift: L - starts[position], adjusted: L !== starts[position], ...semantic[role][theme] };
    });
  }
}

function toRGBA(color, gamut = 'srgb') {
  return { ...paintOf(color, gamut), alpha: color.alpha ?? 1 };
}

// The System role the checked Switch thumb paints over the Brand track, the
// primary family, per theme: `background-thumb` (white) while it reads on the
// rest, hover and pressed fills under the Brand's standard, else
// `foreground-inverse`, the ink those fills already carry. Chosen on the final
// colors after every edit; the fitter itself still prefers fills that carry the
// white thumb.
function chooseThumb(semantic, system, standard) {
  return Object.fromEntries(THEMES.map((theme) => {
    const thumb = rgbChannels(toRGBA(systemColor(system, 'background-thumb', theme)));
    const readable = ['primary', 'primary-hover', 'primary-pressed'].every((role) => {
      const track = toRGBA(semantic[role][theme]);
      const bases = track.alpha < 1 ? SYSTEM_TEXT_SURFACES.map((surface) => toRGBA(systemColor(system, surface, theme))) : [null];
      return bases.every((base) => {
        const paint = rgbChannels(base ? compositeRGBA(track, base) : track);
        return meetsStandard(standard, wcagRatio(thumb, paint), Math.abs(apcaLc(thumb, paint)), LARGE_MIN);
      });
    });
    return [theme, readable ? 'background-thumb' : 'foreground-inverse'];
  }));
}

// One run measures one gamut: sRGB on the semantic colors, or Display P3 on
// their twins, painted and weighted in that gamut. A P3 check carries the
// same id with a /p3 suffix and names its gamut.
function measureResult(semantic, system, customizedTargets = new Map(), generatedSemantic = null, themes = THEMES, brandCode = 'brand', standard = 'apca', only = null, gamut = 'srgb', thumb = null) {
  const checks = [];
  const uncheckedProtectedPairs = [];
  const effectiveKey = gamut === 'p3' ? 'effectiveP3' : 'effectiveSrgb';
  const systemValue = (role, theme) => {
    const color = systemColor(system, role, theme);
    return { role, token: '--' + role, color, rgba: toRGBA(color, gamut) };
  };
  const brandValue = (role, theme) => {
    const value = { role, token: brandSemanticToken(role, brandCode), color: semantic[role][theme] };
    const systemRole = PAINT_ROLE_MAP[role];
    if (systemRole) {
      value.base = systemValue(systemRole, theme);
      value.rgba = value.color.alpha == null ? toRGBA(value.color, gamut) : surfaceMixPaint(value.color, value.base.color, gamut);
      value.surfacePaint = value.color.alpha != null;
    } else {
      value.rgba = toRGBA(value.color, gamut);
    }
    return value;
  };
  const evaluate = (foreground, background, base, theme) => {
    const fallbackBase = systemValue('background-default', theme);
    const backing = background.surfacePaint ? background.base : base ?? (background.color.alpha != null ? background.base : null);
    const backingPaint = backing?.rgba ?? toRGBA(backing?.color ?? fallbackBase.color, gamut);
    let backgroundPaint = background.surfacePaint ? background.rgba
      : backing || background.color.alpha != null
        ? compositeRGBA(toRGBA(background.color, gamut), backingPaint)
        : toRGBA(background.color, gamut);
    if (backgroundPaint.alpha < 1) backgroundPaint = compositeRGBA(backgroundPaint, toRGBA(fallbackBase.color, gamut));
    const backgroundRgb = rgbChannels(backgroundPaint);
    const foregroundPaint = compositeRGBA(toRGBA(foreground.color, gamut), { ...backgroundRgb, alpha: 1 });
    const rawWcag = wcagRatio(rgbChannels(foregroundPaint), backgroundRgb, gamut);
    const rawApca = Math.abs(apcaLc(rgbChannels(foregroundPaint), backgroundRgb, gamut));
    return { rawWcag, rawApca, backgroundPaint, backgroundRgb, foregroundPaint, fallbackBase, backing };
  };
  const add = ({ role, consumer, theme, state, foreground, background, criteria = TEXT_MIN, base = null, required = true, category = 'brand', note = null, baseline = null }) => {
    // Fitting measures only the pairs owned by the roles being chosen.
    if (only && (!only.roles.has(role) || !required)) return;
    const measured = evaluate(foreground, background, base, theme);
    const actual = { wcag: round(measured.rawWcag, 2), apca: round(measured.rawApca, 1) };
    const passed = meetsStandard(standard, measured.rawWcag, measured.rawApca, criteria);
    const wcagCriterion = criteria.wcagCriterion ?? (criteria.wcag >= 4.5 ? '1.4.3' : '1.4.11');
    const reference = standard === 'wcag'
      ? (typeof criteria.apca === 'number' ? { apca: { minimum: criteria.apca, actual: actual.apca, met: measured.rawApca >= criteria.apca } } : null)
      : (typeof criteria.wcag === 'number' ? { wcag: { criterion: wcagCriterion, minimum: criteria.wcag, actual: actual.wcag, met: measured.rawWcag >= criteria.wcag } } : null);
    let baselineResult = null;
    if (baseline) {
      const baselineMeasured = evaluate(baseline.foreground, baseline.background, baseline.base ?? null, theme);
      baselineResult = {
        wcag: round(baselineMeasured.rawWcag, 2),
        apca: round(baselineMeasured.rawApca, 1),
        passed: meetsStandard(standard, baselineMeasured.rawWcag, baselineMeasured.rawApca, criteria),
        foregroundGamut: gamutStatus(baseline.foreground.color, gamut),
        backgroundGamut: gamutStatus(baseline.background.color, gamut),
      };
    }
    // A failing System baseline must not hide further loss caused by Brand
    // paint. Compare at the report precision, and only for missed criteria.
    // Losses within measurement tolerance (the audit's Lc 0.5 rounding band,
    // WCAG 0.05) are the System's finding, not a Brand regression.
    const worsenedBaseline = baselineResult && (standard === 'wcag'
      ? measured.rawWcag < criteria.wcag && actual.wcag < baselineResult.wcag - 0.05
      : measured.rawApca < criteria.apca && actual.apca < baselineResult.apca - 0.5);
    // A Brand surface that moves a System pair by no more than measurement
    // tolerance leaves the finding with the System color.
    const cause = passed ? 'pass' : baselineResult && !worsenedBaseline
      ? 'system-baseline-failure' : 'brand-context-regression';
    const severity = passed ? 'info' : required ? 'warning' : 'advisory';
    const composed = measured.backing != null || background.color.alpha != null;
    const placement = base ?? measured.backing;
    const stableBackgroundRole = placement ? background.role + '-over-' + placement.role : background.role;
    const referencedRoles = new Set([role, foreground.role, background.role, base?.role, background.base?.role]);
    const affectedTargets = [...referencedRoles]
      .filter((targetRole) => BRAND_ROLE_IDS.includes(targetRole) && customizedTargets.has(targetRole + ':' + theme))
      .map((targetRole) => ({
        customizationId: customizedTargets.get(targetRole + ':' + theme),
        role: targetRole,
        theme,
        generatedValue: generatedSemantic ? formatOklch(generatedSemantic[targetRole][theme]) : undefined,
      }));
    const effectiveBase = measured.backing ?? measured.fallbackBase;
    const bg = {
      role: background.role, token: background.token, value: formatOklch(background.color),
      gamut: gamutStatus(background.color, gamut),
      [effectiveKey]: { r: round(measured.backgroundRgb.r, 6), g: round(measured.backgroundRgb.g, 6), b: round(measured.backgroundRgb.b, 6), alpha: 1 },
      ...(composed ? { composited: true, base: { role: effectiveBase.role, token: effectiveBase.token, value: formatOklch(effectiveBase.color) }, effectiveValue: formatOklch(paintToOklch(measured.backgroundRgb, gamut)) } : {}),
    };
    checks.push({
      id: theme + '/' + category + '/' + consumer + '/' + state + '/' + role + '-on-' + stableBackgroundRole + (gamut === 'srgb' ? '' : '/' + gamut),
      severity, required, category, ...(note ? { note } : {}), cause, passed, role, consumer, theme, state, gamut,
      affectedTargets,
      customizationIds: [...new Set(affectedTargets.map((target) => target.customizationId))],
      foreground: { role: foreground.role, token: foreground.token, value: formatOklch(foreground.color), gamut: gamutStatus(foreground.color, gamut), [effectiveKey]: { r: round(measured.foregroundPaint.r, 6), g: round(measured.foregroundPaint.g, 6), b: round(measured.foregroundPaint.b, 6), alpha: 1 } },
      background: bg, actual, wcag: actual.wcag, apca: actual.apca,
      criteria: { ...criteria }, gate: standard, ...(reference ? { reference } : {}), ...(baselineResult ? { baseline: baselineResult } : {}),
      message: (standard === 'wcag'
        ? (passed ? 'Declared color pair meets its WCAG 2.2 ratio.' : (cause === 'system-baseline-failure' ? 'The System baseline already misses this WCAG 2.2 ratio; the Brand context is measured separately.' : 'WCAG 2.2 ratio ' + actual.wcag + ':1 is below the required ' + criteria.wcag + ':1 (SC ' + wcagCriterion + ').'))
          + (reference ? ' APCA reference: Lc ' + actual.apca + ' (Lc ' + criteria.apca + (reference.apca.met ? ' met' : ' not met') + ').' : '')
        : (passed ? 'Declared color pair meets its APCA contrast tier.' : (cause === 'system-baseline-failure' ? 'The System baseline already misses this APCA tier; the Brand context is measured separately.' : 'APCA Lc ' + actual.apca + ' is below the required Lc ' + criteria.apca + '.'))
          + (reference ? ' WCAG 2.2 reference: ' + actual.wcag + ':1 (SC ' + reference.wcag.criterion + ' ' + criteria.wcag + ':1' + (reference.wcag.met ? ' met' : ' not met') + ').' : ''))
        + (gamut === 'p3' ? ' Measured in Display P3.' : ''),
    });
  };

  for (const theme of themes) {
    const actionGroups = new Map();
    for (const [role, recipe] of Object.entries(ROLE_RECIPES)) {
      if (recipe.kind !== 'solid' || !recipe.group) continue;
      if (!actionGroups.has(recipe.group)) actionGroups.set(recipe.group, []);
      actionGroups.get(recipe.group).push(role);
    }
    const actionBases = SYSTEM_TEXT_SURFACES.map((systemRole) => systemValue(systemRole, theme));
    // Each fill carries its label in foreground-inverse, and as the checked
    // Switch track it carries the System thumb, which identifies the checked
    // position (1.4.11).
    const fillPairs = [
      { foreground: systemValue('foreground-inverse', theme), consumer: null, criteria: TEXT_MIN },
      { foreground: systemValue(thumb?.[theme] ?? 'background-thumb', theme), consumer: SWITCH_TRACK_CONSUMERS.join(', '), criteria: LARGE_MIN },
    ];
    for (const [group, members] of actionGroups) {
      for (const role of members) {
        const fill = brandValue(role, theme);
        const consumer = ROLE_RECIPES[role].consumers.join(', ');
        const state = ROLE_RECIPES[role].state;
        for (const pair of fillPairs) {
          for (const base of fill.color.alpha == null ? [null] : actionBases) {
            add({ role, consumer: pair.consumer ?? consumer, theme, state, foreground: pair.foreground, background: fill, base, criteria: pair.criteria });
          }
        }
        // The fill identifies the control against its surroundings (1.4.11).
        for (const surface of actionBases) {
          add({ role, consumer, theme, state, foreground: fill, background: surface, criteria: LARGE_MIN });
        }
        // Outlined controls keep resting ink while the filled hover brightens.
        // Measure that real resting-ink pair without constraining hover fills.
        if (role === 'primary') {
          for (const textBackground of ['hover-background', 'active-background']) {
            if (!semantic[textBackground]?.[theme]) continue;
            add({ role, consumer: 'Button outlined/transparent and unselected Chip label', theme, state: ROLE_RECIPES[textBackground].state,
              foreground: fill, background: brandValue(textBackground, theme), criteria: TEXT_MIN });
          }
        }
      }
    }
    // Brand text on System canvases and on the opt-in tones products paint:
    // ink, and links in resting primary.
    const bases = [
      ...SYSTEM_TEXT_SURFACES.map((role) => systemValue(role, theme)),
      ...Object.keys(TONE_ROLE_MAP).map((role) => brandValue(role, theme)),
    ];
    for (const [role, consumers] of [['ink', ROLE_RECIPES.ink.consumers], ['primary', LINK_TEXT_CONSUMERS]]) {
      const consumer = consumers.join(', ');
      for (const background of bases) {
        const tone = Object.hasOwn(TONE_ROLE_MAP, background.role);
        add({ role, consumer, theme, state: ROLE_RECIPES[role].state, foreground: brandValue(role, theme), background,
          // Opt-in tones are product-placed paint, so Brand text on them is advisory.
          ...(tone ? { required: false, note: 'Advisory: opt-in Brand tones are painted only where a product chooses them.' }: {}),
          ...(background.color.alpha == null ? {} : { base: systemValue(TONE_ROLE_MAP[background.role], theme) }) });
      }
    }
    // Fitting action roles never needs the tone-owned pairs below.
    const measuresTones = !only || Object.keys(TONE_ROLE_MAP).some((role) => only.roles.has(role));
    for (const textRole of measuresTones ? TONE_TEXT_ROLES : []) {
      for (const [tone, systemRole] of Object.entries(TONE_ROLE_MAP)) {
        const background = brandValue(tone, theme);
        add({ role: tone, consumer: 'System ' + textRole, theme, state: ROLE_RECIPES[tone].state, foreground: systemValue(textRole, theme), background,
          ...(background.color.alpha == null ? {} : { base: systemValue(systemRole, theme) }),
          baseline: { foreground: systemValue(textRole, theme), background: systemValue(systemRole, theme) } });
      }
    }

    const measuresPlanes = !only || Object.keys(PAINT_ROLE_MAP).some((role) => only.roles.has(role));
    if (measuresPlanes) {
      const protectedResult = protectedColorPairs({
        theme,
        systemValue,
        brandValue,
        hasSystemRole: (role) => Boolean(system[role]?.[theme]),
      });
      uncheckedProtectedPairs.push(...protectedResult.unchecked);
      for (const pair of protectedResult.pairs) add(pair);
    }

    for (const [role, systemRole] of Object.entries(INTERACTION_ROLE_MAP)) {
      const background = brandValue(role, theme);
      for (const textRole of ['foreground-default', 'ink']) {
        const foreground = textRole === 'ink' ? brandValue('ink', theme) : systemValue(textRole, theme);
        add({ role, consumer: ROLE_RECIPES[role].consumers.join(', ') + ' / ' + textRole,
          theme, state: ROLE_RECIPES[role].state, foreground, background,
          baseline: { foreground: systemValue('foreground-default', theme), background: systemValue(systemRole, theme) } });
      }
    }

    // State separation is a family property; the fitter enforces it directly,
    // and it is measured once, from sRGB.
    for (const [group, members] of only || gamut !== 'srgb' ? [] : actionGroups) {
      const colors = members.map((role) => semantic[role][theme]);
      const separated = new Set(colors.map(coordinateKey)).size === colors.length;
      const first = members[0];
      const second = members[1];
      const stateTargets = members.filter((role) => customizedTargets.has(role + ':' + theme)).map((role) => ({
        customizationId: customizedTargets.get(role + ':' + theme), role, theme,
        generatedValue: generatedSemantic ? formatOklch(generatedSemantic[role][theme]) : undefined,
      }));
      checks.push({
        id: theme + '/' + group + '/state-separation', severity: separated ? 'info' : 'warning', passed: separated,
        role: first, consumer: [...new Set(members.flatMap((role) => ROLE_RECIPES[role].consumers))].join(', '), theme, gamut,
        affectedTargets: stateTargets, customizationIds: [...new Set(stateTargets.map((target) => target.customizationId))],
        state: members.map((role) => ROLE_RECIPES[role].state).join(', '),
        foreground: { role: first, token: brandSemanticToken(first, brandCode), value: formatOklch(semantic[first][theme]) },
        background: { role: second, token: brandSemanticToken(second, brandCode), value: formatOklch(semantic[second][theme]) },
        actual: { wcag: null, apca: null }, wcag: null, apca: null,
        criteria: { distinctColors: true },
        message: separated ? group + ' state colors remain distinct.' : 'A customization collapses two or more ' + group + ' states to one color.',
      });
    }
  }
  return { checks, uncheckedProtectedPairs };
}

function applyCustomizations(semantic, entries) {
  const targets = new Map();
  for (const entry of entries) {
    for (const target of entry.targets) {
      semantic[target.role][target.theme] = entry.color;
      targets.set(target.role + ':' + target.theme, entry.id);
    }
  }
  return targets;
}

function coordinateKey(color) {
  const value = canonicalColor(color);
  return value.L + '|' + value.C + '|' + value.H + '|' + (value.alpha ?? 1);
}

// Names carry the canonical integer L and the whole-percent alpha, two digits at least.
const lightnessName = (value) => String(canonicalColor({ L: value, C: 0, H: 0 }).L);
const alphaPart = (alpha) => 'a' + String(round(alpha * 100, PRECISION.alpha - 2)).padStart(2, '0');

export function buildBrandPalette(theme) {
  if (theme.palette) return validatePalette(theme, theme.palette);
  const semantic = theme.semantic;
  const customized = theme._customizedTargets ?? new Map();
  const systemRefs = theme._systemPrimitiveRefs ?? {};
  const systemColors = theme._systemPrimitiveColors ?? {};
  const systemByName = new Map(Object.entries(systemColors).map(([name, color]) => {
    if (!color || typeof color !== 'object' || color.aliasOf || /^var\(/.test(color.css ?? '')
      || ![color.L, color.C, color.H].every(Number.isFinite)) {
      throw new BrandInputError('invalid-primitive', 'systemPrimitiveColors.' + name, 'System Primitives require literal OKLCH coordinates; Primitive aliases are not allowed.');
    }
    return [name, canonicalColor(color)];
  }));
  const systemByKey = new Map();
  for (const [name, color] of [...systemByName].sort(([a], [b]) => a.localeCompare(b))) {
    const key = coordinateKey(color);
    if (!systemByKey.has(key)) systemByKey.set(key, name);
  }
  const generated = new Map();
  const reused = new Map();
  const refs = {};
  const referenceSources = {};
  // Roles sharing one Primitive share its P3 value. When their twins differ (a
  // Seed-rule role and a gamut-rule role landing on one sRGB color) the least
  // chroma wins, so the Seed is never painted past what was entered. A reused
  // System Primitive keeps its System value in every gamut.
  const narrowerTwin = (current, twin, color, role, themeName) => {
    if (twin.L !== color.L || twin.H !== color.H || (twin.alpha ?? 1) !== (color.alpha ?? 1)) {
      throw new BrandInputError('invalid-p3-twin', 'semanticP3.' + role + '.' + themeName, 'A Display P3 value must keep its sRGB L, H, and alpha.');
    }
    return current == null || twin.C < current.C ? twin : current;
  };
  const systemNameFor = (role, themeName, color) => {
    const systemRole = BRAND_SEMANTIC_BASES[role];
    const authoredName = systemRole ? systemRefs[systemRole]?.[themeName] : null;
    if (authoredName && (!systemByName.has(authoredName) || coordinateKey(systemByName.get(authoredName)) === coordinateKey(color))) return authoredName;
    return systemByKey.get(coordinateKey(color)) ?? null;
  };
  for (const role of BRAND_ROLE_IDS) {
    refs[role] = {};
    referenceSources[role] = {};
    for (const themeName of THEMES) {
      const sourceColor = semantic[role][themeName];
      const color = { ...canonicalColor(sourceColor), ...(sourceColor.css ? { css: sourceColor.css } : {}) };
      const twinColor = theme.semanticP3?.[role]?.[themeName];
      const key = coordinateKey(color);
      const target = { role, theme: themeName };
      const customId = customized.get(role + ':' + themeName);
      const systemName = systemNameFor(role, themeName, color);
      const useSystem = systemName != null;
      const name = systemName;
      const targetMap = useSystem ? reused : generated;
      const entryKey = useSystem ? name ?? key : key;
      if (!targetMap.has(entryKey)) {
        const systemColor = name ? systemByName.get(name) : null;
        targetMap.set(entryKey, {
          key: entryKey,
          name: name ?? null,
          color: systemColor ?? color,
          usedBy: [],
          targets: [],
          ids: new Set(),
          css: color.css,
        });
      }
      const entry = targetMap.get(entryKey);
      entry.usedBy.push(brandSemanticToken(role, theme.config?.brandCode ?? suggestedBrandCode(theme.config?.name)) + ' (' + themeName + ')');
      entry.targets.push(target);
      if (customId) entry.ids.add(customId);
      if (color.css) entry.css = color.css;
      if (twinColor && !useSystem) entry.p3 = narrowerTwin(entry.p3, canonicalColor(twinColor), color, role, themeName);
      refs[role][themeName] = entryKey;
      referenceSources[role][themeName] = useSystem ? 'system' : 'brand';
    }
  }

  // Endpoints are black/white rather than Seed family members; an exact System
  // match was reused above, and any remaining alpha keeps neutral C/H.
  // Achromatic ink/surface fallbacks likewise sit outside the family.
  const outsideFamily = ({ color }) => isLightnessEndpoint(color.L) || color.C === 0;
  const familyMembers = [...generated.values()].filter((entry) => !outsideFamily(entry));
  if ([...generated.values()].some(({ color }) => isLightnessEndpoint(color.L) && color.C !== 0)) {
    throw new BrandInputError('chromatic-lightness-endpoint', 'palette', 'Brand colors at L 0 or 100 are black or white; they cannot carry Seed chroma or hue.');
  }
  const familyAnchor = theme.seed?.requested ?? semantic.primary.light;
  const expectedFamily = canonicalBrandColor(familyAnchor);
  // Hue identifies the family; each lightness may choose its own chroma.
  if (familyMembers.some((entry) => entry.color.H !== expectedFamily.H)) {
    throw new BrandInputError('inconsistent-primitive-family', 'palette', 'Every chromatic Brand Primitive must retain the Seed hue.');
  }
  const names = new Map();
  const family = brandColorFamily(expectedFamily);
  const familyOf = (entry) => outsideFamily(entry) || expectedFamily.C === 0 ? brandColorFamily(entry.color) : family;
  const brandCode = theme.config?.brandCode ?? suggestedBrandCode(theme.config?.name);
  for (const entry of reused.values()) names.set(entry.key, entry.name ?? entry.key);
  for (const entry of generated.values()) {
    const L = lightnessName(entry.color.L);
    const alpha = entry.color.alpha == null ? '' : '-' + alphaPart(entry.color.alpha);
    const entryFamily = familyOf(entry);
    names.set(entry.key, entryFamily + '-' + L + alpha + '-' + brandCode);
  }
  // Preserve distinct custom/generated chromas at the same L and alpha. The
  // optional coordinate is emitted only when the ordinary name would collide.
  const nameCounts = new Map();
  for (const entry of generated.values()) {
    const name = names.get(entry.key);
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
  }
  for (const entry of generated.values()) {
    const name = names.get(entry.key);
    if (nameCounts.get(name) < 2) continue;
    const C = brandChromaPart(entry.color.C);
    const alpha = entry.color.alpha == null ? '' : '-' + alphaPart(entry.color.alpha);
    names.set(entry.key, familyOf(entry) + '-' + lightnessName(entry.color.L) + '-' + C + alpha + '-' + brandCode);
  }
  const primitives = [...reused.values()].map((entry) => ({
    name: names.get(entry.key),
    color: entry.color,
    cssValue: null,
    colorP3: null,
    cssValueP3: null,
    usedBy: [...new Set(entry.usedBy)].sort(),
    targets: entry.targets,
    customizationIds: [...entry.ids].sort(),
    customized: entry.ids.size > 0,
    status: 'system',
    source: 'system',
  })).concat([...generated.values()].map((entry) => ({
    name: names.get(entry.key),
    color: entry.color,
    cssValue: formatOklch(entry.color),
    colorP3: entry.p3 ?? null,
    cssValueP3: entry.p3 ? formatOklch(entry.p3) : null,
    usedBy: [...new Set(entry.usedBy)].sort(),
    targets: entry.targets,
    customizationIds: [...entry.ids].sort(),
    customized: entry.ids.size > 0,
    status: entry.ids.size ? 'customized' : 'generated',
    source: 'brand',
  }))).sort((a, b) => b.color.L - a.color.L || a.color.C - b.color.C || a.color.H - b.color.H || (a.color.alpha ?? 1) - (b.color.alpha ?? 1) || a.name.localeCompare(b.name));

  for (const primitive of primitives) {
    if (primitiveLightness(primitive.name) !== primitive.color.L) {
      throw new BrandInputError('primitive-lightness-mismatch', 'palette.' + primitive.name, 'Primitive --' + primitive.name + ' must name its actual L ' + primitive.color.L + '; compatibility aliases are not allowed.');
    }
  }

  const references = Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, {
    light: names.get(refs[role].light),
    dark: names.get(refs[role].dark),
  }]));
  const generatedNames = new Map([...generated.values()].map((entry) => [entry.key, names.get(entry.key)]));
  const systemNames = new Map([...reused.values()].map((entry) => [coordinateKey(entry.color), names.get(entry.key)]));
  const nameOf = (color) => {
    const key = coordinateKey(color);
    const name = generatedNames.get(key) ?? systemNames.get(key) ?? names.get(key);
    if (!name) throw new BrandInputError('missing-primitive', 'palette', 'No primitive exists for ' + formatOklch(color) + '.');
    return name;
  };
  return { primitives, references, referenceSources, nameOf };
}

function validatePalette(theme, palette) {
  const expected = buildBrandPalette({ ...theme, palette: undefined });
  const entries = new Map(expected.primitives.map((primitive) => [primitive.name, primitive]));
  const seen = new Set();
  const invalid = () => { throw new BrandInputError('invalid-palette', 'palette', 'Primitive names, literal OKLCH values, family coordinates, and Semantic references must match the calculated palette; Primitive aliases are not allowed.'); };
  if (!Array.isArray(palette?.primitives) || palette.primitives.length !== expected.primitives.length) invalid();
  for (const primitive of palette.primitives) {
    const reference = entries.get(primitive.name);
    if (!reference || seen.has(primitive.name) || primitive.source !== reference.source || primitive.aliasOf || primitive.color?.aliasOf
      || primitiveLightness(primitive.name) !== primitive.color?.L
      || !['L', 'C', 'H'].every((key) => primitive.color?.[key] === reference.color[key])
      || (primitive.color.alpha ?? 1) !== (reference.color.alpha ?? 1)
      || primitive.cssValue !== reference.cssValue
      || (primitive.cssValueP3 ?? null) !== reference.cssValueP3) invalid();
    seen.add(primitive.name);
  }
  for (const role of BRAND_ROLE_IDS) {
    for (const mode of THEMES) if (palette.references?.[role]?.[mode] !== expected.references[role][mode]) invalid();
  }
  return palette;
}

function buildReport(semantic, generatedSemantic, system, seed, config, palette, customizedTargets, semanticP3 = null, thumb = null) {
  const measured = measureResult(semantic, system, customizedTargets, generatedSemantic, config.themes, config.brandCode, config.contrastStandard, null, 'srgb', thumb);
  // Display P3 pairs are measured on the P3 twins with APCA's P3 weights; a P3
  // miss is a finding like any other, and every check names its gamut.
  const measuredP3 = semanticP3 ? measureResult(semanticP3, system, customizedTargets, generatedSemantic, config.themes, config.brandCode, config.contrastStandard, null, 'p3', thumb) : null;
  const checks = measuredP3 ? [...measured.checks, ...measuredP3.checks] : measured.checks;
  const warnings = [];
  const advisories = [];
  const baselineIssues = [];
  const p3 = config.gamuts.includes('p3');
  if (seed.adjusted) warnings.push({ code: 'seed-out-of-srgb', message: 'The normalized Seed exceeds the sRGB gamut. Generated tones retain its hue and relative gamut utilization; unchanged Seed paint still depends on the device gamut.' });
  if (p3 && !fitsGamut(seed.requested, 'p3')) warnings.push({ code: 'seed-out-of-p3', message: 'The normalized Seed exceeds the Display P3 gamut as well. Generated tones retain its hue and relative gamut utilization in both gamuts; unchanged Seed paint is clipped on every screen.' });
  for (const entry of config.customizations) {
    if (entry.color.sourceGamut === 'out-of-srgb' && entry.targets.some((target) => config.themes.includes(target.theme))) {
      warnings.push({ code: 'custom-color-out-of-srgb', customizationId: entry.id, message: 'Customized color ' + entry.id + ' remains unchanged and is outside the sRGB gamut.' });
      if (p3 && !fitsGamut(entry.color, 'p3')) warnings.push({ code: 'custom-color-out-of-p3', customizationId: entry.id, message: 'Customized color ' + entry.id + ' is outside the Display P3 gamut as well.' });
    }
  }
  for (const check of checks) {
    // The System is sRGB; its baseline findings are reported once, from sRGB.
    if (check.baseline && !check.baseline.passed && check.gamut === 'srgb') baselineIssues.push({ code: 'system-baseline-contrast', checkId: check.id, message: check.message, actual: check.baseline });
    if (check.passed) continue;
    const item = { code: check.required === false ? 'advisory-contrast' : 'contrast-warning', checkId: check.id, message: check.message, cause: check.cause };
    if (check.severity === 'advisory') advisories.push(item);
    else if (check.cause !== 'system-baseline-failure') warnings.push(item);
  }
  for (const primitive of palette.primitives) {
    if (!primitive.usedBy.length) throw new BrandInputError('unused-primitive', 'palette.' + primitive.name, 'Palette contains an unused Primitive.');
  }
  const exportStatus = config.exportPolicy == null ? 'policy-unset'
    : config.exportPolicy === 'strict' && warnings.length ? 'strict-blocked'
      : config.exportPolicy === 'acknowledge' && warnings.length ? 'acknowledgement-required' : 'ready';
  return {
    errors: [],
    warnings,
    advisories,
    baselineIssues,
    checks,
    scope: {
      themes: [...config.themes],
      gamuts: [...config.gamuts],
      // Named whenever it is not the Light default, so consumers can tell
      // which theme shows the Seed as entered.
      ...(config.seedTheme || config.themes.length === 1 ? { seedTheme: seedThemeOf(config) } : {}),
      ...(thumb ? { thumb: { ...thumb } } : {}),
      roles: [...BRAND_ROLE_IDS],
      systemSurfaces: [...SYSTEM_TEXT_SURFACES],
      brandTones: Object.keys(TONE_ROLE_MAP),
      brandFeedback: Object.keys(INTERACTION_ROLE_MAP),
      combinations: 'Declared action fill, Switch thumb, link text, and ink pairs; System text on opt-in Brand tones; Brand ink and System text on Brand hover, pressed, and selected planes; plus protected keyboard focus, Destructive, and advisory Status pairs on Brand planes, across light and dark.',
      systemInvariance: 'Protected System role values are read from the canonical System sources and are not altered by this engine. This report measures the declared pairs only; other consumers and System source/build parity need the unified source validator.',
      limitations: ['A pass covers only the combinations listed here; it does not certify every aspect of UI accessibility.'],
      primitiveCount: palette.primitives.length,
      generatedPrimitiveCount: palette.primitives.filter((primitive) => primitive.status === 'generated' || primitive.status === 'customized').length,
      reusedSystemPrimitiveCount: palette.primitives.filter((primitive) => primitive.status === 'system').length,
      uncheckedProtectedPairs: measured.uncheckedProtectedPairs,
      protectedPairStatus: measured.uncheckedProtectedPairs.length ? 'partial' : 'checked',
    },
    exportPolicy: config.exportPolicy,
    exportStatus,
    contrastStandard: config.contrastStandard,
  };
}

function deepFreeze(value, seen = new WeakSet()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value)) deepFreeze(child, seen);
  return Object.freeze(value);
}

const BRAND_CONFIG_KEYS = new Set(['$schema', 'schemaVersion', 'seed', 'name', 'brandCode', 'exportPolicy', 'contrastStandard', 'customizations', 'themes', 'seedTheme', 'gamuts']);

/** Calculate all semantic colors, user edits, Primitives, and diagnostics once. */
export function deriveBrandTheme(input, {
  system = SYSTEM_ROLES,
  systemPrimitiveRefs = DEFAULT_SYSTEM_PRIMITIVE_REFS,
  systemPrimitiveColors = DEFAULT_SYSTEM_PRIMITIVE_COLORS,
} = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new BrandInputError('invalid-config', 'config', 'Brand config must be an object.');
  if (input.schemaVersion != null && input.schemaVersion !== 1) throw new BrandInputError('unsupported-schema', 'schemaVersion', 'schemaVersion must be 1.');
  if (typeof input.seed !== 'string') throw new BrandInputError('missing-seed', 'seed', 'Brand config seed is required.');
  if (input.name != null && typeof input.name !== 'string') throw new BrandInputError('invalid-name', 'name', 'name must be a string.');
  if (input.brandCode !== undefined && (typeof input.brandCode !== 'string' || !BRAND_CODE_PATTERN.test(input.brandCode))) throw new BrandInputError('invalid-brand-code', 'brandCode', 'brandCode must start with a lowercase letter and contain only lowercase letters and digits; alpha spellings such as a12 are reserved.');
  for (const key of Object.keys(input)) {
    if (!BRAND_CONFIG_KEYS.has(key)) throw new BrandInputError('unknown-config-field', key, 'Unknown Brand config field: ' + key + '.');
  }
  if (input.exportPolicy != null && !['acknowledge', 'strict'].includes(input.exportPolicy)) throw new BrandInputError('invalid-export-policy', 'exportPolicy', 'exportPolicy must be acknowledge, strict, or null.');
  if (input.contrastStandard !== undefined && !CONTRAST_STANDARDS.includes(input.contrastStandard)) throw new BrandInputError('invalid-contrast-standard', 'contrastStandard', 'contrastStandard must be apca or wcag.');
  if (input.customizations != null && !Array.isArray(input.customizations)) throw new BrandInputError('invalid-customizations', 'customizations', 'customizations must be an array.');
  if (input.themes !== undefined && (!Array.isArray(input.themes) || !input.themes.length || input.themes.some((theme) => !THEMES.includes(theme)) || new Set(input.themes).size !== input.themes.length)) {
    throw new BrandInputError('invalid-themes', 'themes', 'themes must contain light, dark, or both without duplicates.');
  }
  const themes = input.themes === undefined ? [...THEMES] : THEMES.filter((theme) => input.themes.includes(theme));
  if (input.seedTheme !== undefined && (!THEMES.includes(input.seedTheme) || !themes.includes(input.seedTheme))) {
    throw new BrandInputError('invalid-seed-theme', 'seedTheme', 'seedTheme must be a supported light or dark theme.');
  }
  if (input.gamuts !== undefined && (!Array.isArray(input.gamuts) || !input.gamuts.includes('srgb') || input.gamuts.some((gamut) => !GAMUTS.includes(gamut)) || new Set(input.gamuts).size !== input.gamuts.length)) {
    throw new BrandInputError('invalid-gamuts', 'gamuts', 'gamuts must list srgb, optionally with p3, without duplicates.');
  }
  const gamuts = input.gamuts === undefined ? [...DEFAULT_GAMUTS] : GAMUTS.filter((gamut) => input.gamuts.includes(gamut));
  // The gamut choice is echoed only when it differs from the default, and it
  // enters the revision only when Display P3 is on, so an sRGB only result has
  // one revision whether gamuts was omitted or set.
  const gamutOption = gamuts.join() === DEFAULT_GAMUTS.join() ? {} : { gamuts };
  const themeOptions = {
    ...(input.themes === undefined ? {} : { themes }),
    ...(input.seedTheme === undefined ? {} : { seedTheme: input.seedTheme }),
    ...(input.contrastStandard === undefined ? {} : { contrastStandard: input.contrastStandard }),
  };

  let seed;
  try { seed = parseColor(input.seed); }
  catch (error) { throw new BrandInputError('invalid-seed', 'seed', error.message); }
  const config = {
    seedInput: input.seed,
    exportPolicy: input.exportPolicy ?? null,
    contrastStandard: input.contrastStandard ?? 'apca',
    themes, seedTheme: input.seedTheme, gamuts,
    customizations: [], name: input.name, brandCode: input.brandCode ?? suggestedBrandCode(input.name),
  };
  for (const base of Object.values(BRAND_SEMANTIC_BASES)) {
    if (Object.hasOwn(system, base + '-' + config.brandCode)) throw new BrandInputError('semantic-name-collision', 'brandCode', 'Choose another brandCode: --' + base + '-' + config.brandCode + ' is already a System Semantic.');
    if (!Object.hasOwn(system, base)) throw new BrandInputError('unknown-system-semantic', 'semantic.' + base, 'Brand Semantic base --' + base + ' must exist in authored System semantics.');
  }
  const owners = new Map();
  const ids = new Set();
  for (const [index, entry] of (input.customizations ?? []).entries()) {
    const path = 'customizations[' + index + ']';
    if (!entry || typeof entry.id !== 'string' || !entry.id.trim()) throw new BrandInputError('invalid-customization', path + '.id', 'Customization needs a stable non-empty id.');
    if (ids.has(entry.id)) throw new BrandInputError('duplicate-customization-id', path + '.id', 'Customization id must be unique.');
    ids.add(entry.id);
    if (!Array.isArray(entry.targets) || !entry.targets.length) throw new BrandInputError('invalid-targets', path + '.targets', 'Customization needs role/theme targets.');
    if (typeof entry.color !== 'string') throw new BrandInputError('invalid-customization-color', path + '.color', 'Customization color must be a string.');
    const parsed = parseColor(entry.color);
    // Chroma is independent; the palette qualifies same-L collisions when needed.
    // Stored edits keep their chosen L/C/alpha; hue follows the Seed.
    const effective = canonicalFamilyColor(parsed, seed);
    const color = { ...parsed, ...effective, css: formatOklch(effective), sourceGamut: inGamut(effective.L, effective.C, effective.H, 1e-7) ? 'srgb' : 'out-of-srgb' };
    const targets = entry.targets.map((target, targetIndex) => {
      const targetPath = path + '.targets[' + targetIndex + ']';
      if (!target || !BRAND_ROLE_IDS.includes(target.role) || !THEMES.includes(target.theme)) throw new BrandInputError('invalid-target', targetPath, 'Target must name a canonical role and light/dark theme.');
      const key = target.role + ':' + target.theme;
      if (owners.has(key)) throw new BrandInputError('duplicate-target', targetPath, 'Target ' + key + ' already belongs to customization ' + owners.get(key) + '.');
      owners.set(key, entry.id);
      return { role: target.role, theme: target.theme };
    });
    config.customizations.push({ id: entry.id, targets, color });
  }

  const requested = canonicalBrandColor(seed);
  const H = requested.C === 0 ? 0 : requested.H;
  const cusp = maxChromaInGamut(requested.L, H);
  const fitted = fittedSeed({ ...requested, H, css: seed.css, sourceFormat: seed.sourceFormat, sourceGamut: seed.sourceGamut });
  const seedState = {
    input: input.seed,
    authoredSeed: { input: input.seed, coordinates: { ...requested, H } },
    requested: { ...requested, H },
    fitted,
    adjusted: seed.sourceGamut !== 'srgb' && fitted.C < requested.C,
    displayPolicy: 'integer L/H and alpha percent; truncate C to four decimals; retain Seed hue and relative gamut utilization in actions, tones, and feedback planes, at full strength in Light and 60% in Dark',
    cusp: round(cusp),
    cuspP3: round(maxChromaInGamut(requested.L, H, 28, 'p3')),
    ...requested,
  };
  const generated = buildGenerated(config, system, seedState, systemPrimitiveColors);
  const generatedSemantic = Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, { ...generated.semantic[role] }]));
  const semantic = Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, { ...generated.semantic[role] }]));
  const semanticP3 = generated.semanticP3 ? Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, { ...generated.semanticP3[role] }])) : null;
  const customizedTargets = new Map();
  for (const entry of config.customizations) {
    for (const target of entry.targets) {
      const systemSurface = Object.hasOwn(PAINT_ROLE_MAP, target.role) ? systemColor(system, PAINT_ROLE_MAP[target.role], target.theme) : null;
      semantic[target.role][target.theme] = systemSurface && paintsSystemSurface(entry.color, systemSurface) ? systemSurface : entry.color;
      // An explicit color is painted as entered in every gamut.
      if (semanticP3) semanticP3[target.role][target.theme] = semantic[target.role][target.theme];
      customizedTargets.set(target.role + ':' + target.theme, entry.id);
    }
  }

  const thumb = chooseThumb(semantic, system, config.contrastStandard);

  const configForRevision = {
    schemaVersion: 1,
    seed: formatOklch(requested),
    ...themeOptions,
    ...(gamuts.includes('p3') ? { gamuts } : {}),
    exportPolicy: config.exportPolicy,
    name: config.name,
    brandCode: config.brandCode,
    customizations: config.customizations.map(({ id, targets, color }) => ({
      id,
      targets: [...targets].sort((a, b) => (a.role + a.theme).localeCompare(b.role + b.theme)),
      color: formatOklch(color),
    })).sort((a, b) => a.id.localeCompare(b.id)),
    system,
    systemPrimitiveRefs,
    systemPrimitiveColors,
    precision: PRECISION,
    engineVersion: 'brand-machine-1',
  };
  const result = {
    revision: stableHash(configForRevision),
    seed: seedState,
    authoredSeed: seedState.authoredSeed,
    displayIdentity: requested,
    identityPolicy: { authoredInputPreserved: true, display: seedState.displayPolicy },
    H,
    exportPolicy: config.exportPolicy,
    contrastStandard: config.contrastStandard,
    gamuts: [...gamuts],
    semantic,
    semanticP3,
    thumb,
    generatedSemantic,
    semanticRefs: null,
    recipes: generated.recipes,
    contrast: null,
    warnings: generated.warnings,
    // Why the machine could not fit a role; report warnings replace `warnings` below.
    derivationWarnings: [...generated.warnings],
    _customizedTargets: customizedTargets,
    _system: system,
    _systemPrimitiveRefs: systemPrimitiveRefs,
    _systemPrimitiveColors: systemPrimitiveColors,
    config: {
      schemaVersion: 1, seed: formatOklch(requested),
      ...themeOptions,
      ...gamutOption,
      exportPolicy: config.exportPolicy,
      name: config.name,
      brandCode: config.brandCode,
      customizations: config.customizations.map(({ id, targets, color }) => ({ id, targets, color: formatOklch(color) })),
    },
  };
  result.palette = buildBrandPalette(result);
  result.semanticRefs = result.palette.references;
  result.report = buildReport(semantic, generatedSemantic, system, seedState, config, result.palette, customizedTargets, semanticP3, thumb);
  result.contrast = result.report.checks;
  result.warnings = result.report.warnings.map((warning) => warning.message);
  result.revision = stableHash({
    ...configForRevision,
    finalSemantic: Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, Object.fromEntries(THEMES.map((theme) => [theme, canonicalColor(semantic[role][theme])]))])),
    semanticRefs: result.semanticRefs,
    checks: result.report.checks.map(({ id, passed, actual, criteria, cause, severity }) => ({ id, passed, actual, criteria, cause, severity })),
  });
  result.report.revision = result.revision;
  return deepFreeze(result);
}

export function validateBrandTheme(theme) {
  if (!theme?.revision || !theme?.report || !Array.isArray(theme.report.checks)) {
    throw new BrandInputError('invalid-theme-result', 'theme', 'Expected a result from deriveBrandTheme().');
  }
  return theme.report;
}

export function describeRoleRecipe(entry) {
  if (!entry) return '';
  if (entry.alphaOf) return Math.round(entry.alpha * 100) + '% of ' + entry.alphaOf;
  const parts = ['L ' + (entry.lightness ?? entry.targetL ?? 'role recipe')];
  if (entry.shift) parts.push('group shift ' + (entry.shift > 0 ? '+' : '') + entry.shift);
  if (entry.chroma) parts.push('chroma ' + entry.chroma);
  if (entry.contrast) parts.push('contrast ' + entry.contrast);
  return parts.join(' · ');
}

// -----------------------------------------------------------------------------
// CSS outputs
// -----------------------------------------------------------------------------

const brandToken = (role) => '--brand-color-' + role;
const TAG_BACKGROUND_TOKEN = '--brand-color-tag-background';
const THUMB_TOKEN = '--brand-color-thumb';
export const BRAND_SCOPE_ATTRIBUTE = 'data-brand-color';

function systemPrimitiveName(theme, role, themeName) {
  const name = theme._systemPrimitiveRefs?.[role]?.[themeName] ?? DEFAULT_SYSTEM_PRIMITIVE_REFS[role]?.[themeName];
  if (!name) throw new BrandInputError('missing-system-primitive-reference', 'systemPrimitiveRefs.' + role + '.' + themeName, 'System source does not expose a Primitive reference for --' + role + ' (' + themeName + '). Run the canonical token sync.');
  return name;
}

function systemPair(theme, role) {
  return 'light-dark(var(--' + systemPrimitiveName(theme, role, 'light') + '), var(--' + systemPrimitiveName(theme, role, 'dark') + '))';
}

export function brandThemeBlocks(theme, paletteOrFormatter = undefined) {
  const formatPrimitive = typeof paletteOrFormatter === 'function' ? paletteOrFormatter : null;
  const palette = formatPrimitive || !paletteOrFormatter ? buildBrandPalette(theme) : validatePalette(theme, paletteOrFormatter);
  const brandPrimitives = palette.primitives.filter(({ source }) => source !== 'system');
  const primitiveLine = (name, color) => {
    const canonical = formatOklch(color);
    if (formatPrimitive && formatPrimitive(color) !== canonical) {
      throw new BrandInputError('invalid-primitive-format', 'palette.' + name, 'Primitive formatters must emit the exact canonical literal ' + canonical + '; aliases or changed colors are not allowed.');
    }
    return '--' + name + ': ' + canonical + ';';
  };
  const primitiveLines = brandPrimitives.map(({ name, color }) => primitiveLine(name, color));
  // Display P3 restates only the Primitives whose P3 value differs, under the
  // same names, so Semantic references and consumers never change.
  const primitiveLinesP3 = brandPrimitives.filter(({ colorP3, cssValue, cssValueP3 }) => colorP3 && cssValueP3 !== cssValue)
    .map(({ name, colorP3 }) => primitiveLine(name, colorP3));
  const primitivePair = (role) => 'light-dark(var(--' + palette.references[role].light + '), var(--' + palette.references[role].dark + '))';
  const primitiveColors = new Map(palette.primitives.map(({ name, color }) => [name, color]));
  // A translucent Brand surface replaces its System surface in scope, so it is
  // painted opaque: the Seed-colored Primitive mixed into that System surface in
  // Oklab by its alpha share, the same paint the contrast report measures.
  const surfacePaint = (role, themeName) => {
    const name = palette.references[role][themeName];
    const alpha = primitiveColors.get(name)?.alpha;
    if (alpha == null) return 'var(--' + name + ')';
    return 'color-mix(in oklab, oklch(from var(--' + name + ') l c h / 100%) ' + round(alpha * 100, PRECISION.alpha - 2) + '%, var(--'
      + systemPrimitiveName(theme, PAINT_ROLE_MAP[role], themeName) + '))';
  };
  const surfacePair = (role) => 'light-dark(' + surfacePaint(role, 'light') + ', ' + surfacePaint(role, 'dark') + ')';
  const canonicalLines = BRAND_ROLE_IDS.map((role) => brandSemanticToken(role, theme.config.brandCode) + ': '
    + (Object.hasOwn(PAINT_ROLE_MAP, role) ? surfacePair(role) : primitivePair(role)) + ';');
  const brandRoleLines = BINDING_ROLE_IDS.map((role) => brandToken(role) + ': var(' + brandSemanticToken(role, theme.config.brandCode) + ');');
  const systemRoleLines = BINDING_ROLE_IDS.map((role) => brandToken(role) + ': ' + systemPair(theme, BRAND_SEMANTIC_BASES[role]) + ';');
  // Brand Tag fill: the resting primary, the same pair as the filled Button
  //; neutral boundaries restate the System Tag's top-level steps
  //.
  const tagBrandLine = TAG_BACKGROUND_TOKEN + ': var(' + brandSemanticToken('primary', theme.config.brandCode) + ');';
  const tagSystemLine = TAG_BACKGROUND_TOKEN + ': light-dark(var(--' + systemPrimitiveName(theme, TONE_ROLE_MAP[TAG_BACKGROUND_TONES.light], 'light')
    + '), var(--' + systemPrimitiveName(theme, TONE_ROLE_MAP[TAG_BACKGROUND_TONES.dark], 'dark') + '));';
  // The checked Switch thumb binds only where white cannot read on the Brand
  // track; the System scope restores the white thumb, and every other Brand
  // leaves the Switch on its own fallback.
  const thumbLines = THEMES.some((mode) => theme.thumb?.[mode] === 'foreground-inverse') ? {
    brand: [THUMB_TOKEN + ': light-dark(var(--' + systemPrimitiveName(theme, theme.thumb.light, 'light') + '), var(--' + systemPrimitiveName(theme, theme.thumb.dark, 'dark') + '));'],
    system: [THUMB_TOKEN + ': var(--background-thumb);'],
  } : { brand: [], system: [] };
  const root = [...canonicalLines, ...brandRoleLines, tagBrandLine];
  const action = [
    '--action-primary: ' + primitivePair('primary') + ';',
    '--action-primary-hover: ' + primitivePair('primary-hover') + ';',
    '--action-primary-active: ' + primitivePair('primary-pressed') + ';',
    ...Object.entries(INTERACTION_ROLE_MAP).map(([role, token]) => '--' + token + ': var(' + brandSemanticToken(role, theme.config.brandCode) + ');'),
  ];
  // A System boundary reads the Surface rule's state plane candidate first
  // (--nanaos-internal-state-*-background, the nearest neutral rung's own
  // selected / hover / pressing distances) and keeps the canvas pair as the
  // fallback, the same binding as interaction/_states.scss, so a neutral
  // control inside a Brand scope still sits at its surface's distance.
  const systemAction = [
    '--action-primary: ' + systemPair(theme, 'action-primary') + ';',
    '--action-primary-hover: ' + systemPair(theme, 'action-primary-hover') + ';',
    '--action-primary-active: ' + systemPair(theme, 'action-primary-active') + ';',
    ...Object.values(INTERACTION_ROLE_MAP).map((token) => '--' + token + ': var(--nanaos-internal-' + token + ', ' + systemPair(theme, token) + ');'),
  ];
  return {
    primitives: primitiveLines,
    primitivesP3: primitiveLinesP3,
    root,
    brand: [...canonicalLines, ...brandRoleLines, tagBrandLine, ...thumbLines.brand, ...action],
    system: [...systemRoleLines, tagSystemLine, ...thumbLines.system, ...systemAction],
  };
}

export function renderBrandThemeCss(theme, { scope = '', layer = 'nanaos.product' } = {}) {
  const blocks = brandThemeBlocks(theme);
  const indent = (lines) => lines.map((line) => '    ' + line).join('\n');
  const selectors = (value) => scope
    ? scope + '[' + BRAND_SCOPE_ATTRIBUTE + '~="' + value + '"], ' + scope + ' [' + BRAND_SCOPE_ATTRIBUTE + '~="' + value + '"]'
    : '[' + BRAND_SCOPE_ATTRIBUTE + '~="' + value + '"]';
  const appearanceSelectors = (value) => scope
    ? scope + '[data-appearance="' + value + '"], ' + scope + ' [data-appearance="' + value + '"]'
    : '[data-appearance="' + value + '"]';
  const rules = [
    (scope || ':root') + ' {\n' + indent([...blocks.primitives, '', ...blocks.root]).replace(/\n\s+\n/, '\n\n') + '\n  }',
    // Wide gamut screens repaint the differing Primitives in place, so every
    // light-dark(var(--…)) Semantic above follows without a second block.
    ...(blocks.primitivesP3.length ? ['@media ' + GAMUT_MEDIA.p3 + ' {\n    ' + (scope || ':root') + ' {\n' + indent(blocks.primitivesP3).replace(/^/gm, '  ') + '\n    }\n  }'] : []),
    selectors('brand') + ', ' + appearanceSelectors('brand') + ' {\n' + indent(blocks.brand) + '\n  }',
    selectors('system') + ', ' + appearanceSelectors('neutral') + ' {\n' + indent(blocks.system) + '\n  }',
  ];
  const brandName = (theme.config.name ?? 'Unnamed brand').replace(/\*\//g, '* /').replace(/[\r\n]/g, ' ');
  const header = '/* nanaOS Brand Machine — Seed ' + theme.seed.input + '; result ' + theme.revision + '.\n'
    + ' * Brand: ' + brandName + '; Primitive suffix: -' + theme.config.brandCode + ' (brandCode).\n'
    + ' * Primitive: --{color}-{L}[-c{chroma}][-a{alpha}]-{brandCode}; Semantic: --{exact-system-semantic}-{brandCode}.\n * L/H round half-up to integers; C truncates to four decimals; alpha truncates to an integer percent.\n'
    + (blocks.primitivesP3.length ? ' * Display P3 screens repaint the Primitives under @media ' + GAMUT_MEDIA.p3 + ' with the chroma P3 allows at the same L and H; sRGB screens keep the values above.\n' : '')
    + ' * Codes are local to each download. When combining brands, choose distinct brandCode values, regenerate, and apply each theme in a separate scope.\n */';
  return layer
    ? [header, '@layer ' + layer + ' {', '  ' + rules.join('\n\n  '), '}', ''].join('\n')
    : [header, rules.join('\n\n'), ''].join('\n');
}
