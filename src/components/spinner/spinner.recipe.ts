import { html } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

const SPINNER_SIZES = ["14", "16", "18", "24"] as const;
type SpinnerSize = (typeof SPINNER_SIZES)[number];

const spinnerRecipe = defineRecipe({
  name: "Spinner",
  slug: "spinner",
  reconciliation: {
    signals: ["spinner", "loader", "loading-indicator", "activity-indicator"],
  },
  tag: "n-spinner",
  description: "Compact loading status indicator.",
  version: "1.0.0",
  source: "src/components/spinner/spinner.recipe.ts",
  summary:
    "Loading status with a CSS-drawn indicator and accessible label.",
  props: [
    { name: "label", type: "string", default: "Loading", description: "Accessible loading label." },
    { name: "size", type: ["14", "16", "18", "24"], default: "16", description: "Indicator size. 14 to 18 sit beside text of that size; 24 stands alone over a picture, as Card's media-loading shows it." },
    { name: "showLabel", type: "boolean", default: false, description: "Render the label visibly instead of visually hidden." },
  ],
  variants: {
    size: ["14", "16", "18", "24"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "iconDimension",
    relations: {
      iconDimension: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "14": "--dimension-14",
          "16": "--dimension-16",
          "18": "--dimension-18",
          "24": "--dimension-24",
        },
      },
    },
  },
  defaults: {
    label: "Loading",
    size: "16",
    showLabel: "false",
  },
  slots: [],
  tokens: {},
  states: ["loading", "reduced-motion"],
  capabilities: {
    motion: {
      loop: { hook: "keyframe-loop", semantic: "loop-spin-750" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Root uses role='status' so loading state is announced politely.",
      "Provide a concise label; it may be visually hidden when surrounding text is enough.",
      "Reduced-motion environments stop the rotation animation.",
    ],
  },
  semantics: {
    root: {
      element: "span",
      class: "spinner",
      requiredAttributes: ["role='status'"],
    },
  },
  constraints: [
    "Spinner communicates transient loading only; pair long-running tasks with Progress when value can be known.",
    "The circular indicator is CSS-drawn and references semantic colors directly.",
    "Its turning is the shared Loading spin (Motion → Motion Patterns) on --loop-spin-750; the ring and the status stay the Spinner's. A host that needs a turning indicator instantiates n-spinner, never a private rotation keyframe.",
    "Reduced motion must produce a static indicator; the motion policy stops the spin, and the still ring keeps its status.",
    "Loop speed inherits data-motion-loop-duration from the app root independently of interaction motion speed.",
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Spinner",
      props: { label: "Loading" },
      html: "<span class=\"spinner\" role=\"status\" data-label-hidden><span class=\"spinner__icon\" aria-hidden=\"true\"></span><span class=\"spinner__label\">Loading</span></span>",
      webComponentHtml: "<n-spinner label=\"Loading\"></n-spinner>",
    },
    {
      id: "with-label",
      title: "With label",
      group: "Spinner",
      props: { label: "Syncing", showLabel: "true" },
      html: "<span class=\"spinner\" role=\"status\"><span class=\"spinner__icon\" aria-hidden=\"true\"></span><span class=\"spinner__label\">Syncing</span></span>",
      webComponentHtml: "<n-spinner label=\"Syncing\" show-label></n-spinner>",
    },
    {
      id: "size-14",
      title: "Size 14",
      previewLabel: "size=14",
      group: "Sizes",
      props: { size: "14" },
      html: "<span class=\"spinner\" role=\"status\" data-size=\"14\" data-label-hidden><span class=\"spinner__icon\" aria-hidden=\"true\"></span><span class=\"spinner__label\">Loading</span></span>",
      webComponentHtml: "<n-spinner size=\"14\"></n-spinner>",
    },
    {
      id: "size-16",
      title: "Size 16",
      previewLabel: "*size=16",
      group: "Sizes",
      props: { size: "16" },
      html: "<span class=\"spinner\" role=\"status\" data-size=\"16\" data-label-hidden><span class=\"spinner__icon\" aria-hidden=\"true\"></span><span class=\"spinner__label\">Loading</span></span>",
      webComponentHtml: "<n-spinner size=\"16\"></n-spinner>",
    },
    {
      id: "size-18",
      title: "Size 18",
      previewLabel: "size=18",
      group: "Sizes",
      props: { size: "18" },
      html: "<span class=\"spinner\" role=\"status\" data-size=\"18\" data-label-hidden><span class=\"spinner__icon\" aria-hidden=\"true\"></span><span class=\"spinner__label\">Loading</span></span>",
      webComponentHtml: "<n-spinner size=\"18\"></n-spinner>",
    },
    {
      id: "size-24",
      title: "Size 24",
      previewLabel: "size=24",
      group: "Sizes",
      props: { size: "24" },
      html: "<span class=\"spinner\" role=\"status\" data-size=\"24\" data-label-hidden><span class=\"spinner__icon\" aria-hidden=\"true\"></span><span class=\"spinner__label\">Loading</span></span>",
      webComponentHtml: "<n-spinner size=\"24\"></n-spinner>",
    },
  ],
});

export class NSpinner extends NanaosElement {
  static readonly tag = "n-spinner";

  @property() label = "Loading";
  @property({ reflect: true }) size: SpinnerSize = "16";
  @property({ type: Boolean, reflect: true }) showLabel = false;

  private normalizedSize(): SpinnerSize {
    return (SPINNER_SIZES as readonly string[]).includes(this.size) ? this.size : "16";
  }

  render() {
    return html`<span class="spinner" role="status" data-size=${this.normalizedSize()} data-label-hidden=${ifDefined(this.showLabel ? undefined : "")}><span class="spinner__icon" aria-hidden="true"></span><span class="spinner__label">${this.label}</span></span>`;
  }
}

