import { MEDIA_EXAMPLE_OBJECTS } from "../../../patterns/media-example-objects.mjs";
import { renderMedia } from "../../../components/media/media.mjs";
export const CAROUSEL_MEDIA_EXAMPLES = [...MEDIA_EXAMPLE_OBJECTS, {
  id: "objects-video", caption: "Objects video",
  content: `<video controls playsinline width="960" height="540" preload="metadata" poster="/assets/placeholders/media/objects-loop-poster.jpg" aria-label="Objects video"><source src="/assets/placeholders/media/objects-loop.mp4" type="video/mp4"></video>`,
}];
export function renderCarouselMediaExample(item, options = {}) {
  return renderMedia({ content: item.content ?? `<img src="${item.src}" alt="${item.alt}" width="${item.width}" height="${item.height}" loading="lazy" decoding="async">`, caption: item.caption, sizing: "height", height: "480", ...options });
}
