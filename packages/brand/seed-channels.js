// Seed channel helpers: the Seed editor's formats, the channels it shows for
// a Seed, and the canonical Seed it commits from edited channels. Moved from
// the catalog's brand-seed-color.mjs so a product's Seed editor shares them.
import { formatOklch, oklchToSrgb, parseColor, srgbToHex, srgbToOklch } from './index.js';

const channel = (label, min, max, step, unit = "") => Object.freeze({
  label, min, ...(max == null ? {} : { max }), step, unit, inputMode: "decimal",
});
const format = (label, channels) => Object.freeze({ label, channels: Object.freeze(channels) });

export const COLOR_FORMATS = Object.freeze({
  HEX: format("HEX", [Object.freeze({ label: "HEX", inputMode: "text", unit: "" })]),
  RGB: format("RGB", [channel("R", 0, 255, 1), channel("G", 0, 255, 1), channel("B", 0, 255, 1)]),
  HSL: format("HSL", [channel("H", 0, 360, 1, "°"), channel("S", 0, 100, 1, "%"), channel("L", 0, 100, 1, "%")]),
  OKLCH: format("OKLCH", [channel("L", 0, 100, 1, "%"), channel("C", 0, undefined, 0.0001), channel("H", 0, 360, 1, "°")]),
});

function metadata(name) {
  if (!Object.hasOwn(COLOR_FORMATS, name)) throw new Error(`Unknown color format: ${name}.`);
  return COLOR_FORMATS[name];
}

function number(value, label, min, max = Infinity) {
  const input = String(value ?? "").trim();
  if (!/^[+-]?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/i.test(input)) throw new Error(`Enter a complete ${label} value.`);
  const parsed = Number(input);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`${label} must be ${max === Infinity ? `at least ${min}` : `between ${min} and ${max}`}.`);
  }
  return parsed;
}

const displayNumber = (value) => String(Number(value.toFixed(8)));

// Native sRGB controls show a clipped conversion; the OKLCH family remains intact.
function displayRgb(color) {
  const rgb = oklchToSrgb(color.L, color.C, color.H);
  // Matrix round-off must not manufacture a hue for an achromatic seed.
  return color.C === 0 ? { r: rgb.r, g: rgb.r, b: rgb.r } : rgb;
}

function rgbToHsl({ r, g, b }) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  if (delta === 0) return [0, 0, lightness * 100];
  const hue = max === r ? ((g - b) / delta + 6) % 6
    : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [hue * 60, delta / (1 - Math.abs(2 * lightness - 1)) * 100, lightness * 100];
}

function hslToRgb([hue, saturation, lightness]) {
  const h = (hue % 360) / 60;
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const second = chroma * (1 - Math.abs(h % 2 - 1));
  const minimum = l - chroma / 2;
  const channels = h < 1 ? [chroma, second, 0] : h < 2 ? [second, chroma, 0]
    : h < 3 ? [0, chroma, second] : h < 4 ? [0, second, chroma]
      : h < 5 ? [second, 0, chroma] : [chroma, 0, second];
  return Object.fromEntries(["r", "g", "b"].map((key, index) => [key, channels[index] + minimum]));
}

/** Display conversion only. HEX/RGB/HSL and the native picker use clipped sRGB. */
export function colorChannels(seedString, name) {
  metadata(name);
  const color = parseColor(seedString);
  const rgb = displayRgb(color);
  const picker = srgbToHex(rgb);
  const channels = name === "HEX" ? [picker.slice(1)]
    : (name === "RGB" ? [rgb.r * 255, rgb.g * 255, rgb.b * 255]
      : name === "HSL" ? rgbToHsl(rgb) : [color.L, color.C, color.H]).map(displayNumber);
  return { channels, alpha: displayNumber((color.alpha ?? 1) * 100), picker };
}

/**
 * An explicit opacity percentage overrides an embedded HEX alpha. When omitted,
 * a four- or eight-digit HEX retains its alpha; other values default to full opacity.
 * All formats commit canonical OKLCH with integer opacity percentages. When
 * supplied, sourceSeed preserves an unchanged display conversion instead of
 * repeatedly truncating chroma after RGB/HSL/HEX round trips.
 */
export function seedFromChannels(name, channels, alphaPercent, sourceSeed) {
  const definition = metadata(name);
  if (!Array.isArray(channels) || channels.length !== definition.channels.length) {
    throw new Error(`${name} needs ${definition.channels.length} color channel${definition.channels.length === 1 ? "" : "s"}.`);
  }
  let color;
  if (name === "HEX") {
    const raw = String(channels[0] ?? "").trim().replace(/^#/, "");
    if (!/^(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(raw)) throw new Error("Enter 3, 4, 6, or 8 hexadecimal digits.");
    color = parseColor(`#${raw}`);
  } else {
    const values = channels.map((value, index) => {
      const { label, min, max } = definition.channels[index];
      return number(value, label, min, max);
    });
    color = name === "OKLCH" ? { L: values[0], C: values[1], H: values[2] }
      : srgbToOklch(name === "HSL" ? hslToRgb(values) : { r: values[0] / 255, g: values[1] / 255, b: values[2] / 255 });
  }
  const alpha = alphaPercent === undefined ? color.alpha ?? 1 : number(alphaPercent, "Opacity", 0, 100) / 100;
  if (sourceSeed != null) {
    const source = parseColor(sourceSeed);
    const display = colorChannels(sourceSeed, name);
    const unchanged = channels.every((value, index) => name === "HEX"
      ? String(value).trim().replace(/^#/, "").toLowerCase() === display.channels[index].toLowerCase()
      : Number(value) === Number(display.channels[index]));
    if (unchanged) color = source;
  }
  const seed = formatOklch({ ...color, alpha });
  parseColor(seed);
  return seed;
}
