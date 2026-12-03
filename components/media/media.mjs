// Media presentation values shared by the component and pure markup renderer.
export const MEDIA_VALUES = Object.freeze({
  "sizing": [
    "width",
    "height",
    "stretch"
  ],
  "width": [
    "full",
    "240",
    "320",
    "480",
    "720"
  ],
  "height": [
    "240",
    "320",
    "480"
  ],
  "ratio": [
    "auto",
    "16-9",
    "3-2",
    "1-1"
  ],
  "fit": [
    "contain",
    "cover"
  ],
  "objectPosition": [
    "center",
    "top",
    "bottom",
    "left",
    "right"
  ],
  "align": [
    "start",
    "center",
    "end"
  ],
  "borderRadius": [
    "0",
    "4",
    "8",
    "12",
    "16",
    "24",
    "32",
    "64"
  ],
  "captionAlign": [
    "start",
    "center",
    "end"
  ]
});
export const MEDIA_DEFAULTS = Object.freeze({
  "sizing": "width",
  "width": "full",
  "height": "320",
  "ratio": "auto",
  "fit": "contain",
  "objectPosition": "center",
  "align": "center",
  "borderRadius": "16",
  "captionAlign": "center"
});

// Keep authored fit distinct from the reflected default. A Gallery may
// register after its Media children; reflection alone cannot tell them apart.
const authoredFits = new WeakMap();
const collectionFitWrites = new WeakSet();
/** @internal Shared by Media and collection interfaces. */
export function captureMediaFit(host) {
  if (!authoredFits.has(host)) authoredFits.set(host, host.getAttribute("fit"));
  return authoredFits.get(host);
}
/** @internal Track consumer changes while excluding collection defaults. */
export function updateMediaFit(host, value) {
  if (!collectionFitWrites.has(host)) authoredFits.set(host, value == null ? null : String(value));
}
/** @internal Set a collection default without turning it into an item override. */
export function setCollectionMediaFit(host, value) {
  collectionFitWrites.add(host);
  try {
    if (value === null) { if (host.hasAttribute("fit")) host.removeAttribute("fit"); }
    else if (host.getAttribute("fit") !== value) host.setAttribute("fit", value);
  } finally { collectionFitWrites.delete(host); }
}
export const escapeMediaHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function normalizeMediaOptions(options = {}) {
  return Object.fromEntries(Object.entries(MEDIA_VALUES).map(([key, values]) => {
    const value = options[key];
    return [key, values.includes(String(value)) ? String(value) : MEDIA_DEFAULTS[key]];
  }));
}
export function mediaRatio(ratio, width, height) {
  if (ratio !== "auto" && MEDIA_VALUES.ratio.includes(ratio)) {
    const [w, h] = ratio.split("-").map(Number); return w / h;
  }
  return Number(width) > 0 && Number(height) > 0 && Number.isFinite(Number(width) / Number(height)) ? Number(width) / Number(height) : 16 / 9;
}
/** Native media content is trusted consumer markup; sanitize it at the product boundary. */
export function renderMedia({ content, caption = "", ...options } = {}) {
  if (typeof content !== "string" || !content.trim()) throw new TypeError("Media content must contain native media markup.");
  const normalized = normalizeMediaOptions(options);
  const attrs = Object.entries(normalized).filter(([name,value]) => value !== MEDIA_DEFAULTS[name] && !(name === "width" && normalized.sizing === "height") && !(name === "height" && normalized.sizing !== "height"))
    .map(([name,value]) => ` ${name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}="${value}"`).join("") + (options.hairline === false ? ' hairline="false"' : "");
  return `<n-media${attrs}>${content}${caption ? `<span slot="caption">${escapeMediaHtml(caption)}</span>` : ""}</n-media>`;
}
