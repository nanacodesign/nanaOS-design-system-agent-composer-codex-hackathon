// Naming metadata only: these hue bands never alter a Seed's coordinates.
export function brandColorFamily({ C, H }) {
  if (C === 0) return 'neutral';
  if (H < 15 || H >= 322) return 'pink';
  if (H < 36) return 'red';
  if (H < 60) return 'orange';
  if (H < 110) return 'yellow';
  if (H < 200) return 'green';
  if (H < 275) return 'blue';
  return 'purple';
}

export const BRAND_CODE_PATTERN = /^(?!a\d+$)[a-z][a-z0-9]*$/;

export function suggestedBrandCode(name) {
  const letters = typeof name === 'string' ? name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '') : '';
  return letters.slice(0, 2) || 'brand';
}

/** Compact collision suffix: canonical C times 10,000, padded to four digits. */
export function brandChromaPart(C) {
  return 'c' + String(Math.round(C * 10000)).padStart(4, '0');
}

/**
 * Read a Brand Primitive name: color, L, the optional cNNNN chroma (C times
 * 10,000, at least four digits), the optional whole-percent aNN alpha, and the
 * brand code. Any other spelling is not a Brand Primitive name.
 */
export function parseBrandPrimitiveName(name) {
  const match = /^(neutral|pink|red|orange|yellow|green|blue|purple)-(\d+)(-c\d{4,})?(-a\d{2,})?-((?!a\d+$)[a-z][a-z0-9]*)$/.exec(name);
  if (!match) return null;
  const chroma = match[3]?.slice(2);
  const C = chroma == null ? undefined : Number((Number(chroma) / 10000).toFixed(4));
  return { family: match[1], L: Number(match[2]), scale: match[2] + (match[3] ?? '') + (match[4] ?? '') + '-' + match[5], brandCode: match[5], ...(C == null ? {} : { C }) };
}
