import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, authoredPatternRoot, renderPatternMarkup, patternOptions, type PatternElementDefinition } from "../pattern-element";
import { mountCarousel } from "./carousel.mjs";
import type { CarouselController, CarouselOptions as CarouselRuntimeOptions } from "./carousel.mjs";

type CarouselOptions = CarouselRuntimeOptions & { navigation?: "pagination" | "tabs"; slideView?: "single" | "peek"; slideSize?: "fixed" | "fill"; label?: string };

const carouselRecipe = defineRecipe({
  "name": "Carousel",
  "slug": "carousel",
  "owner": "pattern",
  "guideSource": "src/patterns/carousel/carousel.guide.json",
  "omitProps": [
    "root"
  ],
  "tag": "n-carousel",
  "description": "The official Web Component interface for the Carousel pattern.",
  "version": "1.0.0",
  "source": "src/patterns/carousel/carousel.recipe.ts",
  "summary": "Compose public components through the shared Carousel runtime.",
  "reconciliation": {
    "signals": [
      "carousel"
    ],
    "supported": [
      "carousel"
    ]
  },
  "props": [
    {
      "name": "options",
      "type": "Record<string, unknown> | string",
      "default": "",
      "description": "Runtime options as an object property or a JSON object attribute. Explicit scalar properties take precedence."
    },
    {
      "name": "label",
      "type": "string",
      "default": "Carousel",
      "description": "Accessible name for the slide collection."
    }
  ],
  "variants": {},
  "defaults": {},
  "slots": [
    {
      "name": "default",
      "description": "Product-owned content or existing pattern anatomy. Authored nodes retain their identity.",
      "className": "carousel",
      "element": "div"
    }
  ],
  "tokens": {},
  "states": [
    "default"
  ],
  "capabilities": {},
  "accessibility": {
    "ariaRequirements": [
      "Composed public controls retain their accessible names and keyboard behavior."
    ]
  },
  "semantics": {
    "root": {
      "element": "n-carousel",
      "class": "carousel"
    }
  },
  "constraints": [
    "The host remains a pattern and delegates behavior to its existing runtime.",
    "Object properties carry product data and callbacks; no product data is invented."
  ],
  "examples": [
    {
      "id": "host",
      "title": "Carousel",
      "group": "Carousel",
      "html": "<div class=\"carousel\"></div>",
      "webComponentHtml": "<n-carousel></n-carousel>"
    }
  ]
});

export class NCarousel extends PatternHost<CarouselOptions, CarouselController> {
  static readonly tag = "n-carousel";
  @property() options?: CarouselOptions | string;
  @property({ reflect: true }) navigation?: "pagination" | "tabs";
  @property({ reflect: true }) slideView?: "single" | "peek";
  @property({ reflect: true }) slideSize?: "fixed" | "fill";
  @property({ type: Boolean, reflect: true }) arrows?: boolean;
  @property({ reflect: true }) label?: string;

  protected configuration(): CarouselOptions {
    return patternOptions(this.options, { navigation: this.navigation, slideView: this.slideView, slideSize: this.slideSize, arrows: this.arrows, label: this.label });
  }
  protected definition(): PatternElementDefinition<CarouselOptions, CarouselController> {
    return {
      render: (options, authoredNodes) => {
        const authored = authoredPatternRoot(authoredNodes, "[data-carousel]");
        if (authored) {
          if (options.navigation !== undefined) authored.dataset.navigation = options.navigation;
          if (options.slideView !== undefined) authored.dataset.slideView = options.slideView;
          if (options.slideSize !== undefined) authored.dataset.slideSize = options.slideSize;
          if (options.arrows !== undefined) authored.toggleAttribute("data-arrows", options.arrows);
          if (options.label !== undefined) authored.setAttribute("aria-label", options.label);
          return authored;
        }
        const document = this.host.ownerDocument;
        const root = document.createElement("section");
        root.className = "carousel";
        root.setAttribute("data-carousel", "");
        root.dataset.navigation = options.navigation ?? "pagination";
        root.dataset.slideView = options.slideView ?? "peek";
        root.dataset.slideSize = options.slideSize ?? "fixed";
        root.toggleAttribute("data-arrows", options.arrows === true);
        root.setAttribute("role", "region");
        root.setAttribute("aria-roledescription", "carousel");
        root.setAttribute("aria-label", options.label ?? "Carousel");
        const viewport = document.createElement("div");
        viewport.className = "carousel__viewport";
        viewport.setAttribute("data-carousel-viewport", "");
        viewport.tabIndex = 0;
        const content = authoredNodes.filter((node): node is HTMLElement => node.nodeType === 1);
        const labels: string[] = [];
        content.forEach((node, index) => {
          const slide = node.matches("[data-carousel-slide]") ? node : document.createElement("div");
          slide.classList.add("carousel__slide");
          slide.setAttribute("data-carousel-slide", "");
          slide.setAttribute("role", "group");
          slide.setAttribute("aria-roledescription", "slide");
          slide.setAttribute("aria-label", `${index + 1} of ${content.length}`);
          if (slide !== node) slide.append(node);
          labels.push((node.getAttribute("aria-label") ?? node.querySelector("img")?.alt ?? `Slide ${index + 1}`).replace(/,/g, "，"));
          viewport.append(slide);
        });
        const navigation = document.createElement("div");
        if (options.navigation === "tabs") {
          navigation.className = "carousel__navigation";
          navigation.setAttribute("data-carousel-navigation", "");
          const tabs = document.createElement("n-tabs");
          tabs.setAttribute("label", options.label ?? "Slides");
          tabs.setAttribute("items", labels.join(","));
          tabs.setAttribute("value", labels.map((_, index) => `slide-${index + 1}`).join(","));
          tabs.setAttribute("active", "slide-1");
          viewport.slot = "panel";
          tabs.append(viewport);
          navigation.append(tabs);
          root.append(navigation);
        } else {
          navigation.className = "carousel__pagination";
          navigation.setAttribute("data-carousel-pagination", "");
          const pagination = document.createElement("n-pagination");
          pagination.setAttribute("page", "1");
          pagination.setAttribute("page-count", String(content.length));
          pagination.setAttribute("href", "#slide-{page}");
          navigation.append(pagination);
          root.append(viewport, navigation);
        }
        this.host.replaceChildren(root);
        return root;
      },
      mount: (root, options) => mountCarousel(root, options),
    };
  }
  async goTo(page: number) { (await this.getController())?.goTo(page); }
  async next() { (await this.getController())?.next(); }
  async previous() { (await this.getController())?.previous(); }
}
