import { html } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

const SKELETON_SHAPES = ["block", "text", "circle", "media", "inherit"] as const;
type SkeletonShape = (typeof SKELETON_SHAPES)[number];

const skeletonRecipe = defineRecipe({
  name: "Skeleton",
  slug: "skeleton",
  reconciliation: {
    signals: ["skeleton", "shimmer", "placeholder-loader", "loading-placeholder"],
  },
  tag: "n-skeleton",
  description: "Placeholder block used while nearby content is loading.",
  version: "1.0.0",
  source: "src/components/skeleton/skeleton.recipe.ts",
  summary:
    "Static or pulsing placeholder with block, text, circle, media, inherit, and composed examples.",
  props: [
    { name: "shape", type: ["block", "text", "circle", "media", "inherit"], default: "block", description: "Common skeleton specimen shape. inherit takes the size and the corners of the place it is put in, with no floor of its own: put it where a picture goes while the picture is not there yet, as Card's .card__media or in Media's frame." },
    { name: "example", type: ["none", "avatar", "card", "text", "form", "table"], default: "none", description: "Compose complex skeleton preview specimens." },
    { name: "animated", type: "boolean", default: true, description: "Enable the pulse animation. Set false for a static placeholder. The system reduced-motion preference always disables animation." },
  ],
  variants: {
    shape: ["block", "text", "circle", "media", "inherit"],
    example: ["none", "avatar", "card", "text", "form", "table"],
  },
  defaults: {
    shape: "block",
    example: "none",
    animated: "true",
  },
  slots: [],
  tokens: {},
  states: ["loading", "static", "reduced-motion"],
  capabilities: {
    motion: {
      loop: { hook: "keyframe-loop", semantic: "loop-pulse-1500" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Skeletons are decorative placeholders and should be aria-hidden unless paired with a real loading label elsewhere.",
      "Do not use skeletons as the only announcement for loading state.",
      "Set animated=false to keep a static placeholder without pulsing.",
      "Reduced-motion environments disable the pulse animation.",
    ],
  },
  semantics: {
    root: {
      element: "div",
      class: "skeleton",
      requiredAttributes: ["aria-hidden='true' for decorative placeholders"],
    },
  },
  constraints: [
    "Skeleton is not interactive and must not receive focus.",
    "Pulse motion is the shared Loading pulse (Motion → Motion Patterns) on --loop-pulse-1500, the one the indeterminate Progress ring uses; reduced motion stops it through the motion policy.",
    "The animated property defaults to true. Set animated=false, or data-animated=false on CSS-only skeletons, to remove motion while preserving the placeholder shape and size. System reduced-motion preferences take priority over animated=true.",
    "Shape examples use existing dimension, layout, background, and shape semantics directly.",
    "Do not hardcode sizing in markup or component CSS; use layout or dimension tokens.",
    "Rule 2: Control spacing and gap through layout wrappers. Wrap individual skeleton nodes in standard layout containers (e.g. a flex container with gap: var(--spacing-12) or a grid with gap: var(--spacing-8)) rather than hardcoding margins directly on the skeletons.",
    "Rule 3: Use standard shape tokens. Instead of ad-hoc border-radius values, use --border-radius-circular for circles (avatars), --border-radius-4 for text skeleton lines, and --border-radius-8 or --border-radius-16 for block/card components.",
    "Rule 4: Skeletons must remain fluid and adaptable in BOTH axes. They scale to their host/container (inline-size and block-size: var(--container-full)), with a per-shape min-block-size floor. Size a skeleton by giving width/height to the host element (class or style); never target the internal .skeleton selector. Block and text shapes carry min floors (20px / 16px); circle and media are governed by aspect-ratio and ignore host height; inherit has no floor and takes the size and corners its host is given.",
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Skeleton",
      props: { shape: "block" },
      html: "<div class=\"skeleton\" aria-hidden=\"true\" style=\"max-width: var(--container-240)\"></div>",
      webComponentHtml: "<n-skeleton></n-skeleton>",
    },
    {
      id: "static",
      title: "Static",
      previewLabel: "animated=false",
      group: "Skeleton",
      props: { shape: "block", animated: "false" },
      html: "<div class=\"skeleton\" data-animated=\"false\" aria-hidden=\"true\" style=\"max-width: var(--container-240)\"></div>",
      webComponentHtml: "<n-skeleton animated=\"false\"></n-skeleton>",
    },
    {
      id: "text",
      title: "Text",
      previewLabel: "shape=text",
      group: "Shapes",
      props: { shape: "text" },
      html: "<div class=\"skeleton\" data-shape=\"text\" aria-hidden=\"true\" style=\"max-width: var(--container-320)\"></div>",
      webComponentHtml: "<n-skeleton shape=\"text\"></n-skeleton>",
    },
    {
      id: "circle",
      title: "Circle",
      previewLabel: "shape=circle",
      group: "Shapes",
      props: { shape: "circle" },
      html: "<div class=\"skeleton\" data-shape=\"circle\" aria-hidden=\"true\"></div>",
      webComponentHtml: "<n-skeleton shape=\"circle\"></n-skeleton>",
    },
    {
      id: "media",
      title: "Media",
      previewLabel: "shape=media",
      group: "Shapes",
      props: { shape: "media" },
      html: "<div class=\"skeleton\" data-shape=\"media\" aria-hidden=\"true\" style=\"max-width: var(--container-320)\"></div>",
      webComponentHtml: "<n-skeleton shape=\"media\"></n-skeleton>",
    },
    {
      id: "inherit",
      title: "Inherit",
      previewLabel: "shape=inherit",
      group: "Shapes",
      props: { shape: "inherit" },
      html: "<div style=\"inline-size: min(var(--container-full), var(--container-320))\"><n-media ratio=\"3-2\" progress=\"56\" progress-label=\"Uploading IMG_0412.heic\"><n-skeleton shape=\"inherit\"></n-skeleton><span slot=\"caption\">IMG_0412.heic, uploading</span></n-media></div>",
      webComponentHtml: "<div style=\"inline-size: min(var(--container-full), var(--container-320))\"><n-media ratio=\"3-2\" progress=\"56\" progress-label=\"Uploading IMG_0412.heic\"><n-skeleton shape=\"inherit\"></n-skeleton><span slot=\"caption\">IMG_0412.heic, uploading</span></n-media></div>",
    },
    {
      id: "sized",
      title: "Host-sized",
      group: "Skeleton",
      props: { shape: "block" },
      html: "<div class=\"skeleton\" aria-hidden=\"true\" style=\"block-size: var(--dimension-40); max-width: var(--container-240)\"></div>",
      webComponentHtml: "<n-skeleton style=\"block-size: var(--dimension-40); inline-size: var(--container-240)\"></n-skeleton>",
    },
    {
      id: "card",
      title: "Card loading",
      group: "Composition",
      props: { shape: "block" },
      html: "<article class=\"card\" data-container-surface=\"outlined\" data-surface aria-busy=\"true\" aria-label=\"Loading profile\"><div class=\"skeleton card__leading\" data-shape=\"circle\" aria-hidden=\"true\"></div><div class=\"card__content\"><div class=\"skeleton\" data-shape=\"text\" aria-hidden=\"true\" style=\"max-width: var(--container-160)\"></div><div class=\"skeleton\" data-shape=\"text\" aria-hidden=\"true\" style=\"max-width: var(--container-240)\"></div></div><div class=\"skeleton\" aria-hidden=\"true\"></div></article>",
      webComponentHtml: "<article class=\"card\" data-container-surface=\"outlined\" data-surface aria-busy=\"true\" aria-label=\"Loading profile\"><n-skeleton class=\"card__leading\" shape=\"circle\"></n-skeleton><div class=\"card__content\"><n-skeleton shape=\"text\"></n-skeleton><n-skeleton shape=\"text\"></n-skeleton></div><n-skeleton></n-skeleton></article>",
    },
  ],
});

export class NSkeleton extends NanaosElement {
  static readonly tag = "n-skeleton";

  @property({ reflect: true }) shape: SkeletonShape = "block";
  @property({ reflect: true }) example = "none";
  @property({ type: Boolean, reflect: true }) animated = true;

  private normalizedShape(): SkeletonShape {
    return (SKELETON_SHAPES as readonly string[]).includes(this.shape) ? this.shape : "block";
  }

  render() {
    const shape = this.normalizedShape();
    return html`<div class="skeleton" data-shape=${ifDefined(shape === "block" ? undefined : shape)} data-animated=${ifDefined(this.animated ? undefined : "false")} aria-hidden="true"></div>`;
  }
}

