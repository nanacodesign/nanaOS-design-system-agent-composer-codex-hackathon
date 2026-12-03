import { parseBrandPrimitiveName } from './primitive-names.js';

/** Canonical storage and output precision for every System and Brand color. */
export const OKLCH_PRECISION = Object.freeze({ L: 0, C: 4, H: 0, alpha: 2 });

/** Round ties upward, including decimal ties affected by binary representation. */
export function roundHalfUp(value, places = 0) {
  const factor = 10 ** places;
  const scaled = value * factor;
  return Math.round(scaled + Number.EPSILON * Math.abs(scaled)) / factor;
}

/** Drop extra decimal places without losing already canonical binary decimals. */
export function truncateDecimal(value, places = 0) {
  const factor = 10 ** places;
  const scaled = value * factor;
  return Math.trunc(scaled + Number.EPSILON * Math.abs(scaled)) / factor;
}

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

export function canonicalColor(color) {
  const L = roundHalfUp(clamp(color.L, 0, 100), OKLCH_PRECISION.L);
  const C = truncateDecimal(Math.max(0, color.C), OKLCH_PRECISION.C);
  const hue = ((color.H ?? 0) % 360 + 360) % 360;
  const H = C === 0 ? 0 : roundHalfUp(hue, OKLCH_PRECISION.H) % 360;
  const truncatedAlpha = color.alpha == null ? undefined : truncateDecimal(clamp(color.alpha), OKLCH_PRECISION.alpha);
  const alpha = truncatedAlpha === 1 ? undefined : truncatedAlpha;
  return { L, C, H, ...(alpha == null ? {} : { alpha }) };
}

/** OKLCH holds no in-gamut chroma at L 0 or 100: those endpoints are black and white. */
export const isLightnessEndpoint = (L) => L <= 0 || L >= 100;

/** Brand colors at a lightness endpoint are achromatic, so they match System black/white. */
export function canonicalBrandColor(color) {
  const value = canonicalColor(color);
  return isLightnessEndpoint(value.L) ? canonicalColor({ ...value, C: 0 }) : value;
}

/** Brand members share the Seed hue while retaining their independently fitted chroma. */
export function canonicalFamilyColor(color, anchor) {
  const family = canonicalBrandColor(anchor);
  return canonicalBrandColor({ ...color, C: color.C ?? family.C, H: family.H });
}

/** Primitive identities encode L; white/black are the named 100/0 endpoints. */
export function primitiveLightness(name) {
  const brand = parseBrandPrimitiveName(name);
  if (brand) return brand.L;
  if (/^white(?:-a\d+)?$/.test(name)) return 100;
  if (/^black(?:-a\d+)?$/.test(name)) return 0;
  const match = /^([a-z]+(?:-[a-z]+)*)-(\d+)(?:-a\d+)?$/.exec(name);
  return match ? Number(match[2]) : null;
}

export function formatOklch(color) {
  const value = canonicalColor(color);
  const alpha = value.alpha == null ? '' : ' / ' + roundHalfUp(value.alpha * 100, OKLCH_PRECISION.alpha - 2) + '%';
  return 'oklch(' + value.L + '% ' + value.C + ' ' + value.H + alpha + ')';
}
