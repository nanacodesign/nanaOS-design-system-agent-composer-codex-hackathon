import { createStandardPatternLivePreviewAdapter } from "./pattern-adapter-base.js";
import { mountCarousel } from "../../../src/patterns/carousel/carousel.mjs";
import { CAROUSEL_MEDIA_EXAMPLES, renderCarouselMediaExample } from "../../../src/catalog/pages/patterns/carousel-media-examples.mjs";

const DEFAULT_MARKUP = `<section class="carousel" id="carousel-live-preview" data-carousel data-navigation="pagination" role="region" aria-roledescription="carousel" aria-label="Object image collection">
  <div class="carousel__viewport" data-carousel-viewport tabindex="0">
    ${CAROUSEL_MEDIA_EXAMPLES.map((object, index) => `
    <figure class="carousel__slide" data-carousel-slide role="group" aria-roledescription="slide" aria-label="${index + 1} of ${CAROUSEL_MEDIA_EXAMPLES.length}">
      ${renderCarouselMediaExample(object)}
    </figure>`).join("")}
  </div>
  <div class="carousel__pagination" data-carousel-pagination>
    <n-pagination page="1" page-count="${CAROUSEL_MEDIA_EXAMPLES.length}" href="#carousel-live-preview-slide-{page}"></n-pagination>
  </div>
</section>`;

export function createLivePreviewAdapter(root, options = {}) {
  let activeCarousel = null;

  return createStandardPatternLivePreviewAdapter(root, {
    patternId: "carousel",
    title: "Carousel",
    stageMaxWidth: "min(var(--container-1200), var(--container-full))",
    defaultMarkup: DEFAULT_MARKUP,
    mount: (container) => {
      const carouselEl = container.querySelector(".carousel");
      if (carouselEl) {
        activeCarousel = mountCarousel(carouselEl);
      }
    },
    unmount: () => {
      activeCarousel?.destroy?.();
      activeCarousel = null;
    },
    ...options,
  });
}

export default { createLivePreviewAdapter };
