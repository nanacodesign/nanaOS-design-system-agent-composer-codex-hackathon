import { renderMedia } from "../../../components/media/media.mjs";
import { renderGalleryElement } from "../../../patterns/gallery/gallery.mjs";
import { MEDIA_EXAMPLE_OBJECTS } from "../../../patterns/media-example-objects.mjs";

export const MEDIA_EXAMPLE_OPTIONS = Object.freeze([
  "single",
  "two-columns",
  "three-columns",
  "portrait",
  "all-six",
]);

export const DEFAULT_MEDIA_EXAMPLE = "all-six";

export function renderVideoExample({ borderRadius = "16" } = {}) {
  return renderMedia({ borderRadius, content: `<video controls playsinline width="960" height="540" poster="/assets/placeholders/media/objects-loop-poster.jpg" preload="metadata" aria-label="Objects video"><source src="/assets/placeholders/media/objects-loop.mp4" type="video/mp4"></video>`, caption: "Video keeps native controls inside Media." });
}

const IMAGES = MEDIA_EXAMPLE_OBJECTS;
const PORTRAIT = MEDIA_EXAMPLE_OBJECTS.find((image) => image.height > image.width);
const COLLECTION_DESCRIPTION = "A collection of related images.";

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

export const normalizeMediaExample = value =>
  MEDIA_EXAMPLE_OPTIONS.includes(value) ? value : DEFAULT_MEDIA_EXAMPLE;

export const mediaExampleLane = value =>
  ["single", "portrait"].includes(normalizeMediaExample(value)) ? "720" : "1200";

export function renderMediaExample({ mediaExample = DEFAULT_MEDIA_EXAMPLE, mediaCaptions = true, mediaDescription = false, lightbox = true, borderRadius = "16" } = {}) {
  const example = normalizeMediaExample(mediaExample);
  const imageCount = { single: 1, "two-columns": 2, "three-columns": 3 }[example];
  const images = example === "portrait" ? [PORTRAIT] : IMAGES.slice(0, imageCount ?? IMAGES.length);
  const items = images.map(item => {
    const img = `<img src="${item.src}" alt="${escapeHtml(item.alt)}" width="${item.width}" height="${item.height}" loading="lazy" decoding="async" data-content-layout-media-image>`;
    const content = lightbox ? `<button type="button" class="lightbox__trigger" data-content-layout-lightbox-trigger aria-haspopup="dialog" aria-label="Enlarge image: ${escapeHtml(item.alt)}" data-caption="${mediaCaptions ? escapeHtml(item.caption) : ""}">${img}</button>` : img;
    return { content, caption: mediaCaptions ? item.caption : "", borderRadius };
  });
  if (items.length === 1) return renderMedia({ ...items[0], ...(example === "portrait" ? { width: "320" } : {}) });
  return renderGalleryElement({ items, columns: example === "two-columns" ? "2" : "3", label: "Image gallery", description: mediaDescription ? COLLECTION_DESCRIPTION : "" });
}
