import { mountLightbox } from "./lightbox.mjs";
import { MEDIA_EXAMPLE_OBJECTS } from "../media-example-objects.mjs";

const lightboxMedia = [
  MEDIA_EXAMPLE_OBJECTS[0],
  {
    type: "video",
    src: "/assets/placeholders/media/objects-loop.mp4",
    poster: "/assets/placeholders/media/objects-loop-poster.jpg",
    alt: "Still-life objects in turn: a blue glass orb, a pink macaron, a mango and a purple ceramic bird.",
    caption: "Objects video",
    width: 960,
    height: 540,
  },
  ...MEDIA_EXAMPLE_OBJECTS.slice(1),
];

export const lightboxExampleTemplate = `<div class="lightbox-example" data-lightbox-gallery data-lightbox-pagination-kind="{{paginationKind}}">
  <div class="lightbox-example__gallery" aria-label="Example media gallery">
    ${lightboxMedia.map((object, index) => `
    <figure class="lightbox-example__item">
      <button class="lightbox__trigger" type="button" aria-label="Open ${object.type ?? "image"}: ${object.caption}" data-lightbox-trigger data-lightbox-index="${index}" data-lightbox-type="${object.type ?? "image"}" data-lightbox-src="${object.src}" data-lightbox-poster="${object.poster ?? ""}" data-lightbox-width="${object.type === "video" ? object.width : ""}" data-lightbox-height="${object.type === "video" ? object.height : ""}" data-lightbox-alt="${object.alt}" data-lightbox-caption="${object.caption}">
        <img src="${object.poster ?? object.src}" alt="" width="${object.width}" height="${object.height}" loading="lazy">
        ${object.type === "video" ? '<span class="lightbox-example__video-label typography-label-12">Play video</span>' : ""}
      </button>
    </figure>`).join("")}
  </div>
  <n-dialog heading="Media viewer" show-heading="false" close-label="Close media" initial-focus="close" size="fullscreen" surface="transparent" backdrop-blur="8" backdrop-scrim="80">
    <div class="lightbox" data-lightbox-root></div>
  </n-dialog>
</div>`;

export function renderLightboxExample(paginationKind = "counter") {
  const kind = paginationKind === "numbered" ? "numbered" : "counter";
  return lightboxExampleTemplate.replace("{{paginationKind}}", kind);
}

export const lightboxExample = renderLightboxExample();

const galleryControllers = new WeakMap();
const playgroundControllers = new WeakMap();
const mountedRoots = new WeakSet();

export function mountLightboxExampleGallery(gallery, options = {}) {
  const root = options.root
    ?? gallery?.querySelector?.("[data-lightbox-root]")
    ?? [...(gallery?.ownerDocument?.querySelectorAll?.("[data-lightbox-root]") ?? [])]
      .find(element => !mountedRoots.has(element));
  const dialog = root?.closest("n-dialog");
  if (!gallery || !root || !dialog) return null;

  const elements = [...gallery.querySelectorAll("[data-lightbox-trigger]")];
  const controller = mountLightbox(root, {
    dialog,
    items: elements.map(element => ({
      type: element.dataset.lightboxType,
      src: element.dataset.lightboxSrc,
      poster: element.dataset.lightboxPoster,
      // A video's intrinsic size shapes the stage before its metadata loads.
      ...(element.dataset.lightboxWidth && element.dataset.lightboxHeight
        ? { width: Number(element.dataset.lightboxWidth), height: Number(element.dataset.lightboxHeight) } : {}),
      alt: element.dataset.lightboxAlt,
      caption: element.dataset.lightboxCaption,
    })),
    triggers: elements.map((element, itemIndex) => ({ element, itemIndex })),
    paginationKind: options.paginationKind
      ?? gallery.dataset.lightboxPaginationKind,
  });
  mountedRoots.add(root);
  return { controller, root, dialog };
}

export function initLightboxExamples(scope = document) {
  // An adopting n-lightbox mounts its gallery from the element bundle, a
  // separate module copy; mounting it here as well opens a second viewer on
  // every trigger press.
  const galleries = [
    ...(scope.matches?.('[data-lightbox-gallery]') ? [scope] : []),
    ...scope.querySelectorAll('[data-lightbox-gallery]'),
  ].filter(gallery => !gallery.closest('n-lightbox'));
  for (const gallery of galleries) {
    const playground = gallery.closest('[data-playground]');
    if (playground) {
      const previous = playgroundControllers.get(playground);
      if (previous?.gallery === gallery) continue;
      previous?.controller?.destroy();
      previous?.dialog?.remove();
      const instance = mountLightboxExampleGallery(gallery);
      if (instance) playgroundControllers.set(playground, { gallery, ...instance });
      continue;
    }
    if (galleryControllers.has(gallery)) continue;
    const instance = mountLightboxExampleGallery(gallery);
    if (instance) galleryControllers.set(gallery, instance);
  }
}
