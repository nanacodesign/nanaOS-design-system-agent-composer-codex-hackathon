import { html, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { mountGallery, normalizeGalleryOptions } from "./gallery.mjs";
import type { GalleryConfiguration } from "./gallery.mjs";

// The generator derives properties, variants, and defaults from this guide.
// The recipe only adds the public host and its child-composition contract.
const galleryRecipe = defineRecipe({
  name: "Gallery",
  slug: "gallery",
  owner: "pattern",
  guideSource: "src/patterns/gallery/gallery.guide.json",
  omitProps: ["items", "media"],
  tag: "n-gallery",
  description: "The official Web Component interface for the Gallery pattern.",
  version: "1.0.0",
  source: "src/patterns/gallery/gallery.recipe.ts",
  summary: "Arrange existing Media children through Gallery's shared layout and configuration.",
  reconciliation: {
    signals: ["gallery", "image-grid", "photo-grid", "media-grid"],
    supported: ["media-grid", "media-row"],
  },
  props: [],
  variants: {},
  defaults: {},
  slots: [{
    name: "default",
    description: "Ordered existing n-media children. Media owns each visual and caption.",
    className: "gallery__items",
    element: "div",
  }],
  tokens: {},
  states: ["default"],
  capabilities: {
    motion: { reducedMotion: "instant" },
  },
  accessibility: {
    ariaRequirements: [
      "The collection has a non-empty accessible label.",
      "Existing Media children remain ordered list items without nested Media hosts.",
      "Native image alternatives and video controls stay owned by Media content.",
      "mediaPlayback=\"hover\" videos are decorative previews: keep them muted, without controls, and aria-hidden=\"true\" when a caption or the item's action already names the subject. Playback never starts under prefers-reduced-motion, and where nothing can hover the item's own action plays the video.",
    ],
  },
  semantics: {
    root: { element: "n-gallery", class: "gallery" },
    items: { element: "div", class: "gallery__items" },
  },
  constraints: [
    "Gallery remains a pattern; its Web Component delegates to the shared Gallery runtime and stylesheet.",
    "The data-driven renderGallery API retains its section output for fixed rows. Equal-height fill uses n-gallery and requires n-gallery and n-media registration.",
    "Collection layout sets public Media sizing props without recreating child Media instances.",
    "layout=\"shared-row\" keeps one row and gives each item its share of it through --gallery-item-share, written from shares by n-gallery or authored on each .gallery__item in static markup; the collection is its own inline-size container (gallery) and stacks its items in source order at 600px and narrower.",
    "mediaTone acts on each item's Media frame; mediaPlayback acts on videos without native controls and marks the playing item with data-media-playing, which also restores its colour. Hover playback emits n-gallery from renderGallery.",
  ],
  examples: [{
    id: "collection",
    title: "Media collection",
    group: "Gallery",
    html: '<section class="gallery" data-columns="3" aria-label="Image gallery"><div class="gallery__items" role="list"><div class="gallery__item" role="listitem"><n-media><img src="/assets/placeholders/media/object-pink-tulip.webp" alt="Pink tulip against a warm peach background." width="1086" height="1448"><span slot="caption">Pink tulip</span></n-media></div></div></section>',
    webComponentHtml: '<n-gallery columns="3" label="Image gallery"><n-media><img src="/assets/placeholders/media/object-pink-tulip.webp" alt="Pink tulip against a warm peach background." width="1086" height="1448"><span slot="caption">Pink tulip</span></n-media></n-gallery>',
  }],
});

const galleryDefaults = normalizeGalleryOptions({});

export class NGallery extends NanaosElement {
  static readonly tag = "n-gallery";
  @property({ reflect: true }) layout: GalleryConfiguration["layout"] = galleryDefaults.layout;
  @property({ reflect: true }) columns: GalleryConfiguration["columns"] = galleryDefaults.columns;
  @property({ reflect: true }) itemHeight: GalleryConfiguration["itemHeight"] = galleryDefaults.itemHeight;
  @property({ reflect: true }) gap: GalleryConfiguration["gap"] = galleryDefaults.gap;
  @property({ reflect: true }) alignItems: GalleryConfiguration["alignItems"] = galleryDefaults.alignItems;
  @property({ reflect: true }) justifyContent: GalleryConfiguration["justifyContent"] = galleryDefaults.justifyContent;
  @property({ reflect: true }) rowSizing: GalleryConfiguration["rowSizing"] = galleryDefaults.rowSizing;
  @property({ reflect: true }) shares: string = galleryDefaults.shares;
  @property({ reflect: true }) mediaTone: GalleryConfiguration["mediaTone"] = galleryDefaults.mediaTone;
  @property({ reflect: true }) mediaPlayback: GalleryConfiguration["mediaPlayback"] = galleryDefaults.mediaPlayback;
  @property({ reflect: true }) label: string = galleryDefaults.label;
  @property({ reflect: true }) description: string = galleryDefaults.description;

  private controller?: ReturnType<typeof mountGallery>;
  private hasLoaded = false;

  private configuration() {
    return normalizeGalleryOptions({
      layout: this.layout,
      columns: this.columns,
      itemHeight: this.itemHeight,
      gap: this.gap,
      alignItems: this.alignItems,
      justifyContent: this.justifyContent,
      rowSizing: this.rowSizing,
      shares: this.shares,
      mediaTone: this.mediaTone,
      mediaPlayback: this.mediaPlayback,
      label: this.label,
      description: this.description,
    });
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    // Capture authored Media presentation before children reflect defaults.
    if (!this.hasUpdated) this.controller = mountGallery(this.host, this.configuration());
    // shares reaches each item as --gallery-item-share; it is not a host hook.
    const { label, description, shares: _shares, ...layout } = this.configuration();
    const attributes = Object.fromEntries(Object.entries(layout).map(([name, value]) => [
      `data-${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`,
      value,
    ]));
    this.classList.add("gallery");
    this.syncHostAttributes({ role: "region", "aria-label": label, ...attributes });
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.hasLoaded && !this.controller) {
      this.controller = mountGallery(this.host, this.configuration());
    }
  }

  protected override firstUpdated(_changed: PropertyValues): void {
    this.hasLoaded = true;
    this.controller?.update(this.configuration());
  }

  protected override updated(changed: PropertyValues): void {
    const rerender = this.rendered;
    super.updated(changed);
    if (rerender) this.controller?.update(this.configuration());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.controller?.destroy();
    this.controller = undefined;
  }

  render() {
    const { description } = this.configuration();
    return html`<div class="gallery__items" role="list">${this.slotted()}</div>${description ? html`<p class="gallery__description">${description}</p>` : nothing}`;
  }
}
